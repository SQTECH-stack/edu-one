from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/exams", tags=["考试"])

# --- 题目 ---
@router.get("/questions", response_model=List[schemas.ExamQuestionOut])
def list_questions(
    category: Optional[str] = Query(None),
    difficulty: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_role('admin', 'teacher'))
):
    q = db.query(models.ExamQuestion)
    if category:
        q = q.filter(models.ExamQuestion.category == category)
    if difficulty:
        q = q.filter(models.ExamQuestion.difficulty == difficulty)
    if type:
        q = q.filter(models.ExamQuestion.type == type)
    return q.order_by(models.ExamQuestion.created_at.desc()).all()

@router.post("/questions", response_model=schemas.ExamQuestionOut)
def create_question(req: schemas.ExamQuestionCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    q = models.ExamQuestion(**req.model_dump())
    db.add(q)
    db.commit()
    db.refresh(q)
    log_operation(db, current_user.id, current_user.name, "题库创建", q.content[:30], f"创建题目", get_client_ip(request))
    return q

@router.put("/questions/{qid}", response_model=schemas.ExamQuestionOut)
def update_question(qid: str, req: schemas.ExamQuestionUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    q = db.query(models.ExamQuestion).filter(models.ExamQuestion.id == qid).first()
    if not q:
        raise HTTPException(status_code=404, detail="题目不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(q, k, v)
    db.commit()
    db.refresh(q)
    return q

@router.delete("/questions/{qid}")
def delete_question(qid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    q = db.query(models.ExamQuestion).filter(models.ExamQuestion.id == qid).first()
    if not q:
        raise HTTPException(status_code=404, detail="题目不存在")
    db.delete(q)
    db.commit()
    return {"success": True}

# --- 试卷 ---
@router.get("/papers", response_model=List[schemas.ExamPaperOut])
def list_papers(
    status: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    q = db.query(models.ExamPaper)
    if status:
        q = q.filter(models.ExamPaper.status == status)
    if keyword:
        q = q.filter(models.ExamPaper.title.contains(keyword))
    return q.order_by(models.ExamPaper.created_at.desc()).all()

@router.get("/papers/{pid}", response_model=schemas.ExamPaperOut)
def get_paper(pid: str, db: Session = Depends(get_db)):
    p = db.query(models.ExamPaper).filter(models.ExamPaper.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="试卷不存在")
    return p

@router.post("/papers", response_model=schemas.ExamPaperOut)
def create_paper(req: schemas.ExamPaperCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    p = models.ExamPaper(
        title=req.title, duration=req.duration, total_score=req.total_score,
        pass_score=req.pass_score, type=req.type, status=req.status
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    if req.question_ids:
        for qid in req.question_ids:
            q = db.query(models.ExamQuestion).filter(models.ExamQuestion.id == qid).first()
            if q:
                p.questions.append(q)
    db.commit()
    db.refresh(p)
    log_operation(db, current_user.id, current_user.name, "试卷创建", p.title, f"创建试卷: {p.title}", get_client_ip(request))
    return p

@router.put("/papers/{pid}", response_model=schemas.ExamPaperOut)
def update_paper(pid: str, req: schemas.ExamPaperUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    p = db.query(models.ExamPaper).filter(models.ExamPaper.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="试卷不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        if k != 'question_ids':
            setattr(p, k, v)
    if req.question_ids is not None:
        p.questions = []
        for qid in req.question_ids:
            q = db.query(models.ExamQuestion).filter(models.ExamQuestion.id == qid).first()
            if q:
                p.questions.append(q)
    db.commit()
    db.refresh(p)
    return p

@router.delete("/papers/{pid}")
def delete_paper(pid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    p = db.query(models.ExamPaper).filter(models.ExamPaper.id == pid).first()
    if not p:
        raise HTTPException(status_code=404, detail="试卷不存在")
    db.delete(p)
    db.commit()
    return {"success": True}

# --- 考试结果 ---
@router.post("/papers/{pid}/start")
def start_exam(pid: str, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('student'))):
    paper = db.query(models.ExamPaper).filter(models.ExamPaper.id == pid).first()
    if not paper:
        raise HTTPException(status_code=404, detail="试卷不存在")
    existing = db.query(models.ExamResult).filter(
        models.ExamResult.paper_id == pid,
        models.ExamResult.student_id == current_user.id,
        models.ExamResult.status == 'in_progress'
    ).first()
    if existing:
        return existing
    result = models.ExamResult(paper_id=pid, student_id=current_user.id, status='in_progress')
    db.add(result)
    db.commit()
    db.refresh(result)
    return result

@router.post("/results/{rid}/submit")
def submit_exam(rid: str, req: schemas.ExamSubmit, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('student'))):
    result = db.query(models.ExamResult).filter(models.ExamResult.id == rid).first()
    if not result or result.student_id != current_user.id:
        raise HTTPException(status_code=404, detail="考试记录不存在")
    if result.status == 'submitted':
        raise HTTPException(status_code=400, detail="已提交")
    total_score = 0
    for ans in req.answers:
        q = db.query(models.ExamQuestion).filter(models.ExamQuestion.id == ans.question_id).first()
        score = 0
        if q:
            if q.type in ('single', 'judgment', 'fill'):
                if str(ans.answer).strip() == str(q.answer).strip():
                    score = q.score
            elif q.type == 'multiple':
                correct = set(str(q.answer).split(',')) if isinstance(q.answer, str) else set(q.answer)
                given = set(str(ans.answer).split(',')) if isinstance(ans.answer, str) else set(ans.answer)
                if correct == given:
                    score = q.score
            # practical needs manual grading
        sa = models.StudentAnswer(result_id=rid, question_id=ans.question_id, answer=ans.answer, score=score)
        db.add(sa)
        total_score += score
    result.score = total_score
    result.status = 'submitted'
    result.submitted_at = datetime.utcnow()
    db.commit()
    db.refresh(result)
    return result

@router.get("/results", response_model=List[schemas.ExamResultOut])
def list_results(
    student_id: Optional[str] = Query(None),
    paper_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.ExamResult)
    if current_user.role == 'student':
        q = q.filter(models.ExamResult.student_id == current_user.id)
    elif student_id:
        q = q.filter(models.ExamResult.student_id == student_id)
    if paper_id:
        q = q.filter(models.ExamResult.paper_id == paper_id)
    return q.order_by(models.ExamResult.started_at.desc()).all()

@router.get("/results/{rid}", response_model=schemas.ExamResultOut)
def get_result(rid: str, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    r = db.query(models.ExamResult).filter(models.ExamResult.id == rid).first()
    if not r:
        raise HTTPException(status_code=404, detail="记录不存在")
    if current_user.role == 'student' and r.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    return r

@router.put("/results/{rid}/grade")
def grade_exam(rid: str, req: schemas.ExamGrade, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'teacher'))):
    result = db.query(models.ExamResult).filter(models.ExamResult.id == rid).first()
    if not result:
        raise HTTPException(status_code=404, detail="记录不存在")
    total = 0
    for ans in req.answers:
        sa = db.query(models.StudentAnswer).filter(
            models.StudentAnswer.result_id == rid,
            models.StudentAnswer.question_id == ans.question_id
        ).first()
        if sa:
            sa.score = int(ans.answer) if str(ans.answer).isdigit() else 0
            total += sa.score or 0
    result.score = total
    result.status = 'graded'
    db.commit()
    db.refresh(result)
    log_operation(db, current_user.id, current_user.name, "考试阅卷", f"Result-{rid}", f"评分: {total}分", get_client_ip(request))
    return result
