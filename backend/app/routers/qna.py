from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/qna", tags=["答疑"])

@router.get("", response_model=List[schemas.QnAOut])
def list_qna(
    student_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.QnAMessage)
    if current_user.role == 'student':
        q = q.filter(models.QnAMessage.student_id == current_user.id)
    elif student_id:
        q = q.filter(models.QnAMessage.student_id == student_id)
    if status:
        q = q.filter(models.QnAMessage.status == status)
    return q.order_by(models.QnAMessage.created_at.desc()).all()

@router.post("", response_model=schemas.QnAOut)
def ask_question(req: schemas.QnACreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('student'))):
    msg = models.QnAMessage(student_id=current_user.id, teacher_id=req.teacher_id, content=req.content)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg

@router.put("/{mid}/reply", response_model=schemas.QnAOut)
def reply_question(mid: str, req: schemas.QnAReply, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    msg = db.query(models.QnAMessage).filter(models.QnAMessage.id == mid).first()
    if not msg:
        raise HTTPException(status_code=404, detail="问题不存在")
    msg.reply = req.reply
    msg.status = 'replied'
    msg.replied_at = datetime.utcnow()
    db.commit()
    db.refresh(msg)
    log_operation(db, current_user.id, current_user.name, "答疑回复", f"QnA-{mid}", "回复学生问题", get_client_ip(request))
    return msg

@router.delete("/{mid}")
def delete_question(mid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    msg = db.query(models.QnAMessage).filter(models.QnAMessage.id == mid).first()
    if not msg:
        raise HTTPException(status_code=404, detail="问题不存在")
    db.delete(msg)
    db.commit()
    return {"success": True}
