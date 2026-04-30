import { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Search, Image, FileText, Download, Users, BookOpen, Upload, FolderOpen, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { toast } from 'sonner';

export default function CourseTrainingAdmin() {
  const [items, setItems] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ title: '', type: 'theory', category_id: '', description: '', duration: 0, status: 'published' });
  const [resourceCourse, setResourceCourse] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetch = () => {
    const params = new URLSearchParams();
    if (search) params.append('keyword', search);
    if (catFilter) params.append('category_id', catFilter);
    api.get(`/courses?${params.toString()}`).then(setItems);
  };
  useEffect(() => { fetch(); api.get('/categories').then(setCats); }, [search, catFilter]);

  const catStats = useMemo(() => {
    return cats.map((c) => ({
      ...c,
      count: items.filter((i) => i.category_id === c.id || i.category?.id === c.id).length,
    }));
  }, [cats, items]);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/courses/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/courses', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ title: '', type: 'theory', category_id: '', description: '', duration: 0, status: 'published' }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/courses/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !resourceCourse) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.upload(`/courses/${resourceCourse.id}/resources`, formData);
      toast.success('上传成功');
      const updated = { ...resourceCourse, resources: [...(resourceCourse.resources || []), { name: file.name, size: file.size, filename: file.name }] };
      setResourceCourse(updated);
      setItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (e: any) { toast.error(e.message); }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const typeLabel = (t: string) => t === 'theory' ? '理论' : t === 'video' ? '视频' : '实操';
  const typeColor = (t: string) => t === 'theory' ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : t === 'video' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]';

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">课程管理</h1>
        <Button onClick={() => { setEditing(null); setForm({ title: '', type: 'theory', category_id: '', description: '', duration: 0, status: 'published' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新建课程</Button>
      </div>

      {catStats.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {catStats.map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <div
                className={`rounded-lg border p-3 cursor-pointer transition-colors ${catFilter === c.id ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]' : 'border-[var(--border-default)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/50'}`}
                onClick={() => setCatFilter(catFilter === c.id ? '' : c.id)}
              >
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)] truncate">{c.name}</span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">{c.count} 门课程</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索课程名称" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
        </div>
        {catFilter && (
          <Badge variant="outline" className="border-[var(--accent-primary)] text-[var(--accent-primary)] gap-1">
            {cats.find((c) => c.id === catFilter)?.name}
            <X className="h-3 w-3 cursor-pointer" onClick={() => setCatFilter('')} />
          </Badge>
        )}
        <div className="ml-auto text-sm text-[var(--text-muted)]">共 {items.length} 门课程</div>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)]">课程</TableHead>
              <TableHead className="text-[var(--text-secondary)]">类型</TableHead>
              <TableHead className="text-[var(--text-secondary)]">分类</TableHead>
              <TableHead className="text-[var(--text-secondary)]">时长</TableHead>
              <TableHead className="text-[var(--text-secondary)]">学习人数</TableHead>
              <TableHead className="text-[var(--text-secondary)]">完成率</TableHead>
              <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((c) => (
              <TableRow key={c.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center shrink-0 overflow-hidden">
                      {c.cover_url ? <img src={c.cover_url} alt="" className="w-full h-full object-cover" /> : <Image className="h-5 w-5 text-[var(--text-muted)]" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{c.title}</p>
                      <p className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">{c.description || '-'}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${typeColor(c.type)}`}>{typeLabel(c.type)}</Badge>
                </TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{c.category?.name || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{c.duration}分钟</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                    <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {c.student_count ?? 0}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2 w-32">
                    <Progress value={c.completion_rate ?? 0} className="h-2 flex-1" />
                    <span className="text-xs text-[var(--text-muted)] w-10 text-right">{c.completion_rate ?? 0}%</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${c.status === 'published' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : c.status === 'draft' ? 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' : 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>
                    {c.status === 'published' ? '已发布' : c.status === 'draft' ? '草稿' : '已归档'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setResourceCourse(c)} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]" title="资源"><FileText className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(c); setForm({ title: c.title, type: c.type, category_id: c.category_id || '', description: c.description || '', duration: c.duration, status: c.status }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader><DialogTitle>{editing ? '编辑课程' : '新建课程'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="课程名称" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="类型" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="theory">理论</SelectItem>
                <SelectItem value="video">视频</SelectItem>
                <SelectItem value="practical">实操</SelectItem>
              </SelectContent>
            </Select>
            <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="分类" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input placeholder="描述" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input type="number" placeholder="时长(分钟)" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="published">已发布</SelectItem>
                <SelectItem value="draft">草稿</SelectItem>
                <SelectItem value="archived">已归档</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleSubmit} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resourceCourse} onOpenChange={() => setResourceCourse(null)}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" />
              {resourceCourse?.title} - 资源文件
            </DialogTitle>
          </DialogHeader>
          <AnimatePresence>
            {resourceCourse && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3 max-h-[60vh] overflow-auto">
                <div className="flex items-center gap-2">
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileUpload} />
                  <Button size="sm" onClick={() => fileInputRef.current?.click()} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90">
                    <Upload className="h-4 w-4 mr-1" /> 上传资源
                  </Button>
                  <span className="text-xs text-[var(--text-muted)]">支持文档、视频等格式</span>
                </div>
                {(resourceCourse.resources || []).length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] text-center py-4">暂无资源文件</p>
                ) : (
                  (resourceCourse.resources || []).map((res: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded border border-[var(--border-default)] bg-[var(--bg-elevated)]">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
                        <span className="text-sm text-[var(--text-primary)] truncate">{res.name || res.filename || '未命名文件'}</span>
                        <span className="text-xs text-[var(--text-muted)] shrink-0">{res.size ? `(${(res.size / 1024 / 1024).toFixed(2)} MB)` : ''}</span>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => { if (res.url) window.open(res.url, '_blank'); else toast.info('无可下载链接'); }} className="text-[var(--accent-primary)] hover:bg-[var(--bg-surface)] shrink-0">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
