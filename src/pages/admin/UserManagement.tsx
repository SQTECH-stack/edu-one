import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Pencil, Trash2, UserCircle, Users, GraduationCap, Shield, UserPlus, Download, Ban, CheckCircle, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, BarChart3 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useThemeColors } from '@/hooks/useThemeColor';

type User = { id: string; username: string; name: string; role: string; email: string; status: string; created_at: string };

const PAGE_SIZE = 8;

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState({ username: '', name: '', password: '', role: 'student', email: '', status: 'active' });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const colors = useThemeColors(['--accent-primary', '--accent-secondary', '--accent-tertiary', '--accent-danger', '--text-muted']);

  const fetchUsers = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.append('keyword', search);
    if (roleFilter) params.append('role', roleFilter);
    if (statusFilter) params.append('status', statusFilter);
    api.get(`/users?${params.toString()}`).then((data) => { setUsers(data); setLoading(false); setSelectedIds(new Set()); setPage(1); });
  };

  useEffect(() => { fetchUsers(); }, [search, roleFilter, statusFilter]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    return {
      students: users.filter((u) => u.role === 'student').length,
      teachers: users.filter((u) => u.role === 'teacher').length,
      admins: users.filter((u) => u.role === 'admin').length,
      todayNew: users.filter((u) => new Date(u.created_at).toDateString() === today).length,
      active: users.filter((u) => u.status === 'active').length,
      inactive: users.filter((u) => u.status === 'inactive').length,
    };
  }, [users]);

  const roleChartData = useMemo(() => [
    { name: '学员', value: stats.students },
    { name: '教员', value: stats.teachers },
    { name: '管理员', value: stats.admins },
  ], [stats]);

  const filtered = useMemo(() => users, [users]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pagedUsers = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  };
  const toggleSelectAll = () => {
    if (selectedIds.size === pagedUsers.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(pagedUsers.map((u) => u.id)));
  };

  const handleBatchStatus = async (status: string) => {
    if (selectedIds.size === 0) { toast.error('请先选择用户'); return; }
    if (!confirm(`确定批量${status === 'active' ? '启用' : '禁用'}选中的 ${selectedIds.size} 个用户？`)) return;
    try {
      await api.post('/users/batch-status', { ids: Array.from(selectedIds), status });
      toast.success('批量操作成功');
      fetchUsers();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) { toast.error('请先选择用户'); return; }
    if (!confirm(`确定批量删除选中的 ${selectedIds.size} 个用户？此操作不可恢复！`)) return;
    try {
      await api.post('/users/batch-delete', { ids: Array.from(selectedIds) });
      toast.success('批量删除成功');
      fetchUsers();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleExport = () => {
    const rows = filtered.map((u) => ({ 用户名: u.username, 姓名: u.name, 角色: u.role, 邮箱: u.email, 状态: u.status, 创建时间: u.created_at }));
    const csv = [Object.keys(rows[0] || {}).join(','), ...rows.map((r) => Object.values(r).join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `users_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    toast.success('导出成功');
  };

  const handleSubmit = async () => {
    try {
      if (editing) {
        const body: any = { name: form.name, email: form.email, status: form.status };
        if (form.password) body.password = form.password;
        await api.put(`/users/${editing.id}`, body);
        toast.success('更新成功');
      } else {
        await api.post('/users', form);
        toast.success('创建成功');
      }
      setOpen(false);
      setEditing(null);
      setForm({ username: '', name: '', password: '', role: 'student', email: '', status: 'active' });
      fetchUsers();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除该用户？')) return;
    try { await api.delete(`/users/${id}`); toast.success('删除成功'); fetchUsers(); }
    catch (e: any) { toast.error(e.message); }
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setForm({ username: u.username, name: u.name, password: '', role: u.role, email: u.email || '', status: u.status });
    setOpen(true);
  };

  const statCards = [
    { label: '学员数', value: stats.students, icon: GraduationCap, color: 'text-[var(--accent-primary)]' },
    { label: '教员数', value: stats.teachers, icon: Users, color: 'text-[var(--accent-secondary)]' },
    { label: '管理员数', value: stats.admins, icon: Shield, color: 'text-[var(--accent-danger)]' },
    { label: '今日新增', value: stats.todayNew, icon: UserPlus, color: 'text-[var(--accent-tertiary)]' },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">用户管理</h1>
        <Button onClick={() => { setEditing(null); setForm({ username: '', name: '', password: '', role: 'student', email: '', status: 'active' }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--bg-surface)] hover:bg-[var(--accent-primary)]/90">
          <Plus className="h-4 w-4 mr-1" /> 新建用户
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
              <s.icon className={`h-5 w-5 ${s.color}`} />
              <div>
                <p className="text-xs text-[var(--text-muted)]">{s.label}</p>
                <p className="text-lg font-bold text-[var(--text-primary)]">{s.value}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[var(--text-secondary)] flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--accent-primary)]" />
              角色分布
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={roleChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} label={({ name, value }) => (value > 0 ? `${name} ${value}` : '')}>
                  {roleChartData.map((_, i) => (
                    <Cell key={i} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)', color: 'var(--text-primary)' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col justify-center">
            <p className="text-xs text-[var(--text-muted)]">正常状态用户</p>
            <p className="text-2xl font-bold text-[var(--accent-secondary)] mt-1">{stats.active}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">{users.length > 0 ? Math.round((stats.active / users.length) * 100) : 0}% 占比</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col justify-center">
            <p className="text-xs text-[var(--text-muted)]">禁用状态用户</p>
            <p className="text-2xl font-bold text-[var(--text-muted)] mt-1">{stats.inactive}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">{users.length > 0 ? Math.round((stats.inactive / users.length) * 100) : 0}% 占比</p>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 flex flex-col justify-center">
            <p className="text-xs text-[var(--text-muted)]">用户总数</p>
            <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">{users.length}</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">全部角色合计</p>
          </motion.div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索用户名/姓名/邮箱" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-32 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
            <SelectValue placeholder="全部角色" />
          </SelectTrigger>
          <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
            <SelectItem value="">全部角色</SelectItem>
            <SelectItem value="student">学员</SelectItem>
            <SelectItem value="teacher">教员</SelectItem>
            <SelectItem value="admin">管理员</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-32 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
            <SelectItem value="">全部状态</SelectItem>
            <SelectItem value="active">正常</SelectItem>
            <SelectItem value="inactive">禁用</SelectItem>
          </SelectContent>
        </Select>
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => handleBatchStatus('active')} className="border-[var(--accent-secondary)] text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]">
              <CheckCircle className="h-4 w-4 mr-1" /> 启用
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBatchStatus('inactive')} className="border-[var(--text-muted)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]">
              <Ban className="h-4 w-4 mr-1" /> 禁用
            </Button>
            <Button size="sm" variant="outline" onClick={handleBatchDelete} className="border-[var(--accent-danger)] text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]">
              <Trash2 className="h-4 w-4 mr-1" /> 删除
            </Button>
          </div>
        )}
        <Button size="sm" variant="outline" onClick={handleExport} className="ml-auto border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]">
          <Download className="h-4 w-4 mr-1" /> 导出
        </Button>
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)] w-10">
                <Checkbox checked={pagedUsers.length > 0 && selectedIds.size === pagedUsers.length} onCheckedChange={toggleSelectAll} />
              </TableHead>
              <TableHead className="text-[var(--text-secondary)]">用户</TableHead>
              <TableHead className="text-[var(--text-secondary)]">角色</TableHead>
              <TableHead className="text-[var(--text-secondary)]">邮箱</TableHead>
              <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
              <TableHead className="text-[var(--text-secondary)]">创建时间</TableHead>
              <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={7} className="text-center text-[var(--text-muted)]">加载中...</TableCell></TableRow>
            ) : pagedUsers.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>
            ) : (
              pagedUsers.map((u) => (
                <TableRow key={u.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                  <TableCell>
                    <Checkbox checked={selectedIds.has(u.id)} onCheckedChange={() => toggleSelect(u.id)} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserCircle className="h-8 w-8 text-[var(--text-muted)]" />
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{u.name}</p>
                        <p className="text-xs text-[var(--text-muted)]">{u.username}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${u.role === 'admin' ? 'border-[var(--accent-danger)] text-[var(--accent-danger)]' : u.role === 'teacher' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-primary)] text-[var(--accent-primary)]'}`}>
                      {u.role === 'student' ? '学员' : u.role === 'teacher' ? '教员' : '管理员'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-secondary)]">{u.email || '-'}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-xs ${u.status === 'active' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--text-muted)] text-[var(--text-muted)]'}`}>
                      {u.status === 'active' ? '正常' : '禁用'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-[var(--text-muted)]">{new Date(u.created_at).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(u)} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(u.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(1)} className="text-[var(--text-secondary)]"><ChevronsLeft className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)} className="text-[var(--text-secondary)]"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm text-[var(--text-muted)]">{page} / {totalPages}</span>
          <Button size="sm" variant="ghost" disabled={page === totalPages} onClick={() => setPage(page + 1)} className="text-[var(--text-secondary)]"><ChevronRight className="h-4 w-4" /></Button>
          <Button size="sm" variant="ghost" disabled={page === totalPages} onClick={() => setPage(totalPages)} className="text-[var(--text-secondary)]"><ChevronsRight className="h-4 w-4" /></Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
          <DialogHeader><DialogTitle>{editing ? '编辑用户' : '新建用户'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            {!editing && (
              <>
                <Input placeholder="用户名" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="角色" /></SelectTrigger>
                  <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                    <SelectItem value="student">学员</SelectItem>
                    <SelectItem value="teacher">教员</SelectItem>
                    <SelectItem value="admin">管理员</SelectItem>
                  </SelectContent>
                </Select>
              </>
            )}
            <Input placeholder="姓名" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            <Input placeholder="邮箱" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            <Input placeholder={editing ? '新密码（留空不修改）' : '密码'} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="active">正常</SelectItem>
                <SelectItem value="inactive">禁用</SelectItem>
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
