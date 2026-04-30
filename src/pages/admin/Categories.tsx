import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, FolderOpen, Layers, BookOpen, Tag } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';

export default function Categories() {
  const [items, setItems] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', type: 'course', description: '', sort: 0 });

  const fetch = () => {
    api.get('/categories').then(setItems);
    api.get('/courses').then(setCourses);
  };
  useEffect(() => { fetch(); }, []);

  const stats = useMemo(() => {
    const totalCourses = courses.length;
    const totalCats = items.length;
    const avg = totalCats > 0 ? Math.round((totalCourses / totalCats) * 10) / 10 : 0;
    const maxCat = items.reduce((max, c) => {
      const count = courses.filter((co) => co.category_id === c.id || co.category?.id === c.id).length;
      return count > max.count ? { name: c.name, count } : max;
    }, { name: '-', count: 0 });
    return { totalCats, totalCourses, avg, maxCat };
  }, [items, courses]);

  const catWithCount = useMemo(() => {
    return items.map((c) => ({
      ...c,
      courseCount: courses.filter((co) => co.category_id === c.id || co.category?.id === c.id).length,
    }));
  }, [items, courses]);

  const maxCount = useMemo(() => Math.max(1, ...catWithCount.map((c) => c.courseCount)), [catWithCount]);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/categories/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/categories', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ name: '', type: 'course', description: '', sort: 0 }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/categories/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">分类管理</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: '', type: 'course', description: '', sort: 0 }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新建分类</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Layers className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">分类总数</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.totalCats}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <BookOpen className="h-5 w-5 text-[var(--accent-secondary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">课程总数</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.totalCourses}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Tag className="h-5 w-5 text-[var(--accent-tertiary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">平均每分类课程</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.avg}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <FolderOpen className="h-5 w-5 text-[var(--accent-purple)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">最多课程分类</p>
            <p className="text-lg font-bold text-[var(--text-primary)] truncate max-w-[120px]">{stats.maxCat.name}</p>
          </div>
        </motion.div>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)]">名称</TableHead>
              <TableHead className="text-[var(--text-secondary)]">类型</TableHead>
              <TableHead className="text-[var(--text-secondary)]">描述</TableHead>
              <TableHead className="text-[var(--text-secondary)]">课程数量</TableHead>
              <TableHead className="text-[var(--text-secondary)]">排序</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {catWithCount.map((c) => (
              <TableRow key={c.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                <TableCell className="text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                  {c.name}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="text-xs border-[var(--accent-secondary)] text-[var(--accent-secondary)]">{c.type}</Badge>
                </TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{c.description || '-'}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 w-40">
                    <Progress value={(c.courseCount / maxCount) * 100} className="h-2 flex-1" />
                    <span className="text-xs text-[var(--text-muted)] w-8 text-right">{c.courseCount}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{c.sort}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(c); setForm({ name: c.name, type: c.type, description: c.description || '', sort: c.sort }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {catWithCount.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑分类' : '新建分类'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="类型" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="描述" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input type="number" placeholder="排序" value={form.sort} onChange={(e) => setForm({ ...form, sort: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleSubmit} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
