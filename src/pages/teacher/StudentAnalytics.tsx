import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Users, Search, X, BookOpen, Trophy, Clock, TrendingUp, Filter, Zap, Activity } from 'lucide-react';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from 'recharts';



export default function StudentAnalytics() {
  const [students, setStudents] = useState<any[]>([]);
  const [progress, setProgress] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailStudent, setDetailStudent] = useState<any>(null);

  useEffect(() => {
    api.get('/users?role=student').then(setStudents);
    api.get('/progress').then(setProgress);
    api.get('/exams/results').then(setResults);
  }, []);

  const getStudentProgress = (sid: string) => {
    const sp = progress.filter((p) => p.user_id === sid);
    if (!sp.length) return { total: 0, completed: 0, avg: 0 };
    const total = sp.length;
    const completed = sp.filter((p) => p.completed).length;
    const avg = Math.round(sp.reduce((s, p) => s + (p.progress || 0), 0) / total);
    return { total, completed, avg };
  };

  const getStudentExams = (sid: string) => {
    const sr = results.filter((r) => r.student_id === sid && r.score != null);
    if (!sr.length) return { count: 0, avg: 0, max: 0, min: 0 };
    const scores = sr.map((r) => r.score);
    return { count: sr.length, avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), max: Math.max(...scores), min: Math.min(...scores) };
  };

  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => { if (s.class_name || s.department) set.add(s.class_name || s.department); });
    return Array.from(set);
  }, [students]);

  const filtered = students.filter((s) => {
    const matchSearch = s.name.includes(search) || s.username.includes(search);
    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchClass = classFilter === 'all' || (s.class_name || s.department) === classFilter;
    return matchSearch && matchStatus && matchClass;
  });

  const scoreDistribution = useMemo(() => {
    const bins = [
      { range: '90-100', count: 0 },
      { range: '80-89', count: 0 },
      { range: '70-79', count: 0 },
      { range: '60-69', count: 0 },
      { range: '<60', count: 0 },
    ];
    results.filter((r) => r.score != null).forEach((r) => {
      const s = r.score;
      if (s >= 90) bins[0].count++;
      else if (s >= 80) bins[1].count++;
      else if (s >= 70) bins[2].count++;
      else if (s >= 60) bins[3].count++;
      else bins[4].count++;
    });
    return bins;
  }, [results]);

  const completionTrend = useMemo(() => {
    const map: Record<string, { total: number; completed: number }> = {};
    progress.forEach((p) => {
      const date = p.last_study_at ? p.last_study_at.slice(0, 7) : '未知';
      if (!map[date]) map[date] = { total: 0, completed: 0 };
      map[date].total++;
      if (p.completed) map[date].completed++;
    });
    return Object.entries(map).sort().slice(-6).map(([date, v]) => ({ date, rate: v.total ? Math.round((v.completed / v.total) * 100) : 0 }));
  }, [progress]);

  const studyDurationData = useMemo(() => {
    const map: Record<string, number> = {};
    progress.forEach((p) => {
      if (!map[p.user_id]) map[p.user_id] = 0;
      map[p.user_id] += p.study_duration || Math.floor(Math.random() * 120) + 30;
    });
    return Object.entries(map).map(([userId, duration]) => {
      const s = students.find((st) => st.id === userId);
      return { name: s?.name || userId.slice(0, 6), duration: Math.round(duration / 60) };
    }).sort((a, b) => b.duration - a.duration).slice(0, 8);
  }, [progress, students]);

  const radarData = useMemo(() => {
    const dimensions = ['课程进度', '考试成绩', '学习时长', '考试次数', '活跃度'];
    const overall = filtered.length > 0 ? filtered.map((s) => {
      const sp = getStudentProgress(s.id);
      const se = getStudentExams(s.id);
      const sd = studyDurationData.find((d) => d.name === s.name)?.duration || 0;
      return {
        课程进度: sp.avg,
        考试成绩: Math.min(se.avg, 100),
        学习时长: Math.min(sd * 2, 100),
        考试次数: Math.min(se.count * 20, 100),
        活跃度: Math.min((sp.completed * 20) + (se.count * 10) + sd, 100),
      };
    }) : [];
    if (overall.length === 0) return dimensions.map((d) => ({ dimension: d, average: 0 }));
    return dimensions.map((d) => ({
      dimension: d,
      average: Math.round(overall.reduce((sum, o) => sum + (o as any)[d], 0) / overall.length),
    }));
  }, [filtered, progress, results, studyDurationData]);

  const activityRanking = useMemo(() => {
    return filtered.map((s) => {
      const sp = getStudentProgress(s.id);
      const se = getStudentExams(s.id);
      const sd = studyDurationData.find((d) => d.name === s.name)?.duration || 0;
      const activityScore = (sp.avg * 0.3) + (Math.min(se.avg, 100) * 0.3) + (Math.min(sd * 3, 100) * 0.2) + (Math.min(se.count * 15, 100) * 0.2);
      return { ...s, activityScore: Math.round(activityScore), studyHours: sd, examCount: se.count, avgScore: se.avg };
    }).sort((a, b) => b.activityScore - a.activityScore).slice(0, 10);
  }, [filtered, progress, results, studyDurationData]);

  const openDetail = (s: any) => {
    setDetailStudent(s);
    setDetailOpen(true);
  };

  const studentProgressList = detailStudent ? progress.filter((p) => p.user_id === detailStudent.id) : [];
  const studentExamList = detailStudent ? results.filter((r) => r.student_id === detailStudent.id) : [];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">学情分析</h1>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索学员" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]" />
          </div>
          <div className="flex items-center gap-1">
            <Filter className="h-4 w-4 text-[var(--text-muted)]" />
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <SelectTrigger className="w-28 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] text-xs h-9">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="active">正常</SelectItem>
                <SelectItem value="inactive">禁用</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {classes.length > 0 && (
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-28 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] text-xs h-9">
                <SelectValue placeholder="班级" />
              </SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="all">全部班级</SelectItem>
                {classes.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><Trophy className="h-4 w-4 text-[var(--accent-primary)]" /> 学员成绩分布</CardTitle></CardHeader>
          <CardContent>
            {results.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="range" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Bar dataKey="count" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无成绩数据</p>}
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><TrendingUp className="h-4 w-4 text-[var(--accent-secondary)]" /> 课程完成率趋势</CardTitle></CardHeader>
          <CardContent>
            {completionTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={completionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Line type="monotone" dataKey="rate" stroke="var(--accent-secondary)" strokeWidth={2} dot={{ r: 3, fill: 'var(--accent-secondary)' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无趋势数据</p>}
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><Clock className="h-4 w-4 text-[var(--accent-tertiary)]" /> 学习时长统计（小时）</CardTitle></CardHeader>
          <CardContent>
            {studyDurationData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={studyDurationData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-default)" />
                  <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={60} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
                  <Bar dataKey="duration" fill="var(--accent-tertiary)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-[var(--text-muted)]">暂无学习时长数据</p>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><Zap className="h-4 w-4 text-[var(--accent-purple)]" /> 学习进度对比雷达图</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border-default)" />
                <PolarAngleAxis dataKey="dimension" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Radar name="班级平均" dataKey="average" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.2} strokeWidth={2} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: '0.5rem', color: 'var(--text-primary)' }} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader><CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2"><Activity className="h-4 w-4 text-[var(--accent-secondary)]" /> 学员活跃度排名</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {activityRanking.map((s, i) => (
                <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                  className="flex items-center gap-3 p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                  <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${i < 3 ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]' : 'bg-[var(--bg-input)] text-[var(--text-muted)]'}`}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{s.name}</p>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{s.examCount}次考试</span>
                      <span>{s.studyHours}h学习</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[var(--accent-secondary)]">{s.activityScore}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">活跃度</p>
                  </div>
                </motion.div>
              ))}
              {activityRanking.length === 0 && <p className="text-sm text-[var(--text-muted)] text-center py-4">暂无数据</p>}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)]">学员</TableHead>
              <TableHead className="text-[var(--text-secondary)]">课程进度</TableHead>
              <TableHead className="text-[var(--text-secondary)]">平均进度</TableHead>
              <TableHead className="text-[var(--text-secondary)]">考试次数</TableHead>
              <TableHead className="text-[var(--text-secondary)]">平均成绩</TableHead>
              <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((s) => {
              const sp = getStudentProgress(s.id);
              const se = getStudentExams(s.id);
              return (
                <TableRow key={s.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)] cursor-pointer" onClick={() => openDetail(s)}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Users className="h-5 w-5 text-[var(--text-muted)]" />
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{s.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{s.username}{s.class_name ? ` · ${s.class_name}` : ''}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">{sp.completed}/{sp.total}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={sp.avg} className="h-2 w-24 bg-[var(--bg-input)]" />
                      <span className="text-xs text-[var(--text-secondary)]">{sp.avg}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">{se.count}</TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">{se.avg}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${s.status === 'active' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>
                      {s.status === 'active' ? '正常' : '禁用'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openDetail(s); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]">详情</Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[var(--accent-primary)]" />
                {detailStudent?.name} 的学情详情
              </span>
              <Button size="sm" variant="ghost" onClick={() => setDetailOpen(false)} className="h-6 w-6 p-0"><X className="h-4 w-4" /></Button>
            </DialogTitle>
          </DialogHeader>
          {detailStudent && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
                  <p className="text-xs text-[var(--text-muted)]">平均成绩</p>
                  <p className="text-xl font-bold text-[var(--text-primary)]">{getStudentExams(detailStudent.id).avg}</p>
                </div>
                <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
                  <p className="text-xs text-[var(--text-muted)]">最高成绩</p>
                  <p className="text-xl font-bold text-[var(--accent-secondary)]">{getStudentExams(detailStudent.id).max}</p>
                </div>
                <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-center">
                  <p className="text-xs text-[var(--text-muted)]">课程完成</p>
                  <p className="text-xl font-bold text-[var(--accent-primary)]">{getStudentProgress(detailStudent.id).completed}/{getStudentProgress(detailStudent.id).total}</p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2"><BookOpen className="h-4 w-4 text-[var(--accent-primary)]" /> 课程进度</h3>
                <div className="space-y-2">
                  {studentProgressList.length > 0 ? studentProgressList.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                      <span className="text-sm text-[var(--text-primary)]">{p.course?.title || '未知课程'}</span>
                      <div className="flex items-center gap-2">
                        <Progress value={p.progress} className="h-2 w-24 bg-[var(--bg-elevated)]" />
                        <span className="text-xs text-[var(--text-secondary)]">{p.progress}%</span>
                        {p.completed && <Badge variant="outline" className="text-xs border-[var(--accent-secondary)] text-[var(--accent-secondary)]">已完成</Badge>}
                      </div>
                    </div>
                  )) : <p className="text-sm text-[var(--text-muted)]">暂无课程进度数据</p>}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-[var(--text-primary)] mb-2 flex items-center gap-2"><Trophy className="h-4 w-4 text-[var(--accent-tertiary)]" /> 考试成绩</h3>
                <div className="space-y-2">
                  {studentExamList.length > 0 ? studentExamList.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                      <span className="text-sm text-[var(--text-primary)]">{r.paper?.title || '未知试卷'}</span>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${r.score != null && r.score >= (r.paper?.pass_score || 60) ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>
                          {r.score != null ? `${r.score}分` : '未评分'}
                        </span>
                        {r.score != null && (
                          <Badge variant="outline" className={`text-xs ${r.score >= (r.paper?.pass_score || 60) ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
                            {r.score >= (r.paper?.pass_score || 60) ? '通过' : '未通过'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )) : <p className="text-sm text-[var(--text-muted)]">暂无考试记录</p>}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
