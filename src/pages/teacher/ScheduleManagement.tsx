import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Calendar as CalendarIcon, List, AlertTriangle, Clock, MapPin, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface ScheduleItem {
  id: string;
  title: string;
  course_id: string;
  plan_id?: string;
  start_time: string;
  end_time: string;
  location: string;
  type: 'course' | 'exam' | 'lab';
  course?: { title: string };
}

export default function ScheduleManagement() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [showConflictDetail, setShowConflictDetail] = useState(false);
  const [form, setForm] = useState({ title: '', course_id: '', plan_id: '', start_time: '', end_time: '', location: '', type: 'course' });

  const fetch = () => { api.get('/schedules').then((d) => setItems(d)); api.get('/courses').then(setCourses); };
  useEffect(() => { fetch(); }, []);

  const handleSubmit = async () => {
    try {
      const body = { ...form, start_time: new Date(form.start_time).toISOString(), end_time: new Date(form.end_time).toISOString() };
      if (editing) { await api.put(`/schedules/${editing.id}`, body); toast.success('更新成功'); }
      else { await api.post('/schedules', body); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ title: '', course_id: '', plan_id: '', start_time: '', end_time: '', location: '', type: 'course' }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/schedules/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const conflicts = useMemo(() => {
    const list: { item: ScheduleItem; conflicts: ScheduleItem[] }[] = [];
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const aStart = new Date(a.start_time).getTime();
      const aEnd = new Date(a.end_time).getTime();
      const c = [];
      for (let j = 0; j < items.length; j++) {
        if (i === j) continue;
        const b = items[j];
        const bStart = new Date(b.start_time).getTime();
        const bEnd = new Date(b.end_time).getTime();
        if (aStart < bEnd && aEnd > bStart) {
          c.push(b);
        }
      }
      if (c.length > 0) list.push({ item: a, conflicts: c });
    }
    return list;
  }, [items]);

  const hasConflict = (id: string) => conflicts.some((c) => c.item.id === id);

  const getTypeLabel = (type: string) => {
    if (type === 'course') return '课程';
    if (type === 'exam') return '考试';
    return '实验';
  };

  const getTypeBadge = (type: string) => {
    if (type === 'course') return 'border-[var(--accent-primary)] text-[var(--accent-primary)]';
    if (type === 'exam') return 'border-[var(--accent-danger)] text-[var(--accent-danger)]';
    return 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]';
  };

  const getTypeBg = (type: string) => {
    if (type === 'course') return 'bg-[var(--accent-primary)]/10';
    if (type === 'exam') return 'bg-[var(--accent-danger)]/10';
    return 'bg-[var(--accent-tertiary)]/10';
  };

  // Calendar helpers
  const [calendarDate, setCalendarDate] = useState(new Date());
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startOffset = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const calendarItems = useMemo(() => {
    const map: Record<string, ScheduleItem[]> = {};
    items.forEach((item) => {
      const d = new Date(item.start_time);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    return map;
  }, [items]);

  const prevMonth = () => setCalendarDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCalendarDate(new Date(year, month + 1, 1));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">课程安排</h1>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-[var(--border-default)] overflow-hidden">
            <Button size="sm" variant={viewMode === 'list' ? 'default' : 'ghost'} onClick={() => setViewMode('list')} className={viewMode === 'list' ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-none' : 'rounded-none text-[var(--text-secondary)]'}>
              <List className="h-4 w-4 mr-1" /> 列表
            </Button>
            <Button size="sm" variant={viewMode === 'calendar' ? 'default' : 'ghost'} onClick={() => setViewMode('calendar')} className={viewMode === 'calendar' ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] rounded-none' : 'rounded-none text-[var(--text-secondary)]'}>
              <CalendarIcon className="h-4 w-4 mr-1" /> 日历
            </Button>
          </div>
          <Button onClick={() => { setEditing(null); setForm({ title: '', course_id: '', plan_id: '', start_time: '', end_time: '', location: '', type: 'course' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新建安排</Button>
        </div>
      </div>

      <AnimatePresence>
        {conflicts.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="rounded-lg border border-[var(--accent-danger)]/30 bg-[var(--accent-danger)]/5 p-3 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--accent-danger)] mt-0.5 shrink-0" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--accent-danger)]">检测到 {conflicts.length} 个时间安排冲突</p>
                <Button size="sm" variant="ghost" className="h-6 text-xs text-[var(--accent-danger)]" onClick={() => setShowConflictDetail(!showConflictDetail)}>
                  {showConflictDetail ? '收起' : '查看详情'}
                </Button>
              </div>
              <p className="text-xs text-[var(--text-muted)]">以下安排的时间段存在重叠，请检查并调整</p>
              <AnimatePresence>
                {showConflictDetail && (
                  <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="mt-2 space-y-2">
                    {conflicts.map((c) => (
                      <div key={c.item.id} className="rounded border border-[var(--accent-danger)]/20 bg-[var(--bg-surface)] p-2 text-xs">
                        <p className="text-[var(--text-primary)] font-medium">{c.item.title} <span className="text-[var(--text-muted)] font-normal">与以下安排冲突：</span></p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {c.conflicts.map((cc) => (
                            <Badge key={cc.id} variant="outline" className="text-[10px] border-[var(--accent-danger)]/40 text-[var(--accent-danger)]">
                              {cc.title}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {viewMode === 'list' ? (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
          <Table>
            <TableHeader>
              <TableRow className="border-[var(--border-default)] hover:bg-transparent">
                <TableHead className="text-[var(--text-secondary)]">标题</TableHead>
                <TableHead className="text-[var(--text-secondary)]">课程</TableHead>
                <TableHead className="text-[var(--text-secondary)]">时间</TableHead>
                <TableHead className="text-[var(--text-secondary)]">地点</TableHead>
                <TableHead className="text-[var(--text-secondary)]">类型</TableHead>
                <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((s) => (
                <TableRow key={s.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                  <TableCell className="text-sm font-medium text-[var(--text-primary)]">
                    <div className="flex items-center gap-2">
                      {s.title}
                      {hasConflict(s.id) && <span title="时间冲突"><AlertTriangle className="h-3.5 w-3.5 text-[var(--accent-danger)]" /></span>}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">{s.course?.title || '-'}</TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[var(--text-muted)]" />
                      {new Date(s.start_time).toLocaleString()} ~ {new Date(s.end_time).toLocaleTimeString()}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[var(--text-muted)]" />
                      {s.location || '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${getTypeBadge(s.type)}`}>{getTypeLabel(s.type)}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setForm({ title: s.title, course_id: s.course_id || '', plan_id: s.plan_id || '', start_time: s.start_time.slice(0, 16), end_time: s.end_time.slice(0, 16), location: s.location || '', type: s.type }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(s.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {items.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-[var(--text-primary)]">{year}年 {month + 1}月</h2>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={prevMonth} className="text-[var(--text-secondary)]">上月</Button>
              <Button size="sm" variant="ghost" onClick={nextMonth} className="text-[var(--text-secondary)]">下月</Button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
              <div key={d} className="text-center text-xs font-medium text-[var(--text-muted)] py-2">{d}</div>
            ))}
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[90px] rounded border border-transparent" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayItems = calendarItems[key] || [];
              const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();
              return (
                <div key={day} className={`min-h-[90px] rounded border p-1 transition-colors ${isToday ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5' : 'border-[var(--border-default)] hover:bg-[var(--bg-elevated)]'}`}>
                  <div className={`text-xs font-medium mb-1 ${isToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`}>{day}</div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((item) => (
                      <div key={item.id} className={`text-[10px] truncate px-1 py-0.5 rounded border cursor-pointer hover:opacity-80 ${getTypeBg(item.type)} border-[var(--border-default)] text-[var(--text-primary)]`} onClick={() => { setEditing(item); setForm({ title: item.title, course_id: item.course_id || '', plan_id: item.plan_id || '', start_time: item.start_time.slice(0, 16), end_time: item.end_time.slice(0, 16), location: item.location || '', type: item.type }); setOpen(true); }}>
                        {item.title}
                      </div>
                    ))}
                    {dayItems.length > 3 && (
                      <div className="text-[10px] text-[var(--text-muted)] px-1 flex items-center gap-0.5">
                        <Info className="h-3 w-3" />+{dayItems.length - 3} 更多
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑安排' : '新建安排'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="标题" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.course_id} onValueChange={(v) => setForm({ ...form, course_id: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="选择课程" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">{courses.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}</SelectContent>
            </Select>
            <div className="grid grid-cols-2 gap-2">
              <Input type="datetime-local" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="datetime-local" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            </div>
            <Input placeholder="地点" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="类型" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="course">课程</SelectItem>
                <SelectItem value="exam">考试</SelectItem>
                <SelectItem value="lab">实验</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleSubmit} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
