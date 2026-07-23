from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])


@router.get("/", response_model=list[schemas.SupplierOut])
def list_suppliers(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return db.query(models.Supplier).order_by(models.Supplier.supplier_name).all()


@router.post("/", response_model=schemas.SupplierOut)
def create_supplier(payload: schemas.SupplierCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    sup = models.Supplier(**payload.model_dump())
    db.add(sup)
    auth.log_action(db, current.id, "CREATE", "suppliers", details=payload.supplier_name)
    db.commit()
    db.refresh(sup)
    return sup


@router.put("/{supplier_id}", response_model=schemas.SupplierOut)
def update_supplier(supplier_id: int, payload: schemas.SupplierCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    sup = db.query(models.Supplier).get(supplier_id)
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")
    for k, v in payload.model_dump().items():
        setattr(sup, k, v)
    auth.log_action(db, current.id, "UPDATE", "suppliers", supplier_id)
    db.commit()
    db.refresh(sup)
    return sup


@router.delete("/{supplier_id}")
def delete_supplier(supplier_id: int, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.require_admin)):
    sup = db.query(models.Supplier).get(supplier_id)
    if not sup:
        raise HTTPException(status_code=404, detail="Supplier not found")
    db.delete(sup)
    auth.log_action(db, current.id, "DELETE", "suppliers", supplier_id)
    db.commit()
    return {"detail": "Supplier deleted"}


@router.get("/{supplier_id}/history")
def supplier_history(supplier_id: int, db: Session = Depends(get_db),
                      _: models.User = Depends(auth.get_current_user)):
    rows = db.execute(
        text("SELECT * FROM vw_supplier_purchase_history WHERE supplier_id = :sid"),
        {"sid": supplier_id},
    ).mappings().all()
    return [dict(r) for r in rows]
