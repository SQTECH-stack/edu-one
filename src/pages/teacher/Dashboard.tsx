import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, FileText, ClipboardCheck, TrendingUp, CheckCircle2, AlertCircle, Clock, MessageCircle, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area,
} from 'recharts';

const statCards = [
  { key: 'total_plans', label: '教学计划', icon: FileText, color: 'text-[var(--accent-primary)]' },
  { key: 'total_students', label: '学员总数', icon: Users, color: 'text-[var(--accent-secondary)]' },
  { key: 'total_exams', label: '试卷总数', icon: ClipboardCheck, color: 'text-[var(--accent-tertiary)]' },
  { key: 'avg_pass_rate', label: '平均通过率', icon: TrendingUp, color: 'text-[var(--accent-purple)]' },
];

const COLORS = ['var(--accent-secondary)', 'var(--accent-danger)', 'var(--accent-primary)', 'var(--accent-tertiary)'];

export default function TeacherDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [qnaItems, setQnaItems] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [passRatePeriod, setPassRatePeriod] = useState<'month' | 'paper'>('month');

  useEffect(() => {
    Promise.all([
      api.get('/stats/teacher').then(setStats),
      api.get('/teaching-plans').then(setPlans),
      api.get('/exams/results').then(setResults),
      api.get('/qna').then(setQnaItems),
      api.get('/activities/recent').then(setActivities).catch(() => setActivities([])),
    ]).finally(() => setLoading(false));
  }, []);

  const planProgressData = plans.map((p) => ({
    name: p.title.slice(0, 8) + (p.title.length > 8 ? '...' : ''),
    progress: p.status === 'completed' ? 100 : p.status === 'active' ? 50 : 0,
  }));

  const scoreDistribution = [
    { range: '90-100', count: results.filter((r) => r.score >= 90).length },
    { range: '80-89', count: results.filter((r) => r.score >= 80 && r.score < 90).length },
    { range: '70-79', count: results.filter((r) => r.score >= 70 && r.score < 80).length },
    { range: '60-69', count: results.filter((r) => r.score >= 60 && r.score < 70).length },
    { range: '<60', count: results.filter((r) => r.score != null && r.score < 60).length },
  ];

  const passed = results.filter((r) => r.score != null && r.score >= (r.paper?.pass_score || 60)).length;
  const failed = results.filter((r) => r.score != null && r.score < (r.paper?.pass_score || 60)).length;
  const passRateData = [
    { name: '通过', value: passed },
    { name: '未通过', value: failed },
  ];

  const passRateTrend = useMemo(() => {
    if (passRatePeriod === 'month') {
      const map: Record<string, { total: number; passed: number }> = {};
      results.filter((r) => r.score != null && r.submitted_at).forEach((r) => {
        const key = r.submitted_at.slice(0, 7);
        if (!map[key]) map[key] = { total: 0, passed: 0 };
        map[key].total++;
        if (r.score >= (r.paper?.pass_score || 60)) map[key].passed++;
      });
      return Object.entries(map).sort().map(([month, v]) => ({
        label: month,
        rate: v.total ? Math.round((v.passed / v.total) * 100) : 0,
      }));
    }
    const map: Record<string, { total: number; passed: number; title: string }> = {};
    results.filter((r) => r.score != null).forEach((r) => {
      const key = r.paper_id || 'unknown';
      if (!map[key]) map[key] = { total: 0, passed: 0, title: r.paper?.title || '未知试卷' };
      map[key].total++;
      if (r.score >= (r.paper?.pass_score || 60)) map[key].passed++;
    });
    return Object.values(map).map((v) => ({
      label: v.title.slice(0, 8) + (v.title.length > 8 ? '...' : ''),
      rate: v.total ? Math.round((v.passed / v.total) * 100) : 0,
    }));
  }, [results, passRatePeriod]);

  const pendingQna = qnaItems.filter((q) => q.status === 'pending').length;
  const pendingGrading = results.filter((r) => r.score == null).length;

  const todoItems = [
    { label: '待回复答疑', count: pendingQna, icon: MessageCircle, color: 'text-[var(--accent-primary)]', bg: 'bg-[var(--accent-primary)]/10' },
    { label: '待阅卷数量', count: pendingGrading, icon: ClipboardCheck, color: 'text-[var(--accent-tertiary)]', bg: 'bg-[var(--accent-tertiary)]/10' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">教学概览</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div key={card.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-active)] transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</CardTitle>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent>
                {loading ? <Skeleton className="h-8 w-20 bg-[var(--bg-elevated)]" /> : (
                  <div className="text-3xl font-bold text-[var(--text-primary)]">{card.key === 'avg_pass_rate' ? `${stats?.[card.key] ?? 0}%` : stats?.[card.key] ?? 0}</div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base">教学计划进度</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48 w-full bg-[var(--bg-elevated)]" /> : planProgressData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={planProgressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }}
                    cursor={{ fill: 'var(--bg-elevated)' }}
                  />
                  <Bar dataKey="progress" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无数据</p>}
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base">考试通过率</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48 w-full bg-[var(--bg-elevated)]" /> : (passed + failed) > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={passRateData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value">
                    {passRateData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend verticalAlign="bottom" height={24} iconType="circle" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无数据</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base">学员成绩分布</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48 w-full bg-[var(--bg-elevated)]" /> : results.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="range" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Bar dataKey="count" fill="var(--accent-secondary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无数据</p>}
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-[var(--text-primary)] text-base">考试通过率趋势</CardTitle>
            <Tabs value={passRatePeriod} onValueChange={(v) => setPassRatePeriod(v as any)}>
              <TabsList className="bg-[var(--bg-elevated)]">
                <TabsTrigger value="month" className="text-xs data-[state=active]:bg-[var(--accent-primary)] data-[state=active]:text-[var(--text-inverse)]">按月</TabsTrigger>
                <TabsTrigger value="paper" className="text-xs data-[state=active]:bg-[var(--accent-primary)] data-[state=active]:text-[var(--text-inverse)]">按试卷</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-48 w-full bg-[var(--bg-elevated)]" /> : passRateTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={passRateTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="label" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 100]} unit="%" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Area type="monotone" dataKey="rate" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.15} strokeWidth={2} dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无趋势数据</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base">待办事项</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {todoItems.map((item, i) => (
              <motion.div key={item.label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-md ${item.bg}`}><item.icon className={`h-4 w-4 ${item.color}`} /></div>
                  <span className="text-sm text-[var(--text-secondary)]">{item.label}</span>
                </div>
                <Badge variant="outline" className="text-[var(--text-primary)] border-[var(--border-default)]">{item.count}</Badge>
              </motion.div>
            ))}
            {todoItems.every((t) => t.count === 0) && <p className="text-sm text-[var(--text-muted)]">暂无待办事项</p>}
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base">最近活动</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activities.length > 0 ? activities.slice(0, 5).map((a, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1">
                    {a.action?.includes('完成') ? <CheckCircle2 className="h-4 w-4 text-[var(--accent-secondary)]" /> :
                     a.action?.includes('警告') ? <AlertCircle className="h-4 w-4 text-[var(--accent-danger)]" /> :
                     <Clock className="h-4 w-4 text-[var(--accent-primary)]" />}
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-primary)]">{a.action}</p>
                    <p className="text-xs text-[var(--text-muted)]">{new Date(a.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              )) : (
                <>
                  <div className="flex items-start gap-3">
                    <BookOpen className="h-4 w-4 text-[var(--accent-primary)] mt-1" />
                    <div>
                      <p className="text-sm text-[var(--text-primary)]">发布了新的教学计划</p>
                      <p className="text-xs text-[var(--text-muted)]">2小时前</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <ClipboardCheck className="h-4 w-4 text-[var(--accent-secondary)] mt-1" />
                    <div>
                      <p className="text-sm text-[var(--text-primary)]">批阅了5份试卷</p>
                      <p className="text-xs text-[var(--text-muted)]">5小时前</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MessageCircle className="h-4 w-4 text-[var(--accent-tertiary)] mt-1" />
                    <div>
                      <p className="text-sm text-[var(--text-primary)]">回复了3条学员答疑</p>
                      <p className="text-xs text-[var(--text-muted)]">昨天</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
