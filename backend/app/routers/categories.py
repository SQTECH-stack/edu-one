from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/categories", tags=["分类"])

@router.get("", response_model=List[schemas.CategoryOut])
def list_categories(type: Optional[str] = Query(None), db: Session = Depends(get_db)):
    q = db.query(models.Category)
    if type:
        q = q.filter(models.Category.type == type)
    return q.order_by(models.Category.sort).all()

@router.post("", response_model=schemas.CategoryOut)
def create_category(req: schemas.CategoryCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    cat = models.Category(**req.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    log_operation(db, current_user.id, current_user.name, "分类创建", cat.name, f"创建分类: {cat.name}", get_client_ip(request))
    return cat

@router.put("/{cat_id}", response_model=schemas.CategoryOut)
def update_category(cat_id: str, req: schemas.CategoryUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    cat = db.query(models.Category).filter(models.Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="分类不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    log_operation(db, current_user.id, current_user.name, "分类更新", cat.name, f"更新分类: {cat.name}", get_client_ip(request))
    return cat

@router.delete("/{cat_id}")
def delete_category(cat_id: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    cat = db.query(models.Category).filter(models.Category.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="分类不存在")
    db.delete(cat)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "分类删除", cat.name, f"删除分类: {cat.name}", get_client_ip(request))
    return {"success": True}
