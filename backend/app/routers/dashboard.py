from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, auth

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    total_products = db.query(models.Product).filter(models.Product.is_active == True).count()  # noqa: E712
    total_categories = db.query(models.Category).count()
    total_suppliers = db.query(models.Supplier).count()
    total_customers = db.query(models.Customer).count()

    valuation = db.execute(text("SELECT * FROM vw_stock_valuation")).mappings().first()

    today = datetime.utcnow().date()
    todays_sales = db.execute(
        text("""SELECT COALESCE(SUM(total_amount),0) AS total, COUNT(*) AS cnt
                 FROM sales WHERE sale_date::date = :today AND status = 'completed'"""),
        {"today": today},
    ).mappings().first()

    todays_purchases = db.execute(
        text("""SELECT COALESCE(SUM(total_amount),0) AS total, COUNT(*) AS cnt
                 FROM purchases WHERE purchase_date::date = :today AND status = 'completed'"""),
        {"today": today},
    ).mappings().first()

    low_stock_count = db.execute(text("SELECT COUNT(*) AS cnt FROM vw_low_stock")).scalar()
    out_of_stock_count = db.execute(text("SELECT COUNT(*) AS cnt FROM vw_out_of_stock")).scalar()

    monthly = db.execute(text("SELECT * FROM vw_monthly_sales LIMIT 1")).mappings().first()
    monthly_revenue = monthly["total_revenue"] if monthly else 0

    monthly_profit = db.execute(
        text("""SELECT COALESCE(SUM(profit),0) AS profit FROM vw_profit_report
                 WHERE date_trunc('month', sale_date) = date_trunc('month', now())"""),
    ).scalar()

    recent_sales = db.execute(
        text("""SELECT s.id, s.sale_date, s.total_amount, s.payment_method, s.status,
                        COALESCE(c.customer_name, 'Walk-in') AS customer_name
                 FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
                 ORDER BY s.sale_date DESC LIMIT 8"""),
    ).mappings().all()

    recent_purchases = db.execute(
        text("""SELECT p.id, p.purchase_date, p.total_amount, p.status, su.supplier_name
                 FROM purchases p JOIN suppliers su ON su.id = p.supplier_id
                 ORDER BY p.purchase_date DESC LIMIT 8"""),
    ).mappings().all()

    return {
        "total_products": total_products,
        "total_categories": total_categories,
        "total_suppliers": total_suppliers,
        "total_customers": total_customers,
        "current_stock_value": float(valuation["total_value_at_cost"]) if valuation else 0,
        "todays_sales_total": float(todays_sales["total"]),
        "todays_sales_count": todays_sales["cnt"],
        "todays_purchases_total": float(todays_purchases["total"]),
        "todays_purchases_count": todays_purchases["cnt"],
        "low_stock_alert_count": low_stock_count,
        "out_of_stock_alert_count": out_of_stock_count,
        "monthly_revenue": float(monthly_revenue) if monthly_revenue else 0,
        "monthly_profit": float(monthly_profit) if monthly_profit else 0,
        "recent_sales": [dict(r) for r in recent_sales],
        "recent_purchases": [dict(r) for r in recent_purchases],
    }
