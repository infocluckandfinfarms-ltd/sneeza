from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/categories", tags=["categories"])


@router.get("/", response_model=list[schemas.CategoryOut])
def list_categories(db: Session = Depends(get_db), _: models.User = Depends(auth.get_current_user)):
    return db.query(models.Category).order_by(models.Category.category_name).all()


@router.post("/", response_model=schemas.CategoryOut)
def create_category(payload: schemas.CategoryCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    cat = models.Category(**payload.model_dump())
    db.add(cat)
    auth.log_action(db, current.id, "CREATE", "categories", details=payload.category_name)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/{category_id}", response_model=schemas.CategoryOut)
def update_category(category_id: int, payload: schemas.CategoryCreate, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.get_current_user)):
    cat = db.query(models.Category).get(category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for k, v in payload.model_dump().items():
        setattr(cat, k, v)
    auth.log_action(db, current.id, "UPDATE", "categories", category_id)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db),
                     current: models.User = Depends(auth.require_admin)):
    cat = db.query(models.Category).get(category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    db.delete(cat)
    auth.log_action(db, current.id, "DELETE", "categories", category_id)
    db.commit()
    return {"detail": "Category deleted"}
