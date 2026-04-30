from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/courses", tags=["课程"])

@router.get("", response_model=List[schemas.CourseOut])
def list_courses(
    type: Optional[str] = Query(None),
    category_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    q = db.query(models.Course)
    if type:
        q = q.filter(models.Course.type == type)
    if category_id:
        q = q.filter(models.Course.category_id == category_id)
    if status:
        q = q.filter(models.Course.status == status)
    if keyword:
        q = q.filter(models.Course.title.contains(keyword))
    return q.order_by(models.Course.created_at.desc()).all()

@router.get("/{course_id}", response_model=schemas.CourseOut)
def get_course(course_id: str, db: Session = Depends(get_db)):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    return course

@router.post("", response_model=schemas.CourseOut)
def create_course(req: schemas.CourseCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    course = models.Course(**req.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    log_operation(db, current_user.id, current_user.name, "课程创建", course.title, f"创建课程: {course.title}", get_client_ip(request))
    return course

@router.put("/{course_id}", response_model=schemas.CourseOut)
def update_course(course_id: str, req: schemas.CourseUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(course, k, v)
    db.commit()
    db.refresh(course)
    log_operation(db, current_user.id, current_user.name, "课程更新", course.title, f"更新课程: {course.title}", get_client_ip(request))
    return course

@router.delete("/{course_id}")
def delete_course(course_id: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    course = db.query(models.Course).filter(models.Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="课程不存在")
    db.delete(course)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "课程删除", course.title, f"删除课程: {course.title}", get_client_ip(request))
    return {"success": True}
