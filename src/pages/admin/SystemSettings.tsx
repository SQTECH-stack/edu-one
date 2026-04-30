import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, Settings, Save, Globe, Image, FileText, ShieldCheck, ListOrdered } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

type CommonConfig = {
  site_name: string;
  site_logo: string;
  site_icp: string;
  login_captcha: boolean;
  default_page_size: string;
};

export default function SystemSettings() {
  const [items, setItems] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ key: '', value: '', description: '' });
  const [common, setCommon] = useState<CommonConfig>({
    site_name: '',
    site_logo: '',
    site_icp: '',
    login_captcha: false,
    default_page_size: '10',
  });
  const [commonDirty, setCommonDirty] = useState(false);

  const fetch = () => api.get('/settings').then((data) => {
    setItems(data);
    const next: CommonConfig = { site_name: '', site_logo: '', site_icp: '', login_captcha: false, default_page_size: '10' };
    data.forEach((s: any) => {
      if (s.key === 'site_name') next.site_name = s.value || '';
      if (s.key === 'site_logo') next.site_logo = s.value || '';
      if (s.key === 'site_icp') next.site_icp = s.value || '';
      if (s.key === 'login_captcha') next.login_captcha = s.value === 'true' || s.value === '1';
      if (s.key === 'default_page_size') next.default_page_size = String(s.value || '10');
    });
    setCommon(next);
    setCommonDirty(false);
  });
  useEffect(() => { fetch(); }, []);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/settings/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/settings', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ key: '', value: '', description: '' }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/settings/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const updateCommon = (key: keyof CommonConfig, value: any) => {
    setCommon((prev) => ({ ...prev, [key]: value }));
    setCommonDirty(true);
  };

  const saveCommon = async () => {
    try {
      const payload = [
        { key: 'site_name', value: common.site_name, description: '平台显示名称' },
        { key: 'site_logo', value: common.site_logo, description: '平台Logo地址' },
        { key: 'site_icp', value: common.site_icp, description: '网站备案号' },
        { key: 'login_captcha', value: common.login_captcha ? 'true' : 'false', description: '登录时是否启用验证码' },
        { key: 'default_page_size', value: common.default_page_size, description: '列表默认每页条数' },
      ];
      for (const item of payload) {
        const existing = items.find((s) => s.key === item.key);
        if (existing) {
          await api.put(`/settings/${existing.id}`, { value: item.value, description: item.description });
        } else {
          await api.post('/settings', item);
        }
      }
      toast.success('系统配置保存成功');
      fetch();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">系统设置</h1>
        <Button onClick={() => { setEditing(null); setForm({ key: '', value: '', description: '' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90"><Plus className="h-4 w-4 mr-1" /> 新增设置</Button>
      </div>

      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader>
          <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
            <Settings className="h-4 w-4 text-[var(--accent-primary)]" />
            常用系统配置
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[var(--text-secondary)] flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                平台名称
              </Label>
              <Input value={common.site_name} onChange={(e) => updateCommon('site_name', e.target.value)} placeholder="例如：SQTech教育平台" className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            </div>
            <div className="space-y-2">
              <Label className="text-[var(--text-secondary)] flex items-center gap-2">
                <Image className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                平台Logo URL
              </Label>
              <Input value={common.site_logo} onChange={(e) => updateCommon('site_logo', e.target.value)} placeholder="https://example.com/logo.png" className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            </div>
            <div className="space-y-2">
              <Label className="text-[var(--text-secondary)] flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                备案号
              </Label>
              <Input value={common.site_icp} onChange={(e) => updateCommon('site_icp', e.target.value)} placeholder="京ICP备xxxxxxxx号" className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            </div>
            <div className="space-y-2">
              <Label className="text-[var(--text-secondary)] flex items-center gap-2">
                <ListOrdered className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                默认分页大小
              </Label>
              <Select value={common.default_page_size} onValueChange={(v) => updateCommon('default_page_size', v)}>
                <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]">
                  <SelectValue placeholder="选择分页大小" />
                </SelectTrigger>
                <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                  <SelectItem value="5">5条/页</SelectItem>
                  <SelectItem value="10">10条/页</SelectItem>
                  <SelectItem value="20">20条/页</SelectItem>
                  <SelectItem value="50">50条/页</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-secondary)]" />
              <div>
                <p className="text-sm text-[var(--text-primary)]">登录验证码</p>
                <p className="text-xs text-[var(--text-muted)]">开启后登录页面将要求输入图形验证码</p>
              </div>
            </div>
            <Switch checked={common.login_captcha} onCheckedChange={(v) => updateCommon('login_captcha', v)} />
          </div>
          <div className="flex justify-end">
            <Button onClick={saveCommon} disabled={!commonDirty} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90 disabled:opacity-50">
              <Save className="h-4 w-4 mr-1" /> 保存常用配置
            </Button>
          </div>
        </CardContent>
      </Card>

      <Separator className="bg-[var(--border-default)]" />

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)]">配置项</TableHead>
              <TableHead className="text-[var(--text-secondary)]">值</TableHead>
              <TableHead className="text-[var(--text-secondary)]">描述</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((s) => (
              <TableRow key={s.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                <TableCell className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2"><Settings className="h-4 w-4 text-[var(--text-muted)]" />{s.key}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{s.value || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-muted)]">{s.description || '-'}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setForm({ key: s.key, value: s.value || '', description: s.description || '' }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(s.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-[var(--text-muted)]">暂无设置</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑设置' : '新增设置'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <Input placeholder="配置项Key" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} disabled={!!editing} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="值" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <Input placeholder="描述" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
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
