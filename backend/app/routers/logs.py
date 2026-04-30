from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role

router = APIRouter(prefix="/logs", tags=["操作日志"])

@router.get("", response_model=List[schemas.OperationLogOut])
def list_logs(
    user_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin'))
):
    q = db.query(models.OperationLog)
    if user_id:
        q = q.filter(models.OperationLog.user_id == user_id)
    if action:
        q = q.filter(models.OperationLog.action.contains(action))
    if level:
        q = q.filter(models.OperationLog.level == level)
    total = q.count()
    items = q.order_by(models.OperationLog.timestamp.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return items
