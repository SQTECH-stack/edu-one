import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey,
    Enum, JSON, Table, UniqueConstraint
)
from sqlalchemy.orm import relationship
from app.database import Base

def generate_uuid():
    return str(uuid.uuid4())[:8]

# 关联表
teaching_plan_courses = Table(
    'teaching_plan_courses', Base.metadata,
    Column('plan_id', String(32), ForeignKey('teaching_plans.id'), primary_key=True),
    Column('course_id', String(32), ForeignKey('courses.id'), primary_key=True)
)

teaching_plan_students = Table(
    'teaching_plan_students', Base.metadata,
    Column('plan_id', String(32), ForeignKey('teaching_plans.id'), primary_key=True),
    Column('student_id', String(32), ForeignKey('users.id'), primary_key=True)
)

exam_paper_questions = Table(
    'exam_paper_questions', Base.metadata,
    Column('paper_id', String(32), ForeignKey('exam_papers.id'), primary_key=True),
    Column('question_id', String(32), ForeignKey('exam_questions.id'), primary_key=True)
)

career_path_stage_courses = Table(
    'career_path_stage_courses', Base.metadata,
    Column('stage_id', String(32), ForeignKey('career_path_stages.id'), primary_key=True),
    Column('course_id', String(32), ForeignKey('courses.id'), primary_key=True)
)

class User(Base):
    __tablename__ = 'users'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    username = Column(String(64), unique=True, nullable=False, index=True)
    password_hash = Column(String(256), nullable=False)
    name = Column(String(64), nullable=False)
    role = Column(Enum('student', 'teacher', 'admin', name='user_role'), nullable=False)
    email = Column(String(128), nullable=True)
    avatar = Column(String(256), default='/avatar-default.svg')
    status = Column(Enum('active', 'inactive', name='user_status'), default='active')
    created_at = Column(DateTime, default=datetime.utcnow)

class Category(Base):
    __tablename__ = 'categories'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    name = Column(String(64), nullable=False)
    type = Column(String(32), default='course')
    description = Column(Text, nullable=True)
    sort = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

class Course(Base):
    __tablename__ = 'courses'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    title = Column(String(128), nullable=False)
    type = Column(Enum('theory', 'video', 'practical', name='course_type'), nullable=False)
    category_id = Column(String(32), ForeignKey('categories.id'), nullable=True)
    description = Column(Text, nullable=True)
    duration = Column(Integer, default=0)  # minutes
    status = Column(Enum('published', 'draft', 'archived', name='course_status'), default='draft')
    created_at = Column(DateTime, default=datetime.utcnow)
    category = relationship("Category")
    resources = relationship("CourseResource", back_populates="course", cascade="all, delete-orphan")

class CourseResource(Base):
    __tablename__ = 'course_resources'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    course_id = Column(String(32), ForeignKey('courses.id'), nullable=False)
    title = Column(String(128), nullable=False)
    file_path = Column(String(512), nullable=True)
    file_type = Column(String(32), nullable=True)  # video, pdf, doc, etc.
    sort = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    course = relationship("Course", back_populates="resources")

class TeachingPlan(Base):
    __tablename__ = 'teaching_plans'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    title = Column(String(128), nullable=False)
    teacher_id = Column(String(32), ForeignKey('users.id'), nullable=False)
    start_date = Column(String(32), nullable=True)
    end_date = Column(String(32), nullable=True)
    status = Column(Enum('active', 'draft', 'completed', name='plan_status'), default='draft')
    student_count = Column(Integer, default=0)
    goal = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    teacher = relationship("User")
    courses = relationship("Course", secondary=teaching_plan_courses)
    students = relationship("User", secondary=teaching_plan_students)

class ExamQuestion(Base):
    __tablename__ = 'exam_questions'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    type = Column(Enum('single', 'multiple', 'judgment', 'fill', 'practical', name='question_type'), nullable=False)
    content = Column(Text, nullable=False)
    options = Column(JSON, nullable=True)
    answer = Column(Text, nullable=True)
    category = Column(String(64), nullable=True)
    difficulty = Column(Enum('easy', 'medium', 'hard', name='difficulty'), default='medium')
    score = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

class ExamPaper(Base):
    __tablename__ = 'exam_papers'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    title = Column(String(128), nullable=False)
    duration = Column(Integer, default=60)  # minutes
    total_score = Column(Integer, default=100)
    pass_score = Column(Integer, default=60)
    type = Column(Enum('random', 'manual', name='paper_type'), default='manual')
    status = Column(Enum('published', 'draft', name='paper_status'), default='draft')
    created_at = Column(DateTime, default=datetime.utcnow)
    questions = relationship("ExamQuestion", secondary=exam_paper_questions)

class ExamResult(Base):
    __tablename__ = 'exam_results'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    paper_id = Column(String(32), ForeignKey('exam_papers.id'), nullable=False)
    student_id = Column(String(32), ForeignKey('users.id'), nullable=False)
    score = Column(Integer, nullable=True)
    status = Column(Enum('in_progress', 'submitted', 'graded', name='result_status'), default='in_progress')
    started_at = Column(DateTime, default=datetime.utcnow)
    submitted_at = Column(DateTime, nullable=True)
    paper = relationship("ExamPaper")
    student = relationship("User")
    answers = relationship("StudentAnswer", back_populates="result", cascade="all, delete-orphan")

