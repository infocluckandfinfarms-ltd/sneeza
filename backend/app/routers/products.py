from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/products", tags=["products"])


def _to_out(p: models.Product) -> schemas.ProductOut:
    out = schemas.ProductOut.model_validate(p)
    out.category_name = p.category.category_name if p.category else None
    return out


@router.get("/", response_model=list[schemas.ProductOut])
def list_products(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    active_only: bool = True,
    db: Session = Depends(get_db),
    _: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.Product).options(joinedload(models.Product.category))
    if active_only:
        q = q.filter(models.Product.is_active == True)  # noqa: E712
    if category_id:
        q = q.filter(models.Product.category_id == category_id)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (models.Product.product_name.ilike(like)) | (models.Product.barcode.ilike(like))
        )
    products = q.order_by(models.Product.product_name).all()
    return [_to_out(p) for p in products]


@router.get("/barcode/{barcode}", response_model=schemas.ProductOut)
def get_by_barcode(barcode: str, db: Session = Depends(get_db),
                    _: models.User = Depends(auth.get_current_user)):
    p = db.query(models.Product).options(joinedload(models.Product.category)).filter(
        models.Product.barcode == barcode
    ).first()
    if not p:
        raise HTTPException(status_code=404, detail="No product found for this barcode")
    return _to_out(p)


@router.get("/{product_id}", response_model=schemas.ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db),
                 _: models.User = Depends(auth.get_current_user)):
    p = db.query(models.Product).options(joinedload(models.Product.category)).get(product_id)
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    return _to_out(p)


@router.post("/", response_model=schemas.ProductOut)
def create_product(payload: schemas.ProductCreate, db: Session = Depends(get_db),
                    current: models.User = Depends(auth.get_current_user)):
    if payload.barcode:
        existing = db.query(models.Product).filter(models.Product.barcode == payload.barcode).first()
        if existing:
            raise HTTPException(status_code=400, detail="A product with this barcode already exists")

    product = models.Product(**payload.model_dump())
    db.add(product)
    db.flush()

    # Initial stock is recorded as a stock movement too, for a complete audit trail
    if product.quantity and product.quantity > 0:
        db.add(models.StockMovement(
            product_id=product.id, movement_type=models.MovementType.IN,
            quantity=product.quantity, reference="Initial stock on product creation",
        ))

    auth.log_action(db, current.id, "CREATE", "products", details=payload.product_name)
    db.commit()
    db.refresh(product)
    return _to_out(product)


@router.put("/{product_id}", response_model=schemas.ProductOut)
def update_product(product_id: int, payload: schemas.ProductUpdate, db: Session = Depends(get_db),
                    current: models.User = Depends(auth.get_current_user)):
    product = db.query(models.Product).get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    if payload.barcode and payload.barcode != product.barcode:
        existing = db.query(models.Product).filter(models.Product.barcode == payload.barcode).first()
        if existing:
            raise HTTPException(status_code=400, detail="A product with this barcode already exists")

    for k, v in payload.model_dump().items():
        setattr(product, k, v)

    auth.log_action(db, current.id, "UPDATE", "products", product_id)
    db.commit()
    db.refresh(product)
    return _to_out(product)


@router.delete("/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db),
                    current: models.User = Depends(auth.require_admin)):
    product = db.query(models.Product).get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    # Soft delete: keep history intact for past sales/purchases/reports
    product.is_active = False
    auth.log_action(db, current.id, "DELETE", "products", product_id, "soft-deleted")
    db.commit()
    return {"detail": "Product deactivated"}


@router.get("/{product_id}/stock-history", response_model=list[schemas.StockMovementOut])
def stock_history(product_id: int, db: Session = Depends(get_db),
                   _: models.User = Depends(auth.get_current_user)):
    return db.query(models.StockMovement).filter(
        models.StockMovement.product_id == product_id
    ).order_by(models.StockMovement.movement_date.desc()).all()
