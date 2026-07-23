from datetime import datetime
from decimal import Decimal
from typing import Optional, List

from pydantic import BaseModel, ConfigDict

from app.models import UserRole, MovementType, PurchaseStatus, SaleStatus, PaymentMethod


# ---------- Auth ----------
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    full_name: str
    username: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UserCreate(BaseModel):
    username: str
    password: str
    full_name: str
    role: UserRole = UserRole.employee


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


# ---------- Category ----------
class CategoryBase(BaseModel):
    category_name: str
    description: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class CategoryOut(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Supplier ----------
class SupplierBase(BaseModel):
    supplier_name: str
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierOut(SupplierBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Customer ----------
class CustomerBase(BaseModel):
    customer_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class CustomerOut(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Product ----------
class ProductBase(BaseModel):
    product_name: str
    barcode: Optional[str] = None
    category_id: Optional[int] = None
    image_url: Optional[str] = None
    reorder_level: int = 10
    cost_price: Decimal
    selling_price: Decimal
    is_active: bool = True


class ProductCreate(ProductBase):
    quantity: int = 0


class ProductUpdate(ProductBase):
    pass


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    quantity: int
    created_at: datetime
    category_name: Optional[str] = None


# ---------- Stock movement ----------
class StockMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    movement_type: MovementType
    quantity: int
    reference: Optional[str] = None
    movement_date: datetime


# ---------- Purchases ----------
class PurchaseItemCreate(BaseModel):
    product_id: int
    quantity: int
    cost_price: Decimal


class PurchaseCreate(BaseModel):
    supplier_id: int
    items: List[PurchaseItemCreate]


class PurchaseItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    product_name: Optional[str] = None
    quantity: int
    cost_price: Decimal


class PurchaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    supplier_id: int
    supplier_name: Optional[str] = None
    purchase_date: datetime
    total_amount: Decimal
    status: PurchaseStatus
    items: List[PurchaseItemOut] = []


# ---------- Sales ----------
class SaleItemCreate(BaseModel):
    product_id: int
    quantity: int
    price: Decimal


class SaleCreate(BaseModel):
    customer_id: Optional[int] = None
    discount: Decimal = Decimal("0")
    payment_method: PaymentMethod = PaymentMethod.cash
    items: List[SaleItemCreate]


class SaleItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int
    product_name: Optional[str] = None
    quantity: int
    price: Decimal


class SaleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_id: Optional[int] = None
    customer_name: Optional[str] = None
    sale_date: datetime
    total_amount: Decimal
    discount: Decimal
    payment_method: PaymentMethod
    status: SaleStatus
    items: List[SaleItemOut] = []
