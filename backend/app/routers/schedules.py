from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/schedules", tags=["课表"])

@router.get("", response_model=List[schemas.ScheduleOut])
def list_schedules(
    teacher_id: Optional[str] = Query(None),
    plan_id: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.Schedule)
    if current_user.role == 'teacher':
        q = q.filter(models.Schedule.teacher_id == current_user.id)
    elif teacher_id:
        q = q.filter(models.Schedule.teacher_id == teacher_id)
    if plan_id:
        q = q.filter(models.Schedule.plan_id == plan_id)
    if type:
        q = q.filter(models.Schedule.type == type)
    return q.order_by(models.Schedule.start_time).all()

@router.post("", response_model=schemas.ScheduleOut)
def create_schedule(req: schemas.ScheduleCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    if current_user.role == 'teacher':
        req.teacher_id = current_user.id
    s = models.Schedule(**req.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    log_operation(db, current_user.id, current_user.name, "课表创建", s.title, f"创建课表: {s.title}", get_client_ip(request))
    return s

@router.put("/{sid}", response_model=schemas.ScheduleOut)
def update_schedule(sid: str, req: schemas.ScheduleUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    s = db.query(models.Schedule).filter(models.Schedule.id == sid).first()
    if not s:
        raise HTTPException(status_code=404, detail="课表不存在")
    if current_user.role == 'teacher' and s.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return s

@router.delete("/{sid}")
def delete_schedule(sid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    s = db.query(models.Schedule).filter(models.Schedule.id == sid).first()
    if not s:
        raise HTTPException(status_code=404, detail="课表不存在")
    if current_user.role == 'teacher' and s.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    db.delete(s)
    db.commit()
    return {"success": True}
