from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation, get_password_hash

router = APIRouter(prefix="/users", tags=["用户"])

@router.get("", response_model=List[schemas.UserOut])
def list_users(
    role: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin', 'teacher'))
):
    q = db.query(models.User)
    if role:
        q = q.filter(models.User.role == role)
    if status:
        q = q.filter(models.User.status == status)
    if keyword:
        q = q.filter(
            (models.User.username.contains(keyword)) |
            (models.User.name.contains(keyword)) |
            (models.User.email.contains(keyword))
        )
    return q.order_by(models.User.created_at.desc()).all()

@router.get("/{user_id}", response_model=schemas.UserOut)
def get_user(user_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if current_user.role == 'student' and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="权限不足")
    return user

@router.post("", response_model=schemas.UserOut)
def create_user(
    req: schemas.UserCreate, request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin'))
):
    existing = db.query(models.User).filter(models.User.username == req.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="用户名已存在")
    user = models.User(
        username=req.username,
        password_hash=get_password_hash(req.password),
        name=req.name, role=req.role, email=req.email,
        avatar=req.avatar, status=req.status
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    log_operation(db, current_user.id, current_user.name, "用户创建", user.username, f"创建{req.role}账号", get_client_ip(request))
    return user

@router.put("/{user_id}", response_model=schemas.UserOut)
def update_user(
    user_id: str, req: schemas.UserUpdate, request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin'))
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    for field, value in req.model_dump(exclude_unset=True).items():
        if field == 'password' and value:
            setattr(user, 'password_hash', get_password_hash(value))
        elif hasattr(user, field):
            setattr(user, field, value)
    db.commit()
    db.refresh(user)
    log_operation(db, current_user.id, current_user.name, "用户更新", user.username, "更新用户信息", get_client_ip(request))
    return user

@router.delete("/{user_id}")
def delete_user(user_id: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    db.delete(user)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "用户删除", user.username, "删除用户账号", get_client_ip(request))
    return {"success": True}
