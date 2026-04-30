import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Users, BookOpen, Award, CalendarDays, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, XAxis, YAxis,
  BarChart, Bar, Legend,
} from 'recharts';

const COLORS = ['var(--accent-primary)', 'var(--accent-secondary)', 'var(--accent-tertiary)', 'var(--accent-purple)', 'var(--accent-danger)'];

export default function TeachingStatistics() {
  const [stats, setStats] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);


  useEffect(() => {
    api.get('/stats/teacher').then(setStats);
    api.get('/teaching-plans').then(setPlans);
    api.get('/exams/results').then(setResults);
  }, []);

  const scorePieData = useMemo(() => {
    const bins = [
      { name: '90-100', count: 0 },
      { name: '80-89', count: 0 },
      { name: '70-79', count: 0 },
      { name: '60-69', count: 0 },
      { name: '<60', count: 0 },
    ];
    results.filter((r) => r.score != null).forEach((r) => {
      const s = r.score;
      if (s >= 90) bins[0].count++;
      else if (s >= 80) bins[1].count++;
      else if (s >= 70) bins[2].count++;
      else if (s >= 60) bins[3].count++;
      else bins[4].count++;
    });
    return bins.filter((b) => b.count > 0);
  }, [results]);

  const monthlyExamData = useMemo(() => {
    const map: Record<string, number> = {};
    results.forEach((r) => {
      const date = r.submitted_at ? r.submitted_at.slice(0, 7) : '未知';
      if (!map[date]) map[date] = 0;
      map[date]++;
    });
    return Object.entries(map).sort().map(([month, count]) => ({ month, count }));
  }, [results]);

  const classAvgData = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    results.filter((r) => r.score != null).forEach((r) => {
      const cls = r.student?.class_name || r.student?.department || '未分类';
      if (!map[cls]) map[cls] = { total: 0, count: 0 };
      map[cls].total += r.score;
      map[cls].count++;
    });
    return Object.entries(map).map(([cls, v]) => ({ class: cls, avg: Math.round(v.total / v.count) })).sort((a, b) => b.avg - a.avg);
  }, [results]);

  const passRateByPaper = useMemo(() => {
    const map: Record<string, { total: number; passed: number; title: string }> = {};
    results.filter((r) => r.score != null).forEach((r) => {
      const key = r.paper_id || 'unknown';
      if (!map[key]) map[key] = { total: 0, passed: 0, title: r.paper?.title || '未知试卷' };
      map[key].total++;
      if (r.score >= (r.paper?.pass_score || 60)) map[key].passed++;
    });
    return Object.values(map).map((v) => ({
      name: v.title.slice(0, 10) + (v.title.length > 10 ? '...' : ''),
      rate: v.total ? Math.round((v.passed / v.total) * 100) : 0,
    }));
  }, [results]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">教学统计</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: '教学计划', value: stats?.total_plans || 0, icon: BookOpen, color: 'text-[var(--accent-primary)]' },
          { label: '学员总数', value: stats?.total_students || 0, icon: Users, color: 'text-[var(--accent-secondary)]' },
          { label: '试卷总数', value: stats?.total_exams || 0, icon: BarChart3, color: 'text-[var(--accent-tertiary)]' },
          { label: '平均通过率', value: `${stats?.avg_pass_rate || 0}%`, icon: TrendingUp, color: 'text-[var(--accent-purple)]' },
        ].map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] hover:border-[var(--border-active)] transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-[var(--text-secondary)]">{card.label}</CardTitle>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent><div className="text-3xl font-bold text-[var(--text-primary)]">{card.value}</div></CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-[var(--accent-primary)]" /> 成绩分布饼图
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scorePieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={scorePieData} cx="50%" cy="50%" outerRadius={80} paddingAngle={4} dataKey="count" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {scorePieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend verticalAlign="bottom" height={24} iconType="circle" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-8">暂无成绩数据</p>}
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[var(--accent-secondary)]" /> 月度考试次数折线图
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyExamData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={monthlyExamData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Line type="monotone" dataKey="count" stroke="var(--accent-secondary)" strokeWidth={2} dot={{ r: 4, fill: 'var(--accent-secondary)' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-8">暂无考试数据</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-[var(--accent-tertiary)]" /> 班级平均分对比
            </CardTitle>
          </CardHeader>
          <CardContent>
            {classAvgData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={classAvgData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 100]} />
                  <YAxis dataKey="class" type="category" width={80} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Bar dataKey="avg" fill="var(--accent-tertiary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-8">暂无班级成绩数据</p>}
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--accent-purple)]" /> 各试卷通过率
            </CardTitle>
          </CardHeader>
          <CardContent>
            {passRateByPaper.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={passRateByPaper}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 100]} unit="%" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Bar dataKey="rate" fill="var(--accent-purple)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)] text-center py-8">暂无试卷数据</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base">教学计划完成情况</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {plans.map((p) => {
                const progress = p.status === 'completed' ? 100 : p.status === 'active' ? 50 : 0;
                return (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="text-sm text-[var(--text-secondary)] truncate max-w-[200px]">{p.title}</span>
                    <div className="flex items-center gap-2">
                      <Progress value={progress} className="h-2 w-24 bg-[var(--bg-input)]" />
                      <Badge variant="outline" className={`text-xs ${p.status === 'completed' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : p.status === 'active' ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>
                        {p.status === 'completed' ? '已完成' : p.status === 'active' ? '进行中' : '草稿'}
                      </Badge>
                    </div>
                  </div>
                );
              })}
              {plans.length === 0 && <p className="text-sm text-[var(--text-muted)]">暂无数据</p>}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base">最近考试成绩</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {results.filter((r) => r.score != null).slice(0, 10).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-1 border-b border-[var(--border-default)] last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${r.score >= (r.paper?.pass_score || 60) ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`} />
                    <span className="text-sm text-[var(--text-secondary)] truncate">{r.student?.name || '-'}</span>
                  </div>
                  <span className="text-sm text-[var(--text-primary)] truncate max-w-[140px]">{r.paper?.title || '-'}</span>
                  <span className={`text-sm font-medium ${r.score >= (r.paper?.pass_score || 60) ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>{r.score}分</span>
                </div>
              ))}
              {results.filter((r) => r.score != null).length === 0 && <p className="text-sm text-[var(--text-muted)]">暂无成绩数据</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
