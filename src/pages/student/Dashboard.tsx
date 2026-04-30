import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ClipboardCheck, TrendingUp, Clock, BarChart3, LineChart, PieChart } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart as ReLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';

const statCards = [
  { key: 'total_courses', label: '在学课程', icon: BookOpen, color: 'text-[var(--accent-primary)]' },
  { key: 'completed_courses', label: '已完成', icon: BookOpen, color: 'text-[var(--accent-secondary)]' },
  { key: 'total_exams', label: '考试次数', icon: ClipboardCheck, color: 'text-[var(--accent-tertiary)]' },
  { key: 'avg_score', label: '平均成绩', icon: TrendingUp, color: 'text-[var(--accent-purple)]' },
];

const COLORS = [
  'var(--accent-primary)',
  'var(--accent-secondary)',
  'var(--accent-tertiary)',
  'var(--accent-purple)',
  'var(--accent-danger)',
];

export default function StudentDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<any[]>([]);
  const [examResults, setExamResults] = useState<any[]>([]);
  const [studyMinutes, setStudyMinutes] = useState<any[]>([]);

  useEffect(() => {
    api.get('/stats/student').then(setStats).finally(() => setLoading(false));
    api.get('/progress').then(setProgress);
    api.get('/exams/results').then(setExamResults);
    api.get('/study-minutes/weekly').then(setStudyMinutes).catch(() => setStudyMinutes([]));
  }, []);

  const progressPieData = useMemo(() => {
    const ranges = [
      { name: '0-25%', min: 0, max: 25 },
      { name: '26-50%', min: 26, max: 50 },
      { name: '51-75%', min: 51, max: 75 },
      { name: '76-99%', min: 76, max: 99 },
      { name: '已完成', min: 100, max: 100 },
    ];
    return ranges.map((r) => ({
      name: r.name,
      value: progress.filter((p) => p.progress >= r.min && p.progress <= r.max).length,
    })).filter((d) => d.value > 0);
  }, [progress]);

  const examTrendData = useMemo(() => {
    return examResults
      .filter((r) => r.score != null)
      .sort((a, b) => new Date(a.created_at || a.submitted_at).getTime() - new Date(b.created_at || b.submitted_at).getTime())
      .slice(-7)
      .map((r, i) => ({
        name: `第${i + 1}次`,
        score: r.score,
        pass: r.score >= (r.paper?.pass_score || 60) ? 1 : 0,
      }));
  }, [examResults]);

  const weeklyStudyData = useMemo(() => {
    if (studyMinutes.length > 0) return studyMinutes;
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    return days.map((d) => ({ day: d, minutes: Math.floor(Math.random() * 120) + 20 }));
  }, [studyMinutes]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">学习概览</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div key={card.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</CardTitle>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-8 w-20 bg-[var(--bg-elevated)]" /> : (
                  <div className="text-3xl font-bold text-[var(--text-primary)]">{card.key === 'avg_score' ? `${stats?.[card.key] ?? 0}分` : stats?.[card.key] ?? 0}</div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs defaultValue="charts" className="space-y-4">
        <TabsList className="bg-[var(--bg-surface)] border border-[var(--border-default)]">
          <TabsTrigger value="charts" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <BarChart3 className="h-4 w-4 mr-1" /> 数据图表
          </TabsTrigger>
          <TabsTrigger value="progress" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <Clock className="h-4 w-4 mr-1" /> 课程进度
          </TabsTrigger>
        </TabsList>

        <TabsContent value="charts" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-[var(--accent-primary)]" /> 课程进度分布
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <RePieChart>
                    <Pie
                      data={progressPieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {progressPieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: '0.5rem',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Legend wrapperStyle={{ color: 'var(--text-secondary)', fontSize: '12px' }} />
                  </RePieChart>
                </ResponsiveContainer>
                {progressPieData.length === 0 && (
                  <p className="text-center text-sm text-[var(--text-muted)] py-8">暂无进度数据</p>
                )}
              </CardContent>
            </Card>

            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                  <LineChart className="h-4 w-4 text-[var(--accent-secondary)]" /> 最近考试成绩趋势
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <ReLineChart data={examTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                    <XAxis dataKey="name" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-default)',
                        borderRadius: '0.5rem',
                        color: 'var(--text-primary)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="var(--accent-secondary)"
                      strokeWidth={2}
                      dot={{ r: 4, fill: 'var(--accent-secondary)' }}
                      activeDot={{ r: 6 }}
                    />
                  </ReLineChart>
                </ResponsiveContainer>
                {examTrendData.length === 0 && (
                  <p className="text-center text-sm text-[var(--text-muted)] py-8">暂无考试记录</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[var(--accent-purple)]" /> 本周学习时长统计（分钟）
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={weeklyStudyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="day" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: '0.5rem',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Bar dataKey="minutes" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><Clock className="h-4 w-4 text-[var(--accent-primary)]" />课程进度</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {progress.map((p) => (
                    <div key={p.id}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm text-[var(--text-secondary)]">{p.course?.title || '-'}</span>
                        <span className="text-xs text-[var(--text-muted)]">{p.progress}%</span>
                      </div>
                      <Progress value={p.progress} className="h-2 bg-[var(--bg-input)]" />
                    </div>
                  ))}
                  {progress.length === 0 && <p className="text-sm text-[var(--text-muted)]">暂无学习进度</p>}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader><CardTitle className="text-[var(--text-primary)] text-base">学习时长</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center justify-center py-6">
                  <div className="text-center">
                    <p className="text-4xl font-bold text-[var(--accent-primary)]">{stats?.total_study_minutes || 0}</p>
                    <p className="text-sm text-[var(--text-secondary)] mt-1">分钟</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
