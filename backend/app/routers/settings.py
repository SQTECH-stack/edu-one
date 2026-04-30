from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_client_ip, log_operation

router = APIRouter(prefix="/settings", tags=["系统设置"])

@router.get("", response_model=List[schemas.SystemSettingOut])
def list_settings(db: Session = Depends(get_db)):
    return db.query(models.SystemSetting).all()

@router.get("/{key}", response_model=Optional[schemas.SystemSettingOut])
def get_setting(key: str, db: Session = Depends(get_db)):
    return db.query(models.SystemSetting).filter(models.SystemSetting.key == key).first()

@router.post("", response_model=schemas.SystemSettingOut)
def create_setting(req: schemas.SystemSettingCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    existing = db.query(models.SystemSetting).filter(models.SystemSetting.key == req.key).first()
    if existing:
        existing.value = req.value
        existing.description = req.description
        db.commit()
        db.refresh(existing)
        return existing
    s = models.SystemSetting(**req.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    log_operation(db, current_user.id, current_user.name, "设置创建", s.key, f"创建设置: {s.key}", get_client_ip(request))
    return s

@router.put("/{sid}", response_model=schemas.SystemSettingOut)
def update_setting(sid: str, req: schemas.SystemSettingUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    s = db.query(models.SystemSetting).filter(models.SystemSetting.id == sid).first()
    if not s:
        raise HTTPException(status_code=404, detail="设置不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return s

@router.delete("/{sid}")
def delete_setting(sid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    s = db.query(models.SystemSetting).filter(models.SystemSetting.id == sid).first()
    if not s:
        raise HTTPException(status_code=404, detail="设置不存在")
    db.delete(s)
    db.commit()
    return {"success": True}
