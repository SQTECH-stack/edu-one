from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import get_current_active_user

router = APIRouter(prefix="/notifications", tags=["通知"])

@router.get("", response_model=List[schemas.NotificationOut])
def list_notifications(
    unread_only: Optional[bool] = Query(False),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.Notification).filter(models.Notification.user_id == current_user.id)
    if unread_only:
        q = q.filter(models.Notification.read == False)
    return q.order_by(models.Notification.created_at.desc()).all()

@router.post("", response_model=schemas.NotificationOut)
def create_notification(
    req: schemas.NotificationCreate,
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    n = models.Notification(user_id=user_id, title=req.title, content=req.content)
    db.add(n)
    db.commit()
    db.refresh(n)
    return n

@router.put("/{nid}/read")
def mark_read(nid: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    n = db.query(models.Notification).filter(models.Notification.id == nid, models.Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="通知不存在")
    n.read = True
    db.commit()
    return {"success": True}

@router.put("/read-all")
def mark_all_read(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    db.query(models.Notification).filter(models.Notification.user_id == current_user.id, models.Notification.read == False).update({"read": True})
    db.commit()
    return {"success": True}

@router.delete("/{nid}")
def delete_notification(nid: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    n = db.query(models.Notification).filter(models.Notification.id == nid, models.Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="通知不存在")
    db.delete(n)
    db.commit()
    return {"success": True}
