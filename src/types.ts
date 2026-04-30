export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  email: string;
  avatar: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  type: 'theory' | 'video' | 'practical';
  category: string;
  description: string;
  duration: number;
  progress: number;
  status: 'published' | 'draft' | 'archived';
  createdAt: string;
}

export interface TeachingPlan {
  id: string;
  title: string;
  teacherId: string;
  courseIds: string[];
  startDate: string;
  endDate: string;
  status: 'active' | 'draft' | 'completed';
  studentCount: number;
  goal: string;
}

export interface ExamQuestion {
  id: string;
  type: 'single' | 'multiple' | 'judgment' | 'fill' | 'practical';
  content: string;
  options: string[];
  answer: string | string[];
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  score: number;
}

export interface ExamPaper {
  id: string;
  title: string;
  questions: string[];
  duration: number;
  totalScore: number;
  passScore: number;
  type: 'random' | 'manual';
  status: 'published' | 'draft';
  createdAt: string;
}

export interface VMTemplate {
  id: string;
  name: string;
  os: string;
  cpu: number;
  memory: number;
  disk: number;
  description: string;
  status: 'available' | 'unavailable';
}

export interface VMInstance {
  id: string;
  templateId: string;
  name: string;
  ip: string;
  status: 'running' | 'stopped' | 'paused' | 'error';
  userId: string;
  createdAt: string;
}

export interface CareerPathStage {
  name: string;
  courses: string[];
  requiredScore: number;
}

export interface CareerPath {
  id: string;
  title: string;
  description: string;
  stages: CareerPathStage[];
  totalCourses: number;
  completedCourses: number;
}

export interface StudyProgress {
  userId: string;
  courseId: string;
  progress: number;
  lastStudyAt: string;
  completed: boolean;
}

export interface ClusterNode {
  id: string;
  name: string;
  ip: string;
  cpu: number;
  memory: number;
  disk: number;
  status: 'online' | 'offline' | 'warning';
  vmsRunning: number;
  vmsTotal: number;
  lastHeartbeat: string;
}

export interface OperationLog {
  id: string;
  userId: string;
  username: string;
  action: string;
  target: string;
  detail: string;
  ip: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error';
}

export interface Category {
  id: string;
  name: string;
  type: string;
  description: string;
  sort: number;
}
