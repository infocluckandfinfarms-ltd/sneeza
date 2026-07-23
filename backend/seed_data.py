"""
Run after init_db.py to populate sample data:
    python seed_data.py
"""
from decimal import Decimal

from app.database import SessionLocal
from app import models
from app.auth import hash_password


def main():
    db = SessionLocal()
    try:
        if db.query(models.User).count() == 0:
            print("Creating default users ...")
            db.add_all([
                models.User(
                    username="admin", password_hash=hash_password("Admin@123"),
                    full_name="System Administrator", role=models.UserRole.admin,
                ),
                models.User(
                    username="cashier", password_hash=hash_password("Cashier@123"),
                    full_name="Front Desk Cashier", role=models.UserRole.employee,
                ),
            ])
            db.commit()

        if db.query(models.Category).count() == 0:
            print("Creating categories ...")
            categories = [
                models.Category(category_name="Beverages", description="Soft drinks, juices, water"),
                models.Category(category_name="Dairy", description="Milk, cheese, yoghurt"),
                models.Category(category_name="Bakery", description="Bread, pastries"),
                models.Category(category_name="Grocery", description="Rice, oil, canned goods"),
                models.Category(category_name="Household", description="Cleaning and home supplies"),
            ]
            db.add_all(categories)
            db.commit()

        cats = {c.category_name: c.id for c in db.query(models.Category).all()}

        if db.query(models.Supplier).count() == 0:
            print("Creating suppliers ...")
            db.add_all([
                models.Supplier(supplier_name="Accra Wholesale Traders", contact_person="Kwame Mensah",
                                 phone="0244000111", email="sales@accrawholesale.com", address="Accra, Ghana"),
                models.Supplier(supplier_name="Kumasi Fresh Foods Ltd", contact_person="Ama Owusu",
                                 phone="0244000222", email="orders@kumasifresh.com", address="Kumasi, Ghana"),
            ])
            db.commit()

        suppliers = db.query(models.Supplier).all()

        if db.query(models.Customer).count() == 0:
            print("Creating customers ...")
            db.add_all([
                models.Customer(customer_name="Walk-in Customer", phone="", email="", address=""),
                models.Customer(customer_name="Grace Boateng", phone="0201234567", email="grace@example.com",
                                 address="East Legon, Accra"),
                models.Customer(customer_name="Samuel Owusu", phone="0207654321", email="samuel@example.com",
                                 address="Ashanti Region"),
            ])
            db.commit()

        if db.query(models.Product).count() == 0:
            print("Creating products ...")
            products = [
                models.Product(product_name="Coca-Cola 500ml", barcode="6001000001015",
                                category_id=cats["Beverages"], quantity=100, reorder_level=20,
                                cost_price=Decimal("2.50"), selling_price=Decimal("4.00")),
                models.Product(product_name="Voltic Water 1.5L", barcode="6001000001022",
                                category_id=cats["Beverages"], quantity=150, reorder_level=30,
                                cost_price=Decimal("2.00"), selling_price=Decimal("3.50")),
                models.Product(product_name="Fan Milk Yoghurt", barcode="6001000001039",
                                category_id=cats["Dairy"], quantity=60, reorder_level=15,
                                cost_price=Decimal("4.00"), selling_price=Decimal("6.50")),
                models.Product(product_name="Fresh Milk 1L", barcode="6001000001046",
                                category_id=cats["Dairy"], quantity=40, reorder_level=10,
                                cost_price=Decimal("12.00"), selling_price=Decimal("16.00")),
                models.Product(product_name="Sliced Bread (Large)", barcode="6001000001053",
                                category_id=cats["Bakery"], quantity=35, reorder_level=10,
                                cost_price=Decimal("8.00"), selling_price=Decimal("12.00")),
                models.Product(product_name="Jasmine Rice 5kg", barcode="6001000001060",
                                category_id=cats["Grocery"], quantity=80, reorder_level=15,
                                cost_price=Decimal("55.00"), selling_price=Decimal("70.00")),
                models.Product(product_name="Frytol Cooking Oil 1L", barcode="6001000001077",
                                category_id=cats["Grocery"], quantity=70, reorder_level=15,
                                cost_price=Decimal("22.00"), selling_price=Decimal("28.00")),
                models.Product(product_name="Omo Washing Powder 900g", barcode="6001000001084",
                                category_id=cats["Household"], quantity=6, reorder_level=10,
                                cost_price=Decimal("18.00"), selling_price=Decimal("24.00")),
                models.Product(product_name="Ariel Detergent 1kg", barcode="6001000001091",
                                category_id=cats["Household"], quantity=0, reorder_level=10,
                                cost_price=Decimal("20.00"), selling_price=Decimal("27.00")),
            ]
            db.add_all(products)
            db.commit()
            print("NOTE: initial product quantities above were inserted directly for demo purposes.")
            print("From here on, stock only changes via purchases/sales so triggers stay authoritative.")

        print("Seed data complete.")
        print("Login with -> admin / Admin@123  (Administrator)")
        print("Login with -> cashier / Cashier@123  (Employee)")
    finally:
        db.close()


if __name__ == "__main__":
    main()
