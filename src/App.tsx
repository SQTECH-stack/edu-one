import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from '@/components/Layout'
import LoginPage from '@/pages/Login'

import StudentDashboard from '@/pages/student/Dashboard'
import StudentSchedule from '@/pages/student/Schedule'
import CourseLearning from '@/pages/student/CourseLearning'
import ExamTaking from '@/pages/student/ExamTaking'
import CareerPath from '@/pages/student/CareerPath'
import PracticalLab from '@/pages/student/PracticalLab'
import StudentProfile from '@/pages/student/Profile'

import TeacherDashboard from '@/pages/teacher/Dashboard'
import TeachingPlan from '@/pages/teacher/TeachingPlan'
import ScheduleManagement from '@/pages/teacher/ScheduleManagement'
import StudentAnalytics from '@/pages/teacher/StudentAnalytics'
import ExamManagement from '@/pages/teacher/ExamManagement'
import TeachingStatistics from '@/pages/teacher/TeachingStatistics'
import QnA from '@/pages/teacher/QnA'

import AdminDashboard from '@/pages/admin/Dashboard'
import UserManagement from '@/pages/admin/UserManagement'
import CourseTrainingAdmin from '@/pages/admin/CourseTrainingAdmin'
import VMManagement from '@/pages/admin/VMManagement'
import ClusterNodes from '@/pages/admin/ClusterNodes'
import AuditLogs from '@/pages/admin/AuditLogs'
import SystemSettings from '@/pages/admin/SystemSettings'
import Categories from '@/pages/admin/Categories'

function ProtectedRoute({ children, allowedRole }: { children: React.ReactNode; allowedRole: string | string[] }) {
  const stored = localStorage.getItem('auth')
  if (!stored) return <Navigate to="/login" replace />
  try {
    const parsed = JSON.parse(stored)
    const roles = Array.isArray(allowedRole) ? allowedRole : [allowedRole]
    if (!roles.includes(parsed.role)) return <Navigate to="/login" replace />
  } catch {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/student/dashboard" element={<ProtectedRoute allowedRole="student"><StudentDashboard /></ProtectedRoute>} />
        <Route path="/student/schedule" element={<ProtectedRoute allowedRole="student"><StudentSchedule /></ProtectedRoute>} />
        <Route path="/student/courses" element={<ProtectedRoute allowedRole="student"><CourseLearning /></ProtectedRoute>} />
        <Route path="/student/exams" element={<ProtectedRoute allowedRole="student"><ExamTaking /></ProtectedRoute>} />
        <Route path="/student/career-path" element={<ProtectedRoute allowedRole="student"><CareerPath /></ProtectedRoute>} />
        <Route path="/student/practical-lab" element={<ProtectedRoute allowedRole="student"><PracticalLab /></ProtectedRoute>} />
        <Route path="/student/profile" element={<ProtectedRoute allowedRole="student"><StudentProfile /></ProtectedRoute>} />

        <Route path="/teacher/dashboard" element={<ProtectedRoute allowedRole="teacher"><TeacherDashboard /></ProtectedRoute>} />
        <Route path="/teacher/teaching-plans" element={<ProtectedRoute allowedRole="teacher"><TeachingPlan /></ProtectedRoute>} />
        <Route path="/teacher/schedule" element={<ProtectedRoute allowedRole="teacher"><ScheduleManagement /></ProtectedRoute>} />
        <Route path="/teacher/student-analytics" element={<ProtectedRoute allowedRole="teacher"><StudentAnalytics /></ProtectedRoute>} />
        <Route path="/teacher/exam-management" element={<ProtectedRoute allowedRole="teacher"><ExamManagement /></ProtectedRoute>} />
        <Route path="/teacher/teaching-statistics" element={<ProtectedRoute allowedRole="teacher"><TeachingStatistics /></ProtectedRoute>} />
        <Route path="/teacher/qna" element={<ProtectedRoute allowedRole="teacher"><QnA /></ProtectedRoute>} />

        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRole="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><UserManagement /></ProtectedRoute>} />
        <Route path="/admin/courses" element={<ProtectedRoute allowedRole="admin"><CourseTrainingAdmin /></ProtectedRoute>} />
        <Route path="/admin/vm-management" element={<ProtectedRoute allowedRole="admin"><VMManagement /></ProtectedRoute>} />
        <Route path="/admin/cluster-nodes" element={<ProtectedRoute allowedRole="admin"><ClusterNodes /></ProtectedRoute>} />
        <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRole="admin"><AuditLogs /></ProtectedRoute>} />
        <Route path="/admin/system-settings" element={<ProtectedRoute allowedRole="admin"><SystemSettings /></ProtectedRoute>} />
        <Route path="/admin/categories" element={<ProtectedRoute allowedRole="admin"><Categories /></ProtectedRoute>} />
      </Routes>
    </Layout>
  )
}
