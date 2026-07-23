from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import (
    auth as auth_router,
    users,
    categories,
    suppliers,
    customers,
    products,
    purchases,
    sales,
    dashboard,
    reports,
    backup,
)

app = FastAPI(
    title="Supermarket Inventory & POS System",
    description="FastAPI backend for a Windows desktop supermarket inventory and point-of-sale system.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(users.router)
app.include_router(categories.router)
app.include_router(suppliers.router)
app.include_router(customers.router)
app.include_router(products.router)
app.include_router(purchases.router)
app.include_router(sales.router)
app.include_router(dashboard.router)
app.include_router(reports.router)
app.include_router(backup.router)


@app.get("/")
def root():
    return {"status": "ok", "service": "Supermarket POS API"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}
