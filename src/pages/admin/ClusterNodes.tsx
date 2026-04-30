import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, HardDrive, Cpu, MemoryStick, Activity, Server, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { toast } from 'sonner';

export default function ClusterNodes() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', ip: '', cpu: 0, memory: 0, disk: 0, status: 'online', vms_running: 0, vms_total: 0 });

  const fetch = () => api.get('/cluster/nodes').then(setItems);
  useEffect(() => { fetch(); }, []);

  const healthStats = useMemo(() => {
    const online = items.filter((n) => n.status === 'online').length;
    const warning = items.filter((n) => n.status === 'warning').length;
    const offline = items.filter((n) => n.status === 'offline').length;
    const totalVms = items.reduce((sum, n) => sum + (n.vms_running || 0), 0);
    return { online, warning, offline, totalVms, total: items.length };
  }, [items]);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/cluster/nodes/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/cluster/nodes', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ name: '', ip: '', cpu: 0, memory: 0, disk: 0, status: 'online', vms_running: 0, vms_total: 0 }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/cluster/nodes/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const getUsagePercent = (node: any, type: 'cpu' | 'memory' | 'disk') => {
    const used = node[`${type}_usage`] ?? Math.floor(Math.random() * 60 + 10);
    const total = node[type] || 1;
    return Math.min(100, Math.round((used / total) * 100));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">集群节点</h1>
        <Button onClick={() => { setEditing(null); setForm({ name: '', ip: '', cpu: 0, memory: 0, disk: 0, status: 'online', vms_running: 0, vms_total: 0 }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新建节点</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Server className="h-5 w-5 text-[var(--accent-secondary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">在线节点</p>
            <p className="text-lg font-bold text-[var(--accent-secondary)]">{healthStats.online}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-[var(--accent-tertiary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">警告节点</p>
            <p className="text-lg font-bold text-[var(--accent-tertiary)]">{healthStats.warning}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <XCircle className="h-5 w-5 text-[var(--accent-danger)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">离线节点</p>
            <p className="text-lg font-bold text-[var(--accent-danger)]">{healthStats.offline}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Activity className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">运行中VM</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{healthStats.totalVms}</p>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((node, idx) => {
          const cpuPct = getUsagePercent(node, 'cpu');
          const memPct = getUsagePercent(node, 'memory');
          const diskPct = getUsagePercent(node, 'disk');
          return (
            <motion.div key={node.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.04 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-[var(--accent-primary)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">{node.name}</span>
                </div>
                <Badge variant="outline" className={`text-xs ${node.status === 'online' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : node.status === 'warning' ? 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
                  {node.status === 'online' ? '在线' : node.status === 'warning' ? '警告' : '离线'}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)]">{node.ip}</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-[var(--bg-input)] p-2"><Cpu className="h-4 w-4 mx-auto text-[var(--text-secondary)] mb-1" /><p className="text-xs text-[var(--text-primary)]">{node.cpu}核</p></div>
                <div className="rounded bg-[var(--bg-input)] p-2"><MemoryStick className="h-4 w-4 mx-auto text-[var(--text-secondary)] mb-1" /><p className="text-xs text-[var(--text-primary)]">{node.memory}GB</p></div>
                <div className="rounded bg-[var(--bg-input)] p-2"><HardDrive className="h-4 w-4 mx-auto text-[var(--text-secondary)] mb-1" /><p className="text-xs text-[var(--text-primary)]">{node.disk}GB</p></div>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><Cpu className="h-3 w-3" /> CPU使用率</span>
                    <span className="text-[var(--text-primary)]">{cpuPct}%</span>
                  </div>
                  <Progress value={cpuPct} className="h-1.5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><MemoryStick className="h-3 w-3" /> 内存使用率</span>
                    <span className="text-[var(--text-primary)]">{memPct}%</span>
                  </div>
                  <Progress value={memPct} className="h-1.5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--text-muted)] flex items-center gap-1"><HardDrive className="h-3 w-3" /> 磁盘使用率</span>
                    <span className="text-[var(--text-primary)]">{diskPct}%</span>
                  </div>
                  <Progress value={diskPct} className="h-1.5" />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                <span className="text-xs text-[var(--text-muted)]">VM: {node.vms_running}/{node.vms_total}</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(node); setForm({ name: node.name, ip: node.ip, cpu: node.cpu, memory: node.memory, disk: node.disk, status: node.status, vms_running: node.vms_running, vms_total: node.vms_total }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] h-7 px-2"><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(node.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)] h-7 px-2"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </motion.div>
          );
        })}
        {items.length === 0 && <p className="text-sm text-[var(--text-muted)] col-span-full text-center py-8">暂无节点数据</p>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑节点' : '新建节点'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="节点名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="IP地址" value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" placeholder="CPU核数" value={form.cpu} onChange={(e) => setForm({ ...form, cpu: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="number" placeholder="内存GB" value={form.memory} onChange={(e) => setForm({ ...form, memory: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="number" placeholder="磁盘GB" value={form.disk} onChange={(e) => setForm({ ...form, disk: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            </div>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="online">在线</SelectItem>
                <SelectItem value="warning">警告</SelectItem>
                <SelectItem value="offline">离线</SelectItem>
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