class StudentAnswer(Base):
    __tablename__ = 'student_answers'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    result_id = Column(String(32), ForeignKey('exam_results.id'), nullable=False)
    question_id = Column(String(32), ForeignKey('exam_questions.id'), nullable=False)
    answer = Column(Text, nullable=True)
    score = Column(Integer, nullable=True)
    result = relationship("ExamResult", back_populates="answers")
    question = relationship("ExamQuestion")

class VMTemplate(Base):
    __tablename__ = 'vm_templates'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    name = Column(String(128), nullable=False)
    os = Column(String(64), nullable=False)
    cpu = Column(Integer, default=1)
    memory = Column(Integer, default=1024)  # MB
    disk = Column(Integer, default=20)  # GB
    description = Column(Text, nullable=True)
    status = Column(Enum('available', 'unavailable', name='vm_template_status'), default='available')

class VMInstance(Base):
    __tablename__ = 'vm_instances'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    template_id = Column(String(32), ForeignKey('vm_templates.id'), nullable=False)
    name = Column(String(128), nullable=False)
    ip = Column(String(64), nullable=True)
    status = Column(Enum('running', 'stopped', 'paused', 'error', name='vm_status'), default='stopped')
    user_id = Column(String(32), ForeignKey('users.id'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    template = relationship("VMTemplate")
    user = relationship("User")

class ClusterNode(Base):
    __tablename__ = 'cluster_nodes'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    name = Column(String(128), nullable=False)
    ip = Column(String(64), nullable=False)
    cpu = Column(Integer, default=0)
    memory = Column(Integer, default=0)  # GB
    disk = Column(Integer, default=0)  # GB
    status = Column(Enum('online', 'offline', 'warning', name='node_status'), default='online')
    vms_running = Column(Integer, default=0)
    vms_total = Column(Integer, default=0)
    last_heartbeat = Column(DateTime, default=datetime.utcnow)

class CareerPath(Base):
    __tablename__ = 'career_paths'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    title = Column(String(128), nullable=False)
    description = Column(Text, nullable=True)
    total_courses = Column(Integer, default=0)
    completed_courses = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    stages = relationship("CareerPathStage", back_populates="career_path", cascade="all, delete-orphan", order_by="CareerPathStage.sort")

class CareerPathStage(Base):
    __tablename__ = 'career_path_stages'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    path_id = Column(String(32), ForeignKey('career_paths.id'), nullable=False)
    name = Column(String(128), nullable=False)
    required_score = Column(Integer, default=60)
    sort = Column(Integer, default=0)
    career_path = relationship("CareerPath", back_populates="stages")
    courses = relationship("Course", secondary=career_path_stage_courses)

class StudyProgress(Base):
    __tablename__ = 'study_progress'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    user_id = Column(String(32), ForeignKey('users.id'), nullable=False)
    course_id = Column(String(32), ForeignKey('courses.id'), nullable=False)
    progress = Column(Integer, default=0)
    last_study_at = Column(DateTime, nullable=True)
    completed = Column(Boolean, default=False)
    __table_args__ = (UniqueConstraint('user_id', 'course_id', name='uix_user_course_progress'),)

class OperationLog(Base):
    __tablename__ = 'operation_logs'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    user_id = Column(String(32), ForeignKey('users.id'), nullable=True)
    username = Column(String(64), nullable=True)
    action = Column(String(128), nullable=False)
    target = Column(String(256), nullable=True)
    detail = Column(Text, nullable=True)
    ip = Column(String(64), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    level = Column(Enum('info', 'warning', 'error', name='log_level'), default='info')

class Schedule(Base):
    __tablename__ = 'schedules'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    title = Column(String(128), nullable=False)
    teacher_id = Column(String(32), ForeignKey('users.id'), nullable=True)
    course_id = Column(String(32), ForeignKey('courses.id'), nullable=True)
    plan_id = Column(String(32), ForeignKey('teaching_plans.id'), nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    location = Column(String(256), nullable=True)
    type = Column(String(32), default='course')  # course, exam, lab
    created_at = Column(DateTime, default=datetime.utcnow)
    teacher = relationship("User")
    course = relationship("Course")
    plan = relationship("TeachingPlan")

class QnAMessage(Base):
    __tablename__ = 'qna_messages'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    student_id = Column(String(32), ForeignKey('users.id'), nullable=False)
    teacher_id = Column(String(32), ForeignKey('users.id'), nullable=True)
    content = Column(Text, nullable=False)
    reply = Column(Text, nullable=True)
    status = Column(Enum('pending', 'replied', name='qna_status'), default='pending')
    created_at = Column(DateTime, default=datetime.utcnow)
    replied_at = Column(DateTime, nullable=True)
    student = relationship("User", foreign_keys=[student_id])
    teacher = relationship("User", foreign_keys=[teacher_id])

class SystemSetting(Base):
    __tablename__ = 'system_settings'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    key = Column(String(128), unique=True, nullable=False)
    value = Column(Text, nullable=True)
    description = Column(Text, nullable=True)

class Notification(Base):
    __tablename__ = 'notifications'
    id = Column(String(32), primary_key=True, default=generate_uuid)
    user_id = Column(String(32), ForeignKey('users.id'), nullable=False)
    title = Column(String(256), nullable=False)
    content = Column(Text, nullable=True)
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
