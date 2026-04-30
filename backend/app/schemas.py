from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict
from datetime import datetime

# ============== 基础响应 ==============
class ResponseBase(BaseModel):
    code: int = 200
    message: str = "success"
    data: Optional[Any] = None

# ============== 认证 ==============
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None

class LoginRequest(BaseModel):
    username: str
    password: str
    role: str

# ============== 用户 ==============
class UserBase(BaseModel):
    username: str
    name: str
    role: str
    email: Optional[str] = None
    avatar: Optional[str] = '/avatar-default.svg'
    status: str = 'active'

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    avatar: Optional[str] = None
    status: Optional[str] = None
    password: Optional[str] = None

class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None

class UserOutMe(UserOut):
    pass

# ============== 分类 ==============
class CategoryBase(BaseModel):
    name: str
    type: str = 'course'
    description: Optional[str] = None
    sort: int = 0

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(CategoryBase):
    name: Optional[str] = None

class CategoryOut(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None

# ============== 课程资源 ==============
class CourseResourceBase(BaseModel):
    title: str
    file_type: Optional[str] = None
    sort: int = 0

class CourseResourceCreate(CourseResourceBase):
    pass

class CourseResourceOut(CourseResourceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    file_path: Optional[str] = None
    created_at: Optional[datetime] = None

# ============== 课程 ==============
class CourseBase(BaseModel):
    title: str
    type: str
    category_id: Optional[str] = None
    description: Optional[str] = None
    duration: int = 0
    status: str = 'draft'

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    title: Optional[str] = None
    type: Optional[str] = None
    category_id: Optional[str] = None
    description: Optional[str] = None
    duration: Optional[int] = None
    status: Optional[str] = None

class CourseOut(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None
    category: Optional[CategoryOut] = None
    resources: List[CourseResourceOut] = []
    progress: Optional[int] = 0

# ============== 教学计划 ==============
class TeachingPlanBase(BaseModel):
    title: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: str = 'draft'
    student_count: int = 0
    goal: Optional[str] = None

class TeachingPlanCreate(TeachingPlanBase):
    course_ids: List[str] = []
    student_ids: List[str] = []

class TeachingPlanUpdate(BaseModel):
    title: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: Optional[str] = None
    student_count: Optional[int] = None
    goal: Optional[str] = None
    course_ids: Optional[List[str]] = None
    student_ids: Optional[List[str]] = None

class TeachingPlanOut(TeachingPlanBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_id: str
    created_at: Optional[datetime] = None
    teacher: Optional[UserOut] = None
    courses: List[CourseOut] = []
    students: List[UserOut] = []

# ============== 考试题目 ==============
class ExamQuestionBase(BaseModel):
    type: str
    content: str
    options: Optional[List[str]] = None
    answer: Optional[str] = None
    category: Optional[str] = None
    difficulty: str = 'medium'
    score: int = 0

class ExamQuestionCreate(ExamQuestionBase):
    pass

class ExamQuestionUpdate(BaseModel):
    type: Optional[str] = None
    content: Optional[str] = None
    options: Optional[List[str]] = None
    answer: Optional[str] = None
    category: Optional[str] = None
    difficulty: Optional[str] = None
    score: Optional[int] = None

class ExamQuestionOut(ExamQuestionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None

# ============== 试卷 ==============
class ExamPaperBase(BaseModel):
    title: str
    duration: int = 60
    total_score: int = 100
    pass_score: int = 60
    type: str = 'manual'
    status: str = 'draft'

class ExamPaperCreate(ExamPaperBase):
    question_ids: List[str] = []

class ExamPaperUpdate(BaseModel):
    title: Optional[str] = None
    duration: Optional[int] = None
    total_score: Optional[int] = None
    pass_score: Optional[int] = None
    type: Optional[str] = None
    status: Optional[str] = None
    question_ids: Optional[List[str]] = None

class ExamPaperOut(ExamPaperBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None
    questions: List[ExamQuestionOut] = []

# ============== 考试结果 ==============
class StudentAnswerIn(BaseModel):
    question_id: str
    answer: str

class ExamSubmit(BaseModel):
    answers: List[StudentAnswerIn]

class ExamGrade(BaseModel):
    answers: List[StudentAnswerIn]
    score: int

class StudentAnswerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    question_id: str
    answer: Optional[str] = None
    score: Optional[int] = None
    question: Optional[ExamQuestionOut] = None

class ExamResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    paper_id: str
    student_id: str
    score: Optional[int] = None
    status: str
    started_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    paper: Optional[ExamPaperOut] = None
    student: Optional[UserOut] = None
    answers: List[StudentAnswerOut] = []

# ============== VM模板 ==============
class VMTemplateBase(BaseModel):
    name: str
    os: str
    cpu: int = 1
    memory: int = 1024
    disk: int = 20
    description: Optional[str] = None
    status: str = 'available'

class VMTemplateCreate(VMTemplateBase):
    pass

class VMTemplateUpdate(BaseModel):
    name: Optional[str] = None
    os: Optional[str] = None
    cpu: Optional[int] = None
    memory: Optional[int] = None
    disk: Optional[int] = None
    description: Optional[str] = None
    status: Optional[str] = None

class VMTemplateOut(VMTemplateBase):
    model_config = ConfigDict(from_attributes=True)
    id: str

# ============== VM实例 ==============
class VMInstanceBase(BaseModel):
    template_id: str
    name: str
    ip: Optional[str] = None
    status: str = 'stopped'
    user_id: Optional[str] = None

class VMInstanceCreate(VMInstanceBase):
    pass

class VMInstanceUpdate(BaseModel):
    name: Optional[str] = None
    ip: Optional[str] = None
    status: Optional[str] = None
    user_id: Optional[str] = None

class VMInstanceOut(VMInstanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None
    template: Optional[VMTemplateOut] = None
    user: Optional[UserOut] = None

# ============== 集群节点 ==============
class ClusterNodeBase(BaseModel):
    name: str
    ip: str
    cpu: int = 0
    memory: int = 0
    disk: int = 0
    status: str = 'online'
    vms_running: int = 0
    vms_total: int = 0

class ClusterNodeCreate(ClusterNodeBase):
    pass

class ClusterNodeUpdate(BaseModel):
    name: Optional[str] = None
    ip: Optional[str] = None
    cpu: Optional[int] = None
    memory: Optional[int] = None
    disk: Optional[int] = None
    status: Optional[str] = None
    vms_running: Optional[int] = None
    vms_total: Optional[int] = None

class ClusterNodeOut(ClusterNodeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_heartbeat: Optional[datetime] = None

# ============== 职业路径 ==============
class CareerPathStageBase(BaseModel):
    name: str
    required_score: int = 60
    sort: int = 0
    course_ids: List[str] = []

class CareerPathStageCreate(CareerPathStageBase):
    pass

class CareerPathStageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    required_score: int = 60
    sort: int = 0
    courses: List[CourseOut] = []

class CareerPathBase(BaseModel):
    title: str
    description: Optional[str] = None
    total_courses: int = 0
    completed_courses: int = 0

class CareerPathCreate(CareerPathBase):
    stages: List[CareerPathStageCreate] = []

class CareerPathUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    total_courses: Optional[int] = None
    completed_courses: Optional[int] = None
    stages: Optional[List[CareerPathStageCreate]] = None

class CareerPathOut(CareerPathBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None
    stages: List[CareerPathStageOut] = []

# ============== 学习进度 ==============
class StudyProgressBase(BaseModel):
    user_id: str
    course_id: str
    progress: int = 0
    completed: bool = False

class StudyProgressCreate(StudyProgressBase):
    pass

class StudyProgressUpdate(BaseModel):
    progress: Optional[int] = None
    completed: Optional[bool] = None

class StudyProgressOut(StudyProgressBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_study_at: Optional[datetime] = None
    course: Optional[CourseOut] = None

# ============== 操作日志 ==============
class OperationLogBase(BaseModel):
    action: str
    target: Optional[str] = None
    detail: Optional[str] = None
    ip: Optional[str] = None
    level: str = 'info'

class OperationLogCreate(OperationLogBase):
    user_id: Optional[str] = None
    username: Optional[str] = None

class OperationLogOut(OperationLogBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    username: Optional[str] = None
    timestamp: Optional[datetime] = None

# ============== 课表 ==============
class ScheduleBase(BaseModel):
    title: str
    teacher_id: Optional[str] = None
    course_id: Optional[str] = None
    plan_id: Optional[str] = None
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    type: str = 'course'

class ScheduleCreate(ScheduleBase):
    pass

class ScheduleUpdate(BaseModel):
    title: Optional[str] = None
    teacher_id: Optional[str] = None
    course_id: Optional[str] = None
    plan_id: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = None
    type: Optional[str] = None

class ScheduleOut(ScheduleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: Optional[datetime] = None
    teacher: Optional[UserOut] = None
    course: Optional[CourseOut] = None
    plan: Optional[TeachingPlanOut] = None

# ============== 答疑 ==============
class QnABase(BaseModel):
    content: str

class QnACreate(QnABase):
    teacher_id: Optional[str] = None

class QnAReply(BaseModel):
    reply: str

class QnAOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    teacher_id: Optional[str] = None
    content: str
    reply: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    replied_at: Optional[datetime] = None
    student: Optional[UserOut] = None
    teacher: Optional[UserOut] = None

# ============== 系统设置 ==============
class SystemSettingBase(BaseModel):
    key: str
    value: Optional[str] = None
    description: Optional[str] = None

class SystemSettingCreate(SystemSettingBase):
    pass

class SystemSettingUpdate(BaseModel):
    value: Optional[str] = None
    description: Optional[str] = None

class SystemSettingOut(SystemSettingBase):
    model_config = ConfigDict(from_attributes=True)
    id: str

# ============== 通知 ==============
class NotificationBase(BaseModel):
    title: str
    content: Optional[str] = None

class NotificationCreate(NotificationBase):
    pass

class NotificationOut(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    read: bool
    created_at: Optional[datetime] = None

# ============== 统计 ==============
class DashboardStats(BaseModel):
    total_students: int
    total_teachers: int
    total_courses: int
    total_exams: int
    total_vms: int
    online_nodes: int

class StudentStats(BaseModel):
    total_courses: int
    completed_courses: int
    in_progress_courses: int
    total_exams: int
    avg_score: float
    total_study_minutes: int

class TeacherStats(BaseModel):
    total_plans: int
    total_students: int
    total_exams: int
    avg_pass_rate: float
