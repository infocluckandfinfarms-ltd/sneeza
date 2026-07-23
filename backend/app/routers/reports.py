from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, auth

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _rows(db: Session, view_name: str, limit: int = 500):
    result = db.execute(text(f"SELECT * FROM {view_name} LIMIT :limit"), {"limit": limit})
    return [dict(r) for r in result.mappings().all()]


@router.get("/current-stock")
def current_stock(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_current_stock")


@router.get("/sales-summary")
def sales_summary(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_sales_summary")


@router.get("/purchase-summary")
def purchase_summary(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_purchase_summary")


@router.get("/daily-sales")
def daily_sales(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_daily_sales")


@router.get("/monthly-sales")
def monthly_sales(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_monthly_sales")


@router.get("/profit")
def profit_report(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_profit_report")


@router.get("/low-stock")
def low_stock(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_low_stock")


@router.get("/out-of-stock")
def out_of_stock(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_out_of_stock")


@router.get("/best-selling")
def best_selling(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_best_selling_products")


@router.get("/stock-valuation")
def stock_valuation(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return _rows(db, "vw_stock_valuation")


@router.get("/audit-log")
def audit_log(db: Session = Depends(get_db), _: models.User = Depends(auth.require_admin)):
    rows = db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).limit(500).all()
    return [
        {
            "id": r.id, "user_id": r.user_id, "action": r.action, "table_name": r.table_name,
            "record_id": r.record_id, "details": r.details, "created_at": r.created_at,
        }
        for r in rows
    ]
