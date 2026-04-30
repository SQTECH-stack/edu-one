import { useState } from 'react';
import { motion } from 'framer-motion';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, BookOpen, ClipboardCheck, Route, Monitor, UserCircle,
  FileText, BarChart3, MessageSquareMore, Settings, Users, Server, HardDrive,
  Activity, FolderTree, ChevronLeft, ChevronRight, LogOut
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

const navConfig: Record<UserRole, NavItem[]> = {
  student: [
    { label: '学习概览', path: '/student/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: '课程安排', path: '/student/schedule', icon: <Calendar size={20} /> },
    { label: '课程学习', path: '/student/courses', icon: <BookOpen size={20} /> },
    { label: '考试中心', path: '/student/exams', icon: <ClipboardCheck size={20} /> },
    { label: '职业路径', path: '/student/career-path', icon: <Route size={20} /> },
    { label: '实战演练', path: '/student/practical-lab', icon: <Monitor size={20} /> },
    { label: '个人中心', path: '/student/profile', icon: <UserCircle size={20} /> },
  ],
  teacher: [
    { label: '教学概览', path: '/teacher/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: '教学计划', path: '/teacher/teaching-plans', icon: <FileText size={20} /> },
    { label: '课程安排', path: '/teacher/schedule', icon: <Calendar size={20} /> },
    { label: '学情分析', path: '/teacher/student-analytics', icon: <BarChart3 size={20} /> },
    { label: '考试管理', path: '/teacher/exam-management', icon: <ClipboardCheck size={20} /> },
    { label: '教学统计', path: '/teacher/teaching-statistics', icon: <Activity size={20} /> },
    { label: '答疑中心', path: '/teacher/qna', icon: <MessageSquareMore size={20} /> },
  ],
  admin: [
    { label: '系统概览', path: '/admin/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: '用户管理', path: '/admin/users', icon: <Users size={20} /> },
    { label: '课程管理', path: '/admin/courses', icon: <BookOpen size={20} /> },
    { label: '虚拟机管理', path: '/admin/vm-management', icon: <Server size={20} /> },
    { label: '集群节点', path: '/admin/cluster-nodes', icon: <HardDrive size={20} /> },
    { label: '操作日志', path: '/admin/audit-logs', icon: <Activity size={20} /> },
    { label: '系统设置', path: '/admin/system-settings', icon: <Settings size={20} /> },
    { label: '分类管理', path: '/admin/categories', icon: <FolderTree size={20} /> },
  ],
};

const roleLabels: Record<UserRole, string> = {
  student: '学员',
  teacher: '教员',
  admin: '管理员',
};

export default function Navbar() {
  const { role, user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  if (!role || !navConfig[role]) return null;

  const items = navConfig[role];
  const currentPath = location.pathname;

  return (
    <aside
      className="fixed top-0 left-0 h-full bg-[var(--bg-surface)] border-r border-[var(--border-default)] z-40 flex flex-col transition-all duration-300"
      style={{ width: collapsed ? 72 : 256 }}
    >
      <div className="h-16 flex items-center px-4 border-b border-[var(--border-default)]">
        <img src="/logo-icon.svg" alt="logo" className="w-8 h-8 flex-shrink-0" />
        {!collapsed && (
          <span className="ml-3 text-[var(--text-primary)] font-semibold text-sm truncate">
            网络靶场平台
          </span>
        )}
      </div>

      <div className="px-3 py-4 flex-1 overflow-y-auto">
        {!collapsed && (
          <div className="mb-3 px-3">
            <span className="text-[var(--text-muted)] text-xs font-medium uppercase tracking-wider">
              {roleLabels[role]}端
            </span>
          </div>
        )}

        <nav className="space-y-1">
          {items.map((item) => {
            const isActive = currentPath === item.path || currentPath.startsWith(item.path + '/');
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive: a }) =>
                  `group flex items-center px-3 py-2.5 rounded-lg text-sm transition-colors duration-200 relative ${
                    a
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[#22D3EE] rounded-full"
                    transition={{ duration: 0.2 }}
                  />
                )}
                <span className="flex-shrink-0">{item.icon}</span>
                {!collapsed && <span className="ml-3">{item.label}</span>}
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xs rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap border border-[var(--border-default)] z-50">
                    {item.label}
                  </div>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-[var(--border-default)]">
        <div className="flex items-center px-3 py-2">
          <img src={user?.avatar || '/avatar-default.svg'} alt="avatar" className="w-8 h-8 rounded-full flex-shrink-0" />
          {!collapsed && (
            <div className="ml-3 min-w-0">
              <p className="text-[var(--text-primary)] text-sm font-medium truncate">{user?.name || '用户'}</p>
              <p className="text-[var(--text-muted)] text-xs truncate">{roleLabels[role as UserRole]}</p>
            </div>
          )}
        </div>
        <button
          onClick={() => { logout(); }}
          className={`mt-2 flex items-center text-[var(--text-secondary)] hover:text-[var(--accent-danger)] text-sm transition-colors ${collapsed ? 'justify-center w-full py-2' : 'px-3 py-2'}`}
        >
          <LogOut size={18} />
          {!collapsed && <span className="ml-2">退出登录</span>}
        </button>
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </aside>
  );
}
