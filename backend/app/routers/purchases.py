from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/purchases", tags=["purchases"])


def _to_out(pu: models.Purchase) -> schemas.PurchaseOut:
    out = schemas.PurchaseOut.model_validate(pu)
    out.supplier_name = pu.supplier.supplier_name if pu.supplier else None
    for i, item in enumerate(pu.items):
        out.items[i].product_name = item.product.product_name if item.product else None
    return out


@router.get("/", response_model=list[schemas.PurchaseOut])
def list_purchases(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    purchases = db.query(models.Purchase).options(
        joinedload(models.Purchase.supplier),
        joinedload(models.Purchase.items).joinedload(models.PurchaseItem.product),
    ).order_by(models.Purchase.purchase_date.desc()).all()
    return [_to_out(p) for p in purchases]


@router.get("/{purchase_id}", response_model=schemas.PurchaseOut)
def get_purchase(purchase_id: int, db: Session = Depends(get_db),
                  _: models.User = Depends(auth.get_current_user)):
    pu = db.query(models.Purchase).options(
        joinedload(models.Purchase.supplier),
        joinedload(models.Purchase.items).joinedload(models.PurchaseItem.product),
    ).get(purchase_id)
    if not pu:
        raise HTTPException(status_code=404, detail="Purchase not found")
    return _to_out(pu)


@router.post("/", response_model=schemas.PurchaseOut)
def create_purchase(payload: schemas.PurchaseCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    if not payload.items:
        raise HTTPException(status_code=400, detail="A purchase must contain at least one item")

    supplier = db.query(models.Supplier).get(payload.supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    total = sum(item.quantity * item.cost_price for item in payload.items)

    purchase = models.Purchase(
        supplier_id=payload.supplier_id, total_amount=total, created_by=current.id,
    )
    db.add(purchase)
    db.flush()  # get purchase.id

    for item in payload.items:
        product = db.query(models.Product).get(item.product_id)
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        db.add(models.PurchaseItem(
            purchase_id=purchase.id, product_id=item.product_id,
            quantity=item.quantity, cost_price=item.cost_price,
        ))
        # Keep the catalog cost price current
        product.cost_price = item.cost_price

    auth.log_action(db, current.id, "CREATE", "purchases", details=f"total={total}")
    db.commit()  # DB trigger fn_purchase_item_stock_in fires here for each item

    db.refresh(purchase)
    return get_purchase(purchase.id, db, current)


@router.post("/{purchase_id}/cancel", response_model=schemas.PurchaseOut)
def cancel_purchase(purchase_id: int, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.require_admin)):
    purchase = db.query(models.Purchase).options(
        joinedload(models.Purchase.items).joinedload(models.PurchaseItem.product)
    ).get(purchase_id)
    if not purchase:
        raise HTTPException(status_code=404, detail="Purchase not found")
    if purchase.status == models.PurchaseStatus.cancelled:
        raise HTTPException(status_code=400, detail="Purchase is already cancelled")

    # Reverse the stock this purchase added. Block cancellation if stock has
    # since been sold below what would remain (would make stock negative).
    for item in purchase.items:
        if item.product.quantity < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=(f"Cannot cancel: {item.product.product_name} only has "
                        f"{item.product.quantity} units left, but {item.quantity} were purchased"),
            )

    for item in purchase.items:
        item.product.quantity -= item.quantity
        db.add(models.StockMovement(
            product_id=item.product_id, movement_type=models.MovementType.OUT,
            quantity=item.quantity, reference=f"Purchase #{purchase.id} cancelled",
        ))

    purchase.status = models.PurchaseStatus.cancelled
    auth.log_action(db, current.id, "CANCEL", "purchases", purchase.id)
    db.commit()
    return get_purchase(purchase.id, db, current)
