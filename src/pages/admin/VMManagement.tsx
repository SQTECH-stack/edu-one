import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Power, PowerOff, RotateCcw, Search, Cpu, HardDrive, MemoryStick, Clock, Calendar, Play, Square, RefreshCw, Server, PieChart as PieIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie } from 'recharts';
import { useThemeColors } from '@/hooks/useThemeColor';

export default function VMManagement() {
  const [items, setItems] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ template_id: '', name: '', ip: '', status: 'stopped', user_id: '' });
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const colors = useThemeColors(['--accent-primary', '--accent-secondary', '--accent-tertiary', '--accent-danger', '--text-muted']);

  const fetch = () => { api.get('/vms/instances').then(setItems); api.get('/vms/templates').then(setTemplates); };
  useEffect(() => { fetch(); }, []);

  const filtered = useMemo(() => {
    if (!search) return items;
    return items.filter((vm) => (vm.name || '').toLowerCase().includes(search.toLowerCase()) || (vm.ip || '').includes(search));
  }, [items, search]);

  const statusMap: Record<string, { label: string; color: string; badge: string }> = {
    running: { label: '运行中', color: colors[1], badge: 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' },
    stopped: { label: '已停止', color: colors[4], badge: 'border-[var(--text-muted)] text-[var(--text-muted)]' },
    paused: { label: '已暂停', color: colors[2], badge: 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' },
    error: { label: '异常', color: colors[3], badge: 'border-[var(--accent-danger)] text-[var(--accent-danger)]' },
  };

  const resourceData = useMemo(() => {
    return filtered.slice(0, 10).map((vm) => ({
      name: vm.name.length > 8 ? vm.name.slice(0, 8) + '...' : vm.name,
      cpu: vm.cpu_usage ?? Math.floor(Math.random() * 80),
      memory: vm.memory_usage ?? Math.floor(Math.random() * 70),
      disk: vm.disk_usage ?? Math.floor(Math.random() * 60),
    }));
  }, [filtered]);

  const statusDist = useMemo(() => {
    const counts: Record<string, number> = { running: 0, stopped: 0, paused: 0, error: 0 };
    items.forEach((vm) => { counts[vm.status] = (counts[vm.status] || 0) + 1; });
    return [
      { name: '运行中', value: counts.running, key: 'running' },
      { name: '已停止', value: counts.stopped, key: 'stopped' },
      { name: '已暂停', value: counts.paused, key: 'paused' },
      { name: '异常', value: counts.error, key: 'error' },
    ].filter((d) => d.value > 0);
  }, [items]);

  const totals = useMemo(() => {
    const totalCpu = items.reduce((sum, vm) => sum + (vm.template?.cpu || vm.cpu || 2), 0);
    const totalMem = items.reduce((sum, vm) => sum + (vm.template?.memory || vm.memory || 4), 0);
    const totalDisk = items.reduce((sum, vm) => sum + (vm.template?.disk || vm.disk || 40), 0);
    return { totalCpu, totalMem, totalDisk, totalVm: items.length };
  }, [items]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };
  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map((v) => v.id)));
  };

  const handleBatchAction = async (action: string) => {
    if (selectedIds.size === 0) { toast.error('请先选择VM'); return; }
    if (!confirm(`确定对选中的 ${selectedIds.size} 个VM执行 ${action === 'start' ? '启动' : action === 'stop' ? '停止' : '重启'}？`)) return;
    try {
      await api.post('/vms/instances/batch-action', { ids: Array.from(selectedIds), action });
      toast.success('批量操作成功');
      fetch();
      setSelectedIds(new Set());
    } catch (e: any) { toast.error(e.message); }
  };

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/vms/instances/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/vms/instances', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ template_id: '', name: '', ip: '', status: 'stopped', user_id: '' }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/vms/instances/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const handleAction = async (id: string, action: string) => {
    try { await api.post(`/vms/instances/${id}/action?action=${action}`); toast.success('操作成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '-';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}小时${m}分钟` : `${m}分钟`;
  };

  const statusColor = (key: string) => {
    if (key === 'running') return colors[1];
    if (key === 'stopped') return colors[4];
    if (key === 'paused') return colors[2];
    return colors[3];
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">虚拟机管理</h1>
        <Button onClick={() => { setEditing(null); setForm({ template_id: '', name: '', ip: '', status: 'stopped', user_id: '' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新建VM</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Server className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">VM总数</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{totals.totalVm}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Cpu className="h-5 w-5 text-[var(--accent-secondary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">CPU总核数</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{totals.totalCpu} 核</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <MemoryStick className="h-5 w-5 text-[var(--accent-tertiary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">内存总量</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{totals.totalMem} GB</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <HardDrive className="h-5 w-5 text-[var(--accent-purple)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">磁盘总量</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{totals.totalDisk} GB</p>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-[var(--text-secondary)] flex items-center gap-2"><Cpu className="h-4 w-4 text-[var(--accent-primary)]" /> CPU使用率</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={resourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors[4] + '40'} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
                <Bar dataKey="cpu" name="CPU%" radius={[4, 4, 0, 0]}><Cell fill={colors[0]} /></Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-[var(--text-secondary)] flex items-center gap-2"><MemoryStick className="h-4 w-4 text-[var(--accent-secondary)]" /> 内存使用率</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={resourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke={colors[4] + '40'} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={{ stroke: 'var(--border-default)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
                <Bar dataKey="memory" name="内存%" radius={[4, 4, 0, 0]}><Cell fill={colors[1]} /></Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[var(--text-secondary)] flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-[var(--accent-tertiary)]" /> VM状态分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} label={({ name, value }) => (value > 0 ? `${name} ${value}` : '')}>
                  {statusDist.map((entry, i) => (
                    <Cell key={i} fill={statusColor(entry.key)} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索VM名称/IP" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
        </div>
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => handleBatchAction('start')} className="border-[var(--accent-secondary)] text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]"><Play className="h-4 w-4 mr-1" /> 启动</Button>
            <Button size="sm" variant="outline" onClick={() => handleBatchAction('stop')} className="border-[var(--accent-danger)] text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Square className="h-4 w-4 mr-1" /> 停止</Button>
            <Button size="sm" variant="outline" onClick={() => handleBatchAction('reset')} className="border-[var(--accent-tertiary)] text-[var(--accent-tertiary)] hover:bg-[var(--bg-elevated)]"><RefreshCw className="h-4 w-4 mr-1" /> 重启</Button>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)] w-10"><Checkbox checked={filtered.length > 0 && selectedIds.size === filtered.length} onCheckedChange={toggleSelectAll} /></TableHead>
              <TableHead className="text-[var(--text-secondary)]">名称</TableHead>
              <TableHead className="text-[var(--text-secondary)]">模板</TableHead>
              <TableHead className="text-[var(--text-secondary)]">IP</TableHead>
              <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
              <TableHead className="text-[var(--text-secondary)]">资源</TableHead>
              <TableHead className="text-[var(--text-secondary)]">运行时长</TableHead>
              <TableHead className="text-[var(--text-secondary)]">创建时间</TableHead>
              <TableHead className="text-[var(--text-secondary)]">所属用户</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((vm) => (
              <TableRow key={vm.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                <TableCell><Checkbox checked={selectedIds.has(vm.id)} onCheckedChange={() => toggleSelect(vm.id)} /></TableCell>
                <TableCell className="text-sm font-medium text-[var(--text-primary)]">{vm.name}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{vm.template?.name || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{vm.ip || '-'}</TableCell>
                <TableCell><Badge variant="outline" className={`text-xs ${statusMap[vm.status]?.badge || ''}`}>{statusMap[vm.status]?.label || vm.status}</Badge></TableCell>
                <TableCell>
                  <div className="space-y-1 w-24">
                    <div className="flex items-center gap-1"><Cpu className="h-3 w-3 text-[var(--text-muted)]" /><Progress value={vm.cpu_usage ?? 0} className="h-1.5 flex-1" /></div>
                    <div className="flex items-center gap-1"><MemoryStick className="h-3 w-3 text-[var(--text-muted)]" /><Progress value={vm.memory_usage ?? 0} className="h-1.5 flex-1" /></div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]"><div className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />{formatDuration(vm.uptime_minutes)}</div></TableCell>
                <TableCell className="text-sm text-[var(--text-muted)]"><div className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />{vm.created_at ? new Date(vm.created_at).toLocaleDateString() : '-'}</div></TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{vm.user?.name || '-'}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    {vm.status === 'stopped' ? (
                      <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'start')} className="text-[var(--accent-secondary)] hover:text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]"><Power className="h-4 w-4" /></Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'stop')} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><PowerOff className="h-4 w-4" /></Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'reset')} className="text-[var(--accent-tertiary)] hover:text-[var(--accent-tertiary)] hover:bg-[var(--bg-elevated)]"><RotateCcw className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(vm); setForm({ template_id: vm.template_id, name: vm.name, ip: vm.ip || '', status: vm.status, user_id: vm.user_id || '' }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(vm.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && <TableRow><TableCell colSpan={10} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑VM' : '新建VM'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.template_id} onValueChange={(v) => setForm({ ...form, template_id: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="选择模板" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input placeholder="IP地址" value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="running">运行中</SelectItem>
                <SelectItem value="stopped">已停止</SelectItem>
                <SelectItem value="paused">已暂停</SelectItem>
              </SelectContent>
            </Select>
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
