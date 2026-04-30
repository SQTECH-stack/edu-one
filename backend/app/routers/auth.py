from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import verify_password, create_access_token, get_client_ip, log_operation, get_password_hash, get_current_user

router = APIRouter(prefix="/auth", tags=["认证"])

@router.post("/login", response_model=schemas.Token)
def login(req: schemas.LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == req.username).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="账号或密码错误")
    if user.role != req.role:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="角色不匹配")
    if user.status != 'active':
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="账号已禁用")
    access_token = create_access_token(data={"sub": user.id, "role": user.role})
    log_operation(db, user.id, user.username, "用户登录", user.username, f"{user.role}登录成功", get_client_ip(request))
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=schemas.UserOutMe)
def get_me(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")
    return user

@router.post("/register", response_model=schemas.UserOut)
def register(req: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.username == req.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="用户名已存在")
    user = models.User(
        username=req.username,
        password_hash=get_password_hash(req.password),
        name=req.name,
        role=req.role,
        email=req.email,
        avatar=req.avatar,
        status=req.status
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
