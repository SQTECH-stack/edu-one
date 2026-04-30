import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, BookOpen, ClipboardCheck, Server, HardDrive, Activity, Eye, TrendingUp, PieChart as PieIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useThemeColors } from '@/hooks/useThemeColor';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const statCards = [
  { key: 'total_students', label: '学员总数', icon: Users, colorVar: '--accent-primary' },
  { key: 'total_teachers', label: '教员总数', icon: Users, colorVar: '--accent-secondary' },
  { key: 'total_courses', label: '课程总数', icon: BookOpen, colorVar: '--accent-tertiary' },
  { key: 'total_exams', label: '试卷总数', icon: ClipboardCheck, colorVar: '--accent-purple' },
  { key: 'total_vms', label: 'VM实例数', icon: Server, colorVar: '--accent-danger' },
  { key: 'online_nodes', label: '在线节点', icon: HardDrive, colorVar: '--accent-primary' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [growthData, setGrowthData] = useState<any[]>([]);
  const [courseDist, setCourseDist] = useState<any[]>([]);
  const [resourceUsage, setResourceUsage] = useState<any[]>([]);
  const colors = useThemeColors(['--accent-primary', '--accent-secondary', '--accent-tertiary', '--accent-danger', '--accent-purple', '--text-muted']);

  useEffect(() => {
    api.get('/stats/dashboard').then((data) => {
      setStats(data);
      setGrowthData(data?.growth_trend || generateGrowthData());
      setCourseDist(data?.course_distribution || generateCourseDist());
      setResourceUsage(data?.resource_usage || generateResourceUsage());
    }).finally(() => setLoading(false));
    api.get('/logs?page=1&page_size=10').then(setLogs);
  }, []);

  function generateGrowthData() {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      arr.push({
        date: d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' }),
        students: 120 + Math.floor(Math.random() * 50),
        teachers: 20 + Math.floor(Math.random() * 10),
        courses: 40 + Math.floor(Math.random() * 15),
      });
    }
    return arr;
  }
  function generateCourseDist() {
    return [
      { name: '理论课程', value: 35 },
      { name: '视频课程', value: 25 },
      { name: '实操课程', value: 20 },
      { name: '考试训练', value: 20 },
    ];
  }
  function generateResourceUsage() {
    return [
      { name: 'CPU', value: 45 },
      { name: '内存', value: 62 },
      { name: '磁盘', value: 38 },
      { name: '带宽', value: 28 },
    ];
  }

  const logLevelColor = (level: string) => {
    if (level === 'error') return 'bg-[var(--accent-danger)]';
    if (level === 'warning') return 'bg-[var(--accent-tertiary)]';
    return 'bg-[var(--accent-secondary)]';
  };

  const logLevelRing = (level: string) => {
    if (level === 'error') return 'ring-[var(--accent-danger)]';
    if (level === 'warning') return 'ring-[var(--accent-tertiary)]';
    return 'ring-[var(--accent-secondary)]';
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">系统概览</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card, i) => (
          <motion.div key={card.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</CardTitle>
                <card.icon className="h-5 w-5" style={{ color: `var(${card.colorVar})` }} />
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-8 w-20 bg-[var(--bg-elevated)]" /> : (
                  <motion.div
                    className="text-3xl font-bold text-[var(--text-primary)]"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15, delay: i * 0.05 }}
                  >
                    {stats?.[card.key] ?? 0}
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--accent-primary)]" />
              学员/教员/课程增长趋势
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors[5] + '40'} />
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
                <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
                <Line type="monotone" dataKey="students" name="学员数" stroke={colors[0]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="teachers" name="教员数" stroke={colors[1]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="courses" name="课程数" stroke={colors[2]} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-[var(--accent-secondary)]" />
                系统资源使用
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={resourceUsage} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {resourceUsage.map((_, i) => (
                      <Cell key={i} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
                  <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <CardTitle className="text-[var(--text-primary)] text-base">课程类型分布</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={courseDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3}>
                    {courseDist.map((_, i) => (
                      <Cell key={i} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
                  <Legend wrapperStyle={{ color: 'var(--text-secondary)' }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader>
          <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
            最近操作日志
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative pl-4">
            <div className="absolute left-[7px] top-2 bottom-2 w-px bg-[var(--border-default)]" />
            <div className="space-y-4">
              {logs.map((log: any, idx: number) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="relative pl-6 cursor-pointer group"
                  onClick={() => setSelectedLog(log)}
                >
                  <span className={`absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full ${logLevelColor(log.level)} ring-2 ${logLevelRing(log.level)} ring-offset-2 ring-offset-[var(--bg-surface)] z-10`} />
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 group-hover:border-[var(--accent-primary)] transition-colors">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[var(--text-primary)]">{log.action}</span>
                      <span className="text-xs text-[var(--text-muted)]">{log.target}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[var(--text-muted)]">{log.username} · {new Date(log.timestamp).toLocaleString()}</span>
                      <Eye className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    </div>
                  </div>
                </motion.div>
              ))}
              {logs.length === 0 && <p className="text-sm text-[var(--text-muted)] pl-2">暂无日志</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>日志详情</DialogTitle></DialogHeader>
          {selectedLog && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">操作:</span><span>{selectedLog.action}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">目标:</span><span>{selectedLog.target || '-'}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">用户:</span><span>{selectedLog.username || '-'}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">级别:</span><span className={`${selectedLog.level === 'error' ? 'text-[var(--accent-danger)]' : selectedLog.level === 'warning' ? 'text-[var(--accent-tertiary)]' : 'text-[var(--accent-secondary)]'}`}>{selectedLog.level}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">IP:</span><span>{selectedLog.ip || '-'}</span></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">时间:</span><span>{new Date(selectedLog.timestamp).toLocaleString()}</span></div>
              <div className="pt-2 border-t border-[var(--border-default)]">
                <span className="text-[var(--text-muted)]">详情:</span>
                <p className="mt-1 text-[var(--text-secondary)] whitespace-pre-wrap">{selectedLog.detail || '-'}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
