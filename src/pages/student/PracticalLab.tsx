import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Power, PowerOff, RotateCcw, Plus, Trash2, Terminal, Activity, Cpu, HardDrive, Clock, FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const statusMap: Record<string, { label: string; color: string }> = {
  running: { label: '运行中', color: 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' },
  stopped: { label: '已停止', color: 'border-[var(--text-muted)] text-[var(--text-muted)]' },
  paused: { label: '已暂停', color: 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' },
  error: { label: '异常', color: 'border-[var(--accent-danger)] text-[var(--accent-danger)]' },
};

function generateMockMetrics(vmId: string, status: string) {
  if (status !== 'running') return { cpu: 0, memory: 0, disk: 0 };
  const base = vmId.charCodeAt(0) % 30;
  return {
    cpu: Math.min(100, base + Math.floor(Math.random() * 40)),
    memory: Math.min(100, base + 10 + Math.floor(Math.random() * 30)),
    disk: Math.min(100, 20 + Math.floor(Math.random() * 50)),
  };
}

export default function PracticalLab() {
  const [vms, setVMs] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ template_id: '', name: '' });
  const [metrics, setMetrics] = useState<Record<string, { cpu: number; memory: number; disk: number }>>({});
  const [logs, setLogs] = useState<any[]>([]);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [selectedVm, setSelectedVm] = useState<any>(null);

  const fetch = () => {
    api.get('/vms/instances').then(setVMs);
    api.get('/vms/templates').then(setTemplates);
  };

  useEffect(() => { fetch(); }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics((prev) => {
        const next = { ...prev };
        vms.forEach((vm) => {
          next[vm.id] = generateMockMetrics(vm.id, vm.status);
        });
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [vms]);

  useEffect(() => {
    const mockLogs = [
      { id: '1', action: '创建虚拟机', target: 'Kali-Lab-01', timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), level: 'info' as const },
      { id: '2', action: '启动虚拟机', target: 'Kali-Lab-01', timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(), level: 'info' as const },
      { id: '3', action: '连接终端', target: 'Kali-Lab-01', timestamp: new Date(Date.now() - 1000 * 60 * 20).toISOString(), level: 'info' as const },
      { id: '4', action: '执行命令', target: 'nmap -sV 192.168.1.0/24', timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(), level: 'warning' as const },
      { id: '5', action: '暂停虚拟机', target: 'Ubuntu-Dev', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString(), level: 'info' as const },
      { id: '6', action: '重置虚拟机', target: 'Kali-Lab-01', timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(), level: 'error' as const },
    ];
    setLogs(mockLogs);
  }, []);

  const handleCreate = async () => {
    try {
      await api.post('/vms/instances', { ...form, ip: '', status: 'stopped', user_id: '' });
      toast.success('创建成功');
      setOpen(false);
      setForm({ template_id: '', name: '' });
      fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleAction = async (id: string, action: string) => {
    try {
      await api.post(`/vms/instances/${id}/action?action=${action}`);
      toast.success('操作成功');
      fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/vms/instances/${id}`); toast.success('删除成功'); fetch(); }
    catch (e: any) { toast.error(e.message); }
  };

  const openTerminal = (vm: any) => {
    if (vm.status !== 'running') {
      toast.warning('虚拟机未运行，无法连接终端');
      return;
    }
    setSelectedVm(vm);
    setTerminalOpen(true);
  };

  const runningCount = useMemo(() => vms.filter((v) => v.status === 'running').length, [vms]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">实战演练</h1>
        <Button onClick={() => { setForm({ template_id: '', name: '' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90"><Plus className="h-4 w-4 mr-1" /> 新建环境</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <Monitor className="h-5 w-5 text-[var(--accent-primary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{vms.length}</p>
              <p className="text-xs text-[var(--text-muted)]">虚拟机总数</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <Activity className="h-5 w-5 text-[var(--accent-secondary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{runningCount}</p>
              <p className="text-xs text-[var(--text-muted)]">运行中</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <Cpu className="h-5 w-5 text-[var(--accent-tertiary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{templates.length}</p>
              <p className="text-xs text-[var(--text-muted)]">可用模板</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <HardDrive className="h-5 w-5 text-[var(--accent-purple)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{vms.filter((v) => v.status === 'stopped').length}</p>
              <p className="text-xs text-[var(--text-muted)]">已停止</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <Tabs defaultValue="vms" className="space-y-4">
        <TabsList className="bg-[var(--bg-surface)] border border-[var(--border-default)]">
          <TabsTrigger value="vms" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <Monitor className="h-4 w-4 mr-1" /> 虚拟机
          </TabsTrigger>
          <TabsTrigger value="logs" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <FileText className="h-4 w-4 mr-1" /> 实验记录
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vms" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vms.map((vm) => (
              <motion.div key={vm.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Monitor className="h-5 w-5 text-[var(--accent-primary)]" />
                    <span className="text-sm font-medium text-[var(--text-primary)]">{vm.name}</span>
                  </div>
                  <Badge variant="outline" className={`text-xs ${statusMap[vm.status]?.color || ''}`}>{statusMap[vm.status]?.label || vm.status}</Badge>
                </div>
                <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                  <p>模板: {vm.template?.name || '-'}</p>
                  <p>系统: {vm.template?.os || '-'}</p>
                  <p>IP: {vm.ip || '-'}</p>
                  <p>配置: {vm.template?.cpu}核 / {vm.template?.memory}MB / {vm.template?.disk}GB</p>
                </div>

                {vm.status === 'running' && metrics[vm.id] && (
                  <div className="space-y-2 pt-1">
                    <div>
                      <div className="flex justify-between text-[10px] text-[var(--text-muted)] mb-0.5">
                        <span className="flex items-center gap-1"><Cpu className="h-3 w-3" /> CPU</span>
                        <span>{metrics[vm.id].cpu}%</span>
                      </div>
                      <Progress value={metrics[vm.id].cpu} className="h-1.5 bg-[var(--bg-input)]" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-[var(--text-muted)] mb-0.5">
                        <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> 内存</span>
                        <span>{metrics[vm.id].memory}%</span>
                      </div>
                      <Progress value={metrics[vm.id].memory} className="h-1.5 bg-[var(--bg-input)]" />
                    </div>
                  </div>
                )}

                <div className="flex gap-1 pt-1">
                  {vm.status === 'stopped' ? (
                    <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'start')} className="text-[var(--accent-secondary)] hover:text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)] flex-1"><Power className="h-4 w-4 mr-1" /> 启动</Button>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'stop')} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)] flex-1"><PowerOff className="h-4 w-4 mr-1" /> 停止</Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => handleAction(vm.id, 'reset')} className="text-[var(--accent-tertiary)] hover:text-[var(--accent-tertiary)] hover:bg-[var(--bg-elevated)]"><RotateCcw className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(vm.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => openTerminal(vm)} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Terminal className="h-4 w-4" /></Button>
                </div>
              </motion.div>
            ))}
            {vms.length === 0 && <p className="text-sm text-[var(--text-muted)] col-span-full text-center py-8">暂无虚拟机</p>}
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--accent-primary)]" /> 实验操作日志
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <AnimatePresence>
                  {logs.map((log) => (
                    <motion.div key={log.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center justify-between p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-default)]">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${log.level === 'error' ? 'bg-[var(--accent-danger)]' : log.level === 'warning' ? 'bg-[var(--accent-tertiary)]' : 'bg-[var(--accent-secondary)]'}`} />
                        <div className="min-w-0">
                          <p className="text-sm text-[var(--text-primary)] truncate">{log.action}</p>
                          <p className="text-xs text-[var(--text-muted)]">{log.target}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-[var(--text-muted)] flex-shrink-0">
                        <Clock className="h-3 w-3" />
                        {new Date(log.timestamp).toLocaleString()}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {logs.length === 0 && <p className="text-center text-sm text-[var(--text-muted)] py-8">暂无实验记录</p>}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>新建环境</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="环境名称" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Select value={form.template_id} onValueChange={(v) => setForm({ ...form, template_id: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="选择模板" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">{templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name} ({t.os})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleCreate} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90">创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={terminalOpen} onOpenChange={setTerminalOpen}>
        <DialogContent className="bg-[var(--bg-base)] border-[var(--border-default)] text-[var(--text-primary)] max-w-3xl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[var(--text-primary)] flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[var(--accent-primary)]" /> Web终端 - {selectedVm?.name}
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-lg p-4 font-mono text-sm text-[var(--text-secondary)] min-h-[300px] space-y-1">
            <p className="text-[var(--accent-primary)]">$ ssh student@{selectedVm?.ip || '192.168.1.100'}</p>
            <p>Connecting to {selectedVm?.name}...</p>
            <p className="text-[var(--accent-secondary)]">Connection established.</p>
            <p className="text-[var(--text-muted)]"># 此处为Web终端模拟界面，实际功能需后端WebSocket支持</p>
            <p className="text-[var(--text-muted)]"># 可在此处执行虚拟机内部命令</p>
            <div className="flex items-center gap-1 mt-2">
              <span className="text-[var(--accent-primary)]">$</span>
              <span className="animate-pulse">_</span>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTerminalOpen(false)} className="text-[var(--text-secondary)]">关闭</Button>
            <Button className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90" onClick={() => toast.success('终端连接已刷新')}>
              <RotateCcw className="h-4 w-4 mr-1" /> 刷新连接
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
