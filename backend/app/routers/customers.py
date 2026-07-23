from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text, func
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/customers", tags=["customers"])


@router.get("/", response_model=list[schemas.CustomerOut])
def list_customers(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return db.query(models.Customer).order_by(models.Customer.customer_name).all()


@router.post("/", response_model=schemas.CustomerOut)
def create_customer(payload: schemas.CustomerCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    cust = models.Customer(**payload.model_dump())
    db.add(cust)
    auth.log_action(db, current.id, "CREATE", "customers", details=payload.customer_name)
    db.commit()
    db.refresh(cust)
    return cust


@router.put("/{customer_id}", response_model=schemas.CustomerOut)
def update_customer(customer_id: int, payload: schemas.CustomerCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    cust = db.query(models.Customer).get(customer_id)
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    for k, v in payload.model_dump().items():
        setattr(cust, k, v)
    auth.log_action(db, current.id, "UPDATE", "customers", customer_id)
    db.commit()
    db.refresh(cust)
    return cust


@router.delete("/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.require_admin)):
    cust = db.query(models.Customer).get(customer_id)
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(cust)
    auth.log_action(db, current.id, "DELETE", "customers", customer_id)
    db.commit()
    return {"detail": "Customer deleted"}


@router.get("/{customer_id}/history")
def customer_history(customer_id: int, db: Session = Depends(get_db),
                      _: models.User = Depends(auth.get_current_user)):
    rows = db.execute(
        text("SELECT * FROM vw_customer_purchase_history WHERE customer_id = :cid"),
        {"cid": customer_id},
    ).mappings().all()
    return [dict(r) for r in rows]


@router.get("/{customer_id}/outstanding-balance")
def customer_outstanding_balance(customer_id: int, db: Session = Depends(get_db),
                                  _: models.User = Depends(auth.get_current_user)):
    # Optional feature: since this system is cash/card/mobile-money settled at point
    # of sale, "outstanding balance" tracks any sales marked with payment_method
    # left unpaid via future credit-sale support. Currently returns 0 unless a
    # credit ledger is added; exposed here so the frontend has a stable endpoint.
    total = db.query(func.coalesce(func.sum(models.Sale.total_amount), 0)).filter(
        models.Sale.customer_id == customer_id,
        models.Sale.status == models.SaleStatus.completed,
    ).scalar()
    return {"customer_id": customer_id, "lifetime_spend": total, "outstanding_balance": 0}
