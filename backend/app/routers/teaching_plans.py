from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/teaching-plans", tags=["教学计划"])

@router.get("", response_model=List[schemas.TeachingPlanOut])
def list_plans(
    teacher_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.TeachingPlan)
    if current_user.role == 'teacher':
        q = q.filter(models.TeachingPlan.teacher_id == current_user.id)
    elif teacher_id:
        q = q.filter(models.TeachingPlan.teacher_id == teacher_id)
    if status:
        q = q.filter(models.TeachingPlan.status == status)
    if keyword:
        q = q.filter(models.TeachingPlan.title.contains(keyword))
    return q.order_by(models.TeachingPlan.created_at.desc()).all()

@router.get("/{plan_id}", response_model=schemas.TeachingPlanOut)
def get_plan(plan_id: str, db: Session = Depends(get_db)):
    plan = db.query(models.TeachingPlan).filter(models.TeachingPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="教学计划不存在")
    return plan

@router.post("", response_model=schemas.TeachingPlanOut)
def create_plan(req: schemas.TeachingPlanCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    plan = models.TeachingPlan(
        title=req.title, teacher_id=current_user.id,
        start_date=req.start_date, end_date=req.end_date,
        status=req.status, student_count=req.student_count, goal=req.goal
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    if req.course_ids:
        for cid in req.course_ids:
            c = db.query(models.Course).filter(models.Course.id == cid).first()
            if c:
                plan.courses.append(c)
    if req.student_ids:
        for sid in req.student_ids:
            s = db.query(models.User).filter(models.User.id == sid, models.User.role == 'student').first()
            if s:
                plan.students.append(s)
    db.commit()
    db.refresh(plan)
    log_operation(db, current_user.id, current_user.name, "教学计划创建", plan.title, f"创建教学计划: {plan.title}", get_client_ip(request))
    return plan

@router.put("/{plan_id}", response_model=schemas.TeachingPlanOut)
def update_plan(plan_id: str, req: schemas.TeachingPlanUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    plan = db.query(models.TeachingPlan).filter(models.TeachingPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="教学计划不存在")
    if current_user.role == 'teacher' and plan.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    for k, v in req.model_dump(exclude_unset=True).items():
        if k not in ('course_ids', 'student_ids'):
            setattr(plan, k, v)
    if req.course_ids is not None:
        plan.courses = []
        for cid in req.course_ids:
            c = db.query(models.Course).filter(models.Course.id == cid).first()
            if c:
                plan.courses.append(c)
    if req.student_ids is not None:
        plan.students = []
        for sid in req.student_ids:
            s = db.query(models.User).filter(models.User.id == sid, models.User.role == 'student').first()
            if s:
                plan.students.append(s)
    db.commit()
    db.refresh(plan)
    log_operation(db, current_user.id, current_user.name, "教学计划更新", plan.title, f"更新教学计划: {plan.title}", get_client_ip(request))
    return plan

@router.delete("/{plan_id}")
def delete_plan(plan_id: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    plan = db.query(models.TeachingPlan).filter(models.TeachingPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="教学计划不存在")
    if current_user.role == 'teacher' and plan.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    db.delete(plan)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "教学计划删除", plan.title, f"删除教学计划: {plan.title}", get_client_ip(request))
    return {"success": True}
