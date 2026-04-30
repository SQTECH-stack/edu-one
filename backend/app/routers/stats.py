from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app import models, schemas
from app.dependencies import get_current_active_user

router = APIRouter(prefix="/stats", tags=["统计"])

@router.get("/dashboard", response_model=schemas.DashboardStats)
def dashboard_stats(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    total_students = db.query(models.User).filter(models.User.role == 'student').count()
    total_teachers = db.query(models.User).filter(models.User.role == 'teacher').count()
    total_courses = db.query(models.Course).count()
    total_exams = db.query(models.ExamPaper).count()
    total_vms = db.query(models.VMInstance).count()
    online_nodes = db.query(models.ClusterNode).filter(models.ClusterNode.status == 'online').count()
    return schemas.DashboardStats(
        total_students=total_students,
        total_teachers=total_teachers,
        total_courses=total_courses,
        total_exams=total_exams,
        total_vms=total_vms,
        online_nodes=online_nodes
    )

@router.get("/student", response_model=schemas.StudentStats)
def student_stats(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    total_courses = db.query(models.StudyProgress).filter(models.StudyProgress.user_id == current_user.id).count()
    completed = db.query(models.StudyProgress).filter(
        models.StudyProgress.user_id == current_user.id,
        models.StudyProgress.completed == True
    ).count()
    in_progress = total_courses - completed
    exams = db.query(models.ExamResult).filter(models.ExamResult.student_id == current_user.id).count()
    avg_score = db.query(func.avg(models.ExamResult.score)).filter(
        models.ExamResult.student_id == current_user.id,
        models.ExamResult.score.isnot(None)
    ).scalar() or 0
    study_min = db.query(func.sum(models.Course.duration)).join(
        models.StudyProgress, models.Course.id == models.StudyProgress.course_id
    ).filter(
        models.StudyProgress.user_id == current_user.id,
        models.StudyProgress.completed == True
    ).scalar() or 0
    return schemas.StudentStats(
        total_courses=total_courses,
        completed_courses=completed,
        in_progress_courses=in_progress,
        total_exams=exams,
        avg_score=round(float(avg_score), 1),
        total_study_minutes=int(study_min)
    )

@router.get("/teacher", response_model=schemas.TeacherStats)
def teacher_stats(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_user)):
    plans = db.query(models.TeachingPlan).filter(models.TeachingPlan.teacher_id == current_user.id).count()
    students = db.query(models.User).filter(
        models.User.role == 'student',
        models.User.status == 'active'
    ).count()
    exams = db.query(models.ExamPaper).count()
    # pass rate
    results = db.query(models.ExamResult).filter(models.ExamResult.score.isnot(None)).all()
    if results:
        pass_count = sum(1 for r in results if r.score and r.paper and r.score >= r.paper.pass_score)
        pass_rate = pass_count / len(results) * 100
    else:
        pass_rate = 0
    return schemas.TeacherStats(
        total_plans=plans,
        total_students=students,
        total_exams=exams,
        avg_pass_rate=round(pass_rate, 1)
    )
