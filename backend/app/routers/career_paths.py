from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/career-paths", tags=["职业路径"])

@router.get("", response_model=List[schemas.CareerPathOut])
def list_paths(db: Session = Depends(get_db)):
    return db.query(models.CareerPath).order_by(models.CareerPath.created_at.desc()).all()

@router.get("/{pid}", response_model=schemas.CareerPathOut)
def get_path(pid: str, db: Session = Depends(get_db)):
    p = db.query(models.CareerPath).filter(models.CareerPath.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="职业路径不存在")
    return p

@router.post("", response_model=schemas.CareerPathOut)
def create_path(req: schemas.CareerPathCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    p = models.CareerPath(title=req.title, description=req.description, total_courses=req.total_courses, completed_courses=req.completed_courses)
    db.add(p)
    db.commit()
    db.refresh(p)
    if req.stages:
        for s in req.stages:
            stage = models.CareerPathStage(path_id=p.id, name=s.name, required_score=s.required_score, sort=s.sort)
            db.add(stage)
            db.commit()
            db.refresh(stage)
            for cid in s.course_ids:
                c = db.query(models.Course).filter(models.Course.id == cid).first()
                if c:
                    stage.courses.append(c)
            db.commit()
    db.refresh(p)
    log_operation(db, current_user.id, current_user.name, "职业路径创建", p.title, f"创建职业路径: {p.title}", get_client_ip(request))
    return p

@router.put("/{pid}", response_model=schemas.CareerPathOut)
def update_path(pid: str, req: schemas.CareerPathUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    p = db.query(models.CareerPath).filter(models.CareerPath.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="职业路径不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        if k != 'stages':
            setattr(p, k, v)
    if req.stages is not None:
        for s in p.stages:
            db.delete(s)
        db.commit()
        for s in req.stages:
            stage = models.CareerPathStage(path_id=p.id, name=s.name, required_score=s.required_score, sort=s.sort)
            db.add(stage)
            db.commit()
            db.refresh(stage)
            for cid in s.course_ids:
                c = db.query(models.Course).filter(models.Course.id == cid).first()
                if c:
                    stage.courses.append(c)
            db.commit()
    db.commit()
    db.refresh(p)
    return p

@router.delete("/{pid}")
def delete_path(pid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    p = db.query(models.CareerPath).filter(models.CareerPath.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="职业路径不存在")
    db.delete(p)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "职业路径删除", p.title, f"删除职业路径: {p.title}", get_client_ip(request))
    return {"success": True}
