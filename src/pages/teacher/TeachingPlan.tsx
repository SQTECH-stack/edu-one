import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Search, Eye, Users, BookOpen, X, ChevronDown, ChevronUp, Target, CalendarDays } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

export default function TeachingPlanPage() {
  const [items, setItems] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailPlan, setDetailPlan] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', start_date: '', end_date: '', status: 'draft', student_count: 0, goal: '', course_ids: [] as string[], student_ids: [] as string[] });

  const fetch = () => {
    const params = new URLSearchParams();
    if (search) params.append('keyword', search);
    api.get(`/teaching-plans?${params.toString()}`).then(setItems);
    api.get('/courses').then(setCourses);
    api.get('/users?role=student').then(setStudents);
  };

  useEffect(() => { fetch(); }, [search]);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/teaching-plans/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/teaching-plans', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ title: '', start_date: '', end_date: '', status: 'draft', student_count: 0, goal: '', course_ids: [], student_ids: [] }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/teaching-plans/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const getPlanProgress = (p: any) => {
    if (p.status === 'completed') return 100;
    if (p.status === 'active') {
      const start = new Date(p.start_date).getTime();
      const end = new Date(p.end_date).getTime();
      const now = Date.now();
      if (!start || !end || end <= start) return 50;
      const pct = Math.round(((now - start) / (end - start)) * 100);
      return Math.max(0, Math.min(100, pct));
    }
    return 0;
  };

  const getStatusBadge = (status: string) => {
    if (status === 'active') return { label: '进行中', className: 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' };
    if (status === 'draft') return { label: '草稿', className: 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' };
    return { label: '已完成', className: 'border-[var(--text-muted)] text-[var(--text-muted)]' };
  };

  const openDetail = (p: any) => {
    setDetailPlan(p);
    setDetailOpen(true);
  };

  const planCourses = (p: any) => p?.courses || courses.filter((c) => p?.course_ids?.includes(c.id));
  const planStudents = (p: any) => p?.students || students.filter((s) => p?.student_ids?.includes(s.id));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">教学计划</h1>
        <Button onClick={() => { setEditing(null); setForm({ title: '', start_date: '', end_date: '', status: 'draft', student_count: 0, goal: '', course_ids: [], student_ids: [] }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">
          <Plus className="h-4 w-4 mr-1" /> 新建计划
        </Button>
      </div>
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索计划名称" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]" />
      </div>
      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)] w-10"></TableHead>
              <TableHead className="text-[var(--text-secondary)]">计划名称</TableHead>
              <TableHead className="text-[var(--text-secondary)]">时间</TableHead>
              <TableHead className="text-[var(--text-secondary)]">进度</TableHead>
              <TableHead className="text-[var(--text-secondary)]">学员数</TableHead>
              <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((p) => {
              const progress = getPlanProgress(p);
              const statusBadge = getStatusBadge(p.status);
              const isExpanded = expandedId === p.id;
              const pc = planCourses(p);
              const ps = planStudents(p);
              return (
                <>
                  <TableRow key={p.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)] cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : p.id)}>
                    <TableCell>
                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-[var(--text-muted)]" onClick={(e) => { e.stopPropagation(); setExpandedId(isExpanded ? null : p.id); }}>
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{p.title}</p>
                      <p className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">{p.goal || '-'}</p>
                    </TableCell>
                    <TableCell className="text-sm text-[var(--text-secondary)]">{p.start_date} ~ {p.end_date}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={progress} className="h-2 w-24 bg-[var(--bg-input)]" />
                        <span className="text-xs text-[var(--text-secondary)]">{progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-[var(--text-secondary)]">{p.student_count}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${statusBadge.className}`}>{statusBadge.label}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openDetail(p); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"><Eye className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditing(p); setForm({ title: p.title, start_date: p.start_date || '', end_date: p.end_date || '', status: p.status, student_count: p.student_count, goal: p.goal || '', course_ids: p.courses?.map((c: any) => c.id) || p.course_ids || [], student_ids: p.students?.map((s: any) => s.id) || p.student_ids || [] }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.tr initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}>
                        <TableCell colSpan={7} className="p-0 border-0">
                          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="bg-[var(--bg-elevated)]/50 border-y border-[var(--border-default)] px-4 py-4 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                                  <span className="text-sm font-medium text-[var(--text-primary)]">关联课程 ({pc?.length || 0})</span>
                                </div>
                                <div className="space-y-2 max-h-40 overflow-y-auto">
                                  {pc?.length > 0 ? pc.map((c: any) => (
                                    <div key={c.id} className="flex items-center justify-between p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-default)]">
                                      <span className="text-sm text-[var(--text-primary)]">{c.title}</span>
                                      <Badge variant="outline" className="text-xs border-[var(--border-default)] text-[var(--text-muted)]">{c.type === 'theory' ? '理论' : c.type === 'video' ? '视频' : '实操'}</Badge>
                                    </div>
                                  )) : <p className="text-sm text-[var(--text-muted)]">暂无关联课程</p>}
                                </div>
                              </div>
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4 text-[var(--accent-secondary)]" />
                                  <span className="text-sm font-medium text-[var(--text-primary)]">学员列表 ({ps?.length || 0})</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                                  {ps?.length > 0 ? ps.map((s: any) => (
                                    <div key={s.id} className="flex items-center gap-2 p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-default)]">
                                      <div className="h-6 w-6 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center text-xs text-[var(--accent-primary)]">{s.name?.[0]}</div>
                                      <span className="text-sm text-[var(--text-primary)] truncate">{s.name}</span>
                                    </div>
                                  )) : <p className="text-sm text-[var(--text-muted)] col-span-2">暂无关联学员</p>}
                                </div>
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-2">
                                  <Target className="h-4 w-4 text-[var(--accent-tertiary)]" />
                                  <span className="text-xs text-[var(--text-secondary)]">计划完成度</span>
                                </div>
                                <span className="text-xs font-medium text-[var(--text-primary)]">{progress}%</span>
                              </div>
                              <Progress value={progress} className="h-2 w-full bg-[var(--bg-input)]" />
                              <div className="flex items-center gap-2 mt-2 text-xs text-[var(--text-muted)]">
                                <CalendarDays className="h-3 w-3" />
                                <span>{p.start_date} 至 {p.end_date}</span>
                              </div>
                            </div>
                          </motion.div>
                        </TableCell>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </>
              );
            })}
            {items.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader><DialogTitle>{editing ? '编辑计划' : '新建计划'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto">
            <Input placeholder="计划名称" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <div className="grid grid-cols-2 gap-2">
              <Input type="date" placeholder="开始日期" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="date" placeholder="结束日期" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            </div>
            <Input type="number" placeholder="学员数" value={form.student_count} onChange={(e) => setForm({ ...form, student_count: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="目标" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="active">进行中</SelectItem>
                <SelectItem value="draft">草稿</SelectItem>
                <SelectItem value="completed">已完成</SelectItem>
              </SelectContent>
            </Select>
            <div className="space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">关联课程（多选）</p>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                {courses.map((c) => (
                  <label key={c.id} className="flex items-center gap-1 text-xs text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-input)] px-2 py-1 rounded border border-[var(--border-default)]">
                    <input type="checkbox" checked={form.course_ids.includes(c.id)} onChange={(e) => {
                      const ids = e.target.checked ? [...form.course_ids, c.id] : form.course_ids.filter((id) => id !== c.id);
                      setForm({ ...form, course_ids: ids });
                    }} className="accent-[var(--accent-primary)]" />
                    {c.title}
                  </label>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">关联学员（多选）</p>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                {students.map((s) => (
                  <label key={s.id} className="flex items-center gap-1 text-xs text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-input)] px-2 py-1 rounded border border-[var(--border-default)]">
                    <input type="checkbox" checked={form.student_ids.includes(s.id)} onChange={(e) => {
                      const ids = e.target.checked ? [...form.student_ids, s.id] : form.student_ids.filter((id) => id !== s.id);
                      setForm({ ...form, student_ids: ids });
                    }} className="accent-[var(--accent-primary)]" />
                    {s.name}
                  </label>
                ))}
              </div>
              <p className="text-xs text-[var(--text-muted)]">已选择 {form.student_ids.length} 位学员</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleSubmit} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{detailPlan?.title}</span>
              <Button size="sm" variant="ghost" onClick={() => setDetailOpen(false)} className="h-6 w-6 p-0"><X className="h-4 w-4" /></Button>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto">
            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span>{detailPlan?.start_date} ~ {detailPlan?.end_date}</span>
              <Badge variant="outline" className={getStatusBadge(detailPlan?.status).className}>{getStatusBadge(detailPlan?.status).label}</Badge>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">目标</p>
              <p className="text-sm text-[var(--text-primary)]">{detailPlan?.goal || '无'}</p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-2">
                <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">关联课程 ({planCourses(detailPlan)?.length || 0})</p>
              </div>
              <div className="space-y-2">
                {planCourses(detailPlan)?.length > 0 ? planCourses(detailPlan).map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                    <span className="text-sm text-[var(--text-primary)]">{c.title}</span>
                    <Badge variant="outline" className="text-xs border-[var(--border-default)] text-[var(--text-muted)]">{c.type === 'theory' ? '理论' : c.type === 'video' ? '视频' : '实操'}</Badge>
                  </div>
                )) : <p className="text-sm text-[var(--text-muted)]">暂无关联课程</p>}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-4 w-4 text-[var(--accent-secondary)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">学员列表 ({planStudents(detailPlan)?.length || 0})</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {planStudents(detailPlan)?.length > 0 ? planStudents(detailPlan).map((s: any) => (
                  <div key={s.id} className="flex items-center gap-2 p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                    <div className="h-6 w-6 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center text-xs text-[var(--accent-primary)]">{s.name?.[0]}</div>
                    <span className="text-sm text-[var(--text-primary)] truncate">{s.name}</span>
                  </div>
                )) : <p className="text-sm text-[var(--text-muted)] col-span-2">暂无关联学员</p>}
              </div>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)] mb-1">计划进度</p>
              <div className="flex items-center gap-2">
                <Progress value={getPlanProgress(detailPlan)} className="h-2 w-full bg-[var(--bg-input)]" />
                <span className="text-xs text-[var(--text-secondary)]">{getPlanProgress(detailPlan)}%</span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
