import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquareMore, Send, Search, User, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function QnA() {
  const [items, setItems] = useState<any[]>([]);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replying, setReplying] = useState<any>(null);
  const [replyText, setReplyText] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'replied'>('all');

  const fetch = () => api.get('/qna').then(setItems);
  useEffect(() => { fetch(); }, []);

  const handleReply = async () => {
    if (!replyText.trim()) return;
    try {
      await api.put(`/qna/${replying.id}/reply`, { reply: replyText });
      toast.success('回复成功');
      setReplyOpen(false);
      setReplyText('');
      fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const filtered = useMemo(() => {
    return items.filter((q) => {
      const matchStatus = statusFilter === 'all' || q.status === statusFilter;
      const matchSearch = !search ||
        (q.content || '').includes(search) ||
        (q.student?.name || '').includes(search) ||
        (q.student?.username || '').includes(search);
      return matchStatus && matchSearch;
    });
  }, [items, statusFilter, search]);

  const stats = useMemo(() => ({
    total: items.length,
    pending: items.filter((q) => q.status === 'pending').length,
    replied: items.filter((q) => q.status === 'replied').length,
  }), [items]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">答疑中心</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
          <div className="p-2 rounded-md bg-[var(--accent-primary)]/10"><MessageSquareMore className="h-5 w-5 text-[var(--accent-primary)]" /></div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">全部问题</p>
            <p className="text-xl font-bold text-[var(--text-primary)]">{stats.total}</p>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
          <div className="p-2 rounded-md bg-[var(--accent-tertiary)]/10"><AlertCircle className="h-5 w-5 text-[var(--accent-tertiary)]" /></div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">待回复</p>
            <p className="text-xl font-bold text-[var(--text-primary)]">{stats.pending}</p>
          </div>
        </div>
        <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
          <div className="p-2 rounded-md bg-[var(--accent-secondary)]/10"><CheckCircle2 className="h-5 w-5 text-[var(--accent-secondary)]" /></div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">已回复</p>
            <p className="text-xl font-bold text-[var(--text-primary)]">{stats.replied}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)} className="w-full sm:w-auto">
          <TabsList className="bg-[var(--bg-elevated)]">
            <TabsTrigger value="all" className="text-xs data-[state=active]:bg-[var(--accent-primary)] data-[state=active]:text-[var(--text-inverse)]">全部</TabsTrigger>
            <TabsTrigger value="pending" className="text-xs data-[state=active]:bg-[var(--accent-tertiary)] data-[state=active]:text-[var(--text-inverse)]">待回复</TabsTrigger>
            <TabsTrigger value="replied" className="text-xs data-[state=active]:bg-[var(--accent-secondary)] data-[state=active]:text-[var(--text-inverse)]">已回复</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索学员或问题内容" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]" />
        </div>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filtered.map((q) => (
            <motion.div
              key={q.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center text-sm text-[var(--accent-primary)] font-medium">
                    {q.student?.name?.[0] || '?'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">{q.student?.name || '未知学员'}</span>
                      <span className="text-xs text-[var(--text-muted)]">@{q.student?.username || '-'}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <Clock className="h-3 w-3" />
                      {new Date(q.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className={`text-xs ${q.status === 'replied' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]'}`}>
                  {q.status === 'replied' ? '已回复' : '待回复'}
                </Badge>
              </div>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">{q.content}</p>
              {q.reply && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="p-3 rounded bg-[var(--bg-input)] border-l-2 border-[var(--accent-primary)]">
                  <div className="flex items-center gap-2 mb-1">
                    <User className="h-3 w-3 text-[var(--text-muted)]" />
                    <p className="text-xs text-[var(--text-muted)]">回复 · {q.replied_at ? new Date(q.replied_at).toLocaleString() : ''}</p>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">{q.reply}</p>
                </motion.div>
              )}
              {q.status === 'pending' && (
                <Button size="sm" onClick={() => { setReplying(q); setReplyOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">
                  <Send className="h-4 w-4 mr-1" /> 回复
                </Button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        {filtered.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-[var(--text-muted)] py-12 border border-dashed border-[var(--border-default)] rounded-lg bg-[var(--bg-surface)]">
            未找到匹配的答疑
          </motion.div>
        )}
      </div>

      <Dialog open={replyOpen} onOpenChange={setReplyOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>回复问题</DialogTitle></DialogHeader>
          <div className="py-2 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="h-6 w-6 rounded-full bg-[var(--accent-primary)]/10 flex items-center justify-center text-xs text-[var(--accent-primary)]">{replying?.student?.name?.[0]}</div>
              <span className="text-sm font-medium text-[var(--text-primary)]">{replying?.student?.name}</span>
            </div>
            <div className="p-3 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
              <p className="text-xs text-[var(--text-muted)] mb-1">问题</p>
              <p className="text-sm text-[var(--text-primary)]">{replying?.content}</p>
            </div>
            <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="输入回复内容" className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] min-h-[100px]" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setReplyOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleReply} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">发送</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
