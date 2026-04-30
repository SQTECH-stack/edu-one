import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Command, ChevronRight, X } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { ThemeToggle } from './ThemeToggle';
import { NotificationBell } from './NotificationBell';
import { api } from '@/lib/api';

const breadcrumbMap: Record<string, string> = {
  '/student/dashboard': '学习概览',
  '/student/schedule': '课程安排',
  '/student/courses': '课程学习',
  '/student/exams': '考试中心',
  '/student/career-path': '职业路径',
  '/student/practical-lab': '实战演练',
  '/student/profile': '个人中心',
  '/teacher/dashboard': '教学概览',
  '/teacher/teaching-plans': '教学计划',
  '/teacher/schedule': '课程安排',
  '/teacher/student-analytics': '学情分析',
  '/teacher/exam-management': '考试管理',
  '/teacher/teaching-statistics': '教学统计',
  '/teacher/qna': '答疑中心',
  '/admin/dashboard': '系统概览',
  '/admin/users': '用户管理',
  '/admin/courses': '课程管理',
  '/admin/vm-management': '虚拟机管理',
  '/admin/cluster-nodes': '集群节点',
  '/admin/audit-logs': '操作日志',
  '/admin/system-settings': '系统设置',
  '/admin/categories': '分类管理',
};

const roleHomeMap: Record<string, string> = {
  '/student': '学员端',
  '/teacher': '教员端',
  '/admin': '管理端',
};

export default function Header() {
  const location = useLocation();
  const { user } = useAuth();
  const path = location.pathname;
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const rolePrefix = path.split('/').slice(0, 2).join('/');
  const roleLabel = roleHomeMap[rolePrefix] || '平台';
  const pageLabel = breadcrumbMap[path] || '页面';

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) { setSearchResults([]); return; }
    try {
      const [courses, users] = await Promise.all([
        api.get(`/courses?keyword=${encodeURIComponent(q)}`),
        api.get(`/users?keyword=${encodeURIComponent(q)}`),
      ]);
      const items = [
        ...courses.slice(0, 3).map((c: any) => ({ type: '课程', title: c.title, id: c.id, route: null })),
        ...users.slice(0, 3).map((u: any) => ({ type: u.role === 'student' ? '学员' : u.role === 'teacher' ? '教员' : '管理员', title: u.name, id: u.id, route: null })),
      ];
      setSearchResults(items);
    } catch { setSearchResults([]); }
  };

  return (
    <>
      <header className="sticky top-0 z-50 h-16 bg-[var(--bg-surface)] border-b border-[var(--border-default)] flex items-center justify-between px-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--text-muted)]">{roleLabel}</span>
          <ChevronRight size={14} className="text-[var(--text-muted)]" />
          <span className="text-[var(--text-primary)] font-medium">{pageLabel}</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="搜索..."
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-64 h-9 pl-9 pr-10 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)] transition-colors"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 text-[var(--text-muted)] text-xs">
              <Command size={12} />K
            </span>
            {searchOpen && (
              <div className="absolute top-full mt-2 left-0 w-80 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg shadow-lg z-50 p-2">
                <div className="flex items-center justify-between px-2 py-1">
                  <span className="text-xs text-[var(--text-muted)]">搜索结果</span>
                  <button onClick={() => { setSearchOpen(false); setSearchQuery(''); setSearchResults([]); }} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"><X size={12} /></button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] px-2 py-3 text-center">{searchQuery ? '无结果' : '输入关键词搜索课程或用户'}</p>
                ) : (
                  <div className="space-y-1">
                    {searchResults.map((r, i) => (
                      <div key={i} className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-[var(--bg-elevated)] cursor-pointer">
                        <span className="text-sm text-[var(--text-primary)]">{r.title}</span>
                        <span className="text-xs text-[var(--text-muted)]">{r.type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggle />

          <NotificationBell />

          <div className="flex items-center gap-3 pl-3 border-l border-[var(--border-default)]">
            <img src={user?.avatar || '/avatar-default.svg'} alt="avatar" className="w-8 h-8 rounded-full" />
            <div className="hidden md:block">
              <p className="text-[var(--text-primary)] text-sm font-medium">{user?.name || '用户'}</p>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
