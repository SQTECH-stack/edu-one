from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.dependencies import get_current_active_user

router = APIRouter(prefix="/progress", tags=["学习进度"])

@router.get("", response_model=List[schemas.StudyProgressOut])
def list_progress(
    user_id: Optional[str] = Query(None),
    course_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.StudyProgress)
    if current_user.role == 'student':
        q = q.filter(models.StudyProgress.user_id == current_user.id)
    elif user_id:
        q = q.filter(models.StudyProgress.user_id == user_id)
    if course_id:
        q = q.filter(models.StudyProgress.course_id == course_id)
    return q.order_by(models.StudyProgress.last_study_at.desc()).all()

@router.post("", response_model=schemas.StudyProgressOut)
def update_progress(req: schemas.StudyProgressCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    if current_user.role == 'student':
        req.user_id = current_user.id
    p = db.query(models.StudyProgress).filter(
        models.StudyProgress.user_id == req.user_id,
        models.StudyProgress.course_id == req.course_id
    ).first()
    if p:
        p.progress = req.progress
        p.completed = req.completed
        p.last_study_at = datetime.utcnow()
    else:
        p = models.StudyProgress(**req.model_dump(), last_study_at=datetime.utcnow())
        db.add(p)
    db.commit()
    db.refresh(p)
    return p

@router.put("/{pid}", response_model=schemas.StudyProgressOut)
def patch_progress(pid: str, req: schemas.StudyProgressUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    p = db.query(models.StudyProgress).filter(models.StudyProgress.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="进度不存在")
    if current_user.role == 'student' and p.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    p.last_study_at = datetime.utcnow()
    db.commit()
    db.refresh(p)
    return p
