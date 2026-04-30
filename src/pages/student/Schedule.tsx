import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Clock, CalendarDays, ChevronLeft, ChevronRight, Timer, Sun } from 'lucide-react';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const typeMap: Record<string, string> = { course: '课程', exam: '考试', lab: '实验' };
const typeColorMap: Record<string, string> = {
  course: 'border-[var(--accent-primary)] text-[var(--accent-primary)]',
  exam: 'border-[var(--accent-danger)] text-[var(--accent-danger)]',
  lab: 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]',
};

function formatCountdown(ms: number) {
  if (ms <= 0) return '已开始';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function getWeekStart(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function StudentSchedule() {
  const [items, setItems] = useState<any[]>([]);
  const [view, setView] = useState<'list' | 'week'>('list');
  const [weekOffset, setWeekOffset] = useState(0);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    api.get('/schedules').then(setItems);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const weekStart = useMemo(() => addDays(getWeekStart(new Date()), weekOffset * 7), [weekOffset]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const todayItems = useMemo(() => {
    return items.filter((s) => isSameDay(new Date(s.start_time), now)).sort(
      (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
    );
  }, [items, now]);

  const nextItem = useMemo(() => {
    const future = items
      .filter((s) => new Date(s.start_time).getTime() > now.getTime())
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    return future[0] || null;
  }, [items, now]);

  const countdown = useMemo(() => {
    if (!nextItem) return null;
    return new Date(nextItem.start_time).getTime() - now.getTime();
  }, [nextItem, now]);

  const weekItems = useMemo(() => {
    return items.filter((s) => {
      const d = new Date(s.start_time);
      return d >= weekStart && d < addDays(weekStart, 7);
    }).sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  }, [items, weekStart]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">课程安排</h1>
        <Tabs value={view} onValueChange={(v) => setView(v as 'list' | 'week')}>
          <TabsList className="bg-[var(--bg-surface)] border border-[var(--border-default)]">
            <TabsTrigger value="list" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
              <CalendarDays className="h-4 w-4 mr-1" /> 列表
            </TabsTrigger>
            <TabsTrigger value="week" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
              <Sun className="h-4 w-4 mr-1" /> 周视图
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {nextItem && countdown != null && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] overflow-hidden relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-[var(--accent-primary)]" />
            <CardHeader className="pb-2">
              <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                <Timer className="h-4 w-4 text-[var(--accent-primary)]" /> 距离下一节课
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-[var(--text-primary)]">{nextItem.title}</p>
                <p className="text-sm text-[var(--text-secondary)]">{nextItem.course?.title || '-'}</p>
                <div className="flex items-center gap-4 mt-1 text-xs text-[var(--text-muted)]">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(nextItem.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(nextItem.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{nextItem.location || '-'}</span>
                </div>
              </div>
              <div className="text-3xl font-mono font-bold text-[var(--accent-primary)] tracking-wider">
                {formatCountdown(countdown)}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {view === 'list' ? (
          <motion.div key="list" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-3">
            {todayItems.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-medium text-[var(--accent-primary)] flex items-center gap-1">
                  <Sun className="h-4 w-4" /> 今日课程
                </h2>
                {todayItems.map((s) => (
                  <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--bg-surface)] p-4 flex items-start gap-4 shadow-sm">
                    <div className="flex-shrink-0 w-14 h-14 rounded-lg bg-[var(--bg-input)] flex flex-col items-center justify-center border border-[var(--border-default)]">
                      <span className="text-xs text-[var(--text-muted)]">{new Date(s.start_time).getMonth() + 1}月</span>
                      <span className="text-lg font-bold text-[var(--accent-primary)]">{new Date(s.start_time).getDate()}</span>
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--text-primary)]">{s.title}</span>
                        <Badge variant="outline" className={`text-xs ${typeColorMap[s.type] || 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>{typeMap[s.type] || s.type}</Badge>
                      </div>
                      <p className="text-xs text-[var(--text-muted)]">{s.course?.title || '-'}</p>
                      <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(s.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{s.location || '-'}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {items.filter((s) => !isSameDay(new Date(s.start_time), now)).sort(
                (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
              ).map((s) => (
                <motion.div key={s.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex items-start gap-4">
                  <div className="flex-shrink-0 w-14 h-14 rounded-lg bg-[var(--bg-input)] flex flex-col items-center justify-center border border-[var(--border-default)]">
                    <span className="text-xs text-[var(--text-muted)]">{new Date(s.start_time).getMonth() + 1}月</span>
                    <span className="text-lg font-bold text-[var(--accent-primary)]">{new Date(s.start_time).getDate()}</span>
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">{s.title}</span>
                      <Badge variant="outline" className={`text-xs ${typeColorMap[s.type] || 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>{typeMap[s.type] || s.type}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{s.course?.title || '-'}</p>
                    <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{new Date(s.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{s.location || '-'}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
              {items.length === 0 && <p className="text-center text-sm text-[var(--text-muted)] py-8">暂无安排</p>}
            </div>
          </motion.div>
        ) : (
          <motion.div key="week" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-3">
            <div className="flex items-center justify-between">
              <Button size="sm" variant="ghost" onClick={() => setWeekOffset((v) => v - 1)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-[var(--text-secondary)]">
                {weekStart.toLocaleDateString()} ~ {addDays(weekStart, 6).toLocaleDateString()}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setWeekOffset((v) => v + 1)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map((d) => {
                const isToday = isSameDay(d, now);
                const dayItems = weekItems.filter((s) => isSameDay(new Date(s.start_time), d));
                return (
                  <div key={d.toISOString()} className={`rounded-lg border p-2 min-h-[120px] ${isToday ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/5' : 'border-[var(--border-default)] bg-[var(--bg-surface)]'}`}>
                    <div className="text-center mb-2">
                      <p className={`text-xs ${isToday ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)]'}`}>{['一', '二', '三', '四', '五', '六', '日'][d.getDay() === 0 ? 6 : d.getDay() - 1]}</p>
                      <p className={`text-sm ${isToday ? 'text-[var(--accent-primary)] font-bold' : 'text-[var(--text-primary)]'}`}>{d.getDate()}</p>
                    </div>
                    <div className="space-y-1">
                      {dayItems.map((s) => (
                        <div key={s.id} className="text-[10px] truncate rounded px-1 py-0.5 bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)]">
                          {new Date(s.start_time).getHours()}:{new Date(s.start_time).getMinutes().toString().padStart(2, '0')} {s.title}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {weekItems.length === 0 && <p className="text-center text-sm text-[var(--text-muted)] py-8">本周暂无安排</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
