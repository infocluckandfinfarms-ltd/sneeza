from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import DBAPIError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/sales", tags=["sales"])


def _to_out(s: models.Sale) -> schemas.SaleOut:
    out = schemas.SaleOut.model_validate(s)
    out.customer_name = s.customer.customer_name if s.customer else None
    for i, item in enumerate(s.items):
        out.items[i].product_name = item.product.product_name if item.product else None
    return out


def _get_full(sale_id: int, db: Session) -> models.Sale:
    s = db.query(models.Sale).options(
        joinedload(models.Sale.customer),
        joinedload(models.Sale.items).joinedload(models.SaleItem.product),
    ).get(sale_id)
    if not s:
        raise HTTPException(status_code=404, detail="Sale not found")
    return s


@router.get("/", response_model=list[schemas.SaleOut])
def list_sales(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    sales = db.query(models.Sale).options(
        joinedload(models.Sale.customer),
        joinedload(models.Sale.items).joinedload(models.SaleItem.product),
    ).order_by(models.Sale.sale_date.desc()).all()
    return [_to_out(s) for s in sales]


@router.get("/{sale_id}", response_model=schemas.SaleOut)
def get_sale(sale_id: int, db: Session = Depends(get_db),
             _: models.User = Depends(auth.get_current_user)):
    return _to_out(_get_full(sale_id, db))


@router.post("/", response_model=schemas.SaleOut)
def create_sale(payload: schemas.SaleCreate, db: Session = Depends(get_db),
                 current: models.User = Depends(auth.get_current_user)):
    if not payload.items:
        raise HTTPException(status_code=400, detail="A sale must contain at least one item")

    if payload.customer_id:
        if not db.query(models.Customer).get(payload.customer_id):
            raise HTTPException(status_code=404, detail="Customer not found")

    subtotal = sum(item.quantity * item.price for item in payload.items)
    total = subtotal - payload.discount
    if total < 0:
        raise HTTPException(status_code=400, detail="Discount cannot exceed the sale subtotal")

    sale = models.Sale(
        customer_id=payload.customer_id, total_amount=total, discount=payload.discount,
        payment_method=payload.payment_method, created_by=current.id,
    )
    db.add(sale)
    db.flush()  # get sale.id

    for item in payload.items:
        db.add(models.SaleItem(
            sale_id=sale.id, product_id=item.product_id,
            quantity=item.quantity, price=item.price,
        ))

    auth.log_action(db, current.id, "CREATE", "sales", details=f"total={total}")

    try:
        # The BEFORE INSERT trigger fn_sale_item_stock_out fires for each row here.
        # It raises a Postgres exception (and rolls the whole transaction back)
        # if requested quantity exceeds available stock.
        db.commit()
    except DBAPIError as exc:
        db.rollback()
        message = str(exc.orig).strip().split("\n")[0] if exc.orig else "Could not complete sale"
        raise HTTPException(status_code=400, detail=message)

    return _to_out(_get_full(sale.id, db))


@router.post("/{sale_id}/cancel", response_model=schemas.SaleOut)
def cancel_sale(sale_id: int, db: Session = Depends(get_db),
                 current: models.User = Depends(auth.require_admin)):
    sale = _get_full(sale_id, db)
    if sale.status == models.SaleStatus.cancelled:
        raise HTTPException(status_code=400, detail="Sale is already cancelled")

    for item in sale.items:
        item.product.quantity += item.quantity
        db.add(models.StockMovement(
            product_id=item.product_id, movement_type=models.MovementType.IN,
            quantity=item.quantity, reference=f"Sale #{sale.id} cancelled - stock restored",
        ))

    sale.status = models.SaleStatus.cancelled
    auth.log_action(db, current.id, "CANCEL", "sales", sale.id)
    db.commit()
    return _to_out(_get_full(sale.id, db))
