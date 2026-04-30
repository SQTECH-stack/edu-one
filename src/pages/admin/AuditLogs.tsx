import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CalendarDays, ShieldAlert, Info, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';


const PAGE_SIZE = 10;

export default function AuditLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [actionType, setActionType] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [timeRange, setTimeRange] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.append('keyword', search);
    if (actionType) params.append('action', actionType);
    if (levelFilter) params.append('level', levelFilter);
    if (timeRange) {
      const now = new Date();
      let start: Date | null = null;
      if (timeRange === 'today') { start = new Date(now.getFullYear(), now.getMonth(), now.getDate()); }
      if (timeRange === '7d') { start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); }
      if (timeRange === '30d') { start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); }
      if (start) params.append('start_time', start.toISOString());
    }
    api.get(`/logs?${params.toString()}`).then((data) => { setLogs(data); setPage(1); });
  }, [search, actionType, levelFilter, timeRange]);

  const actionTypes = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => { if (l.action) set.add(l.action); });
    return Array.from(set).slice(0, 20);
  }, [logs]);

  const stats = useMemo(() => {
    return {
      total: logs.length,
      info: logs.filter((l) => l.level === 'info').length,
      warning: logs.filter((l) => l.level === 'warning').length,
      error: logs.filter((l) => l.level === 'error').length,
    };
  }, [logs]);

  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE));
  const pagedLogs = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setSearch('');
    setActionType('');
    setLevelFilter('');
    setTimeRange('');
  };

  const hasFilters = search || actionType || levelFilter || timeRange;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">操作日志</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <CalendarDays className="h-5 w-5 text-[var(--accent-primary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">日志总数</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.total}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <Info className="h-5 w-5 text-[var(--accent-secondary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">Info</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.info}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-[var(--accent-tertiary)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">Warning</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.warning}</p>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-3 flex items-center gap-3">
          <ShieldAlert className="h-5 w-5 text-[var(--accent-danger)]" />
          <div>
            <p className="text-xs text-[var(--text-muted)]">Error</p>
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.error}</p>
          </div>
        </motion.div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索操作内容/目标/用户" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]" />
        </div>
        <Select value={actionType} onValueChange={setActionType}>
          <SelectTrigger className="w-36 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
            <Filter className="h-3.5 w-3.5 mr-1 text-[var(--text-muted)]" />
            <SelectValue placeholder="操作类型" />
          </SelectTrigger>
          <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
            <SelectItem value="">全部类型</SelectItem>
            {actionTypes.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={levelFilter} onValueChange={setLevelFilter}>
          <SelectTrigger className="w-32 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
            <SelectValue placeholder="操作级别" />
          </SelectTrigger>
          <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
            <SelectItem value="">全部级别</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="error">Error</SelectItem>
          </SelectContent>
        </Select>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-36 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]">
            <SelectValue placeholder="时间范围" />
          </SelectTrigger>
          <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
            <SelectItem value="">全部时间</SelectItem>
            <SelectItem value="today">今天</SelectItem>
            <SelectItem value="7d">最近7天</SelectItem>
            <SelectItem value="30d">最近30天</SelectItem>
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button size="sm" variant="ghost" onClick={clearFilters} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]">
            <X className="h-4 w-4 mr-1" /> 清空筛选
          </Button>
        )}
      </div>

      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
        <Table>
          <TableHeader>
            <TableRow className="border-[var(--border-default)] hover:bg-transparent">
              <TableHead className="text-[var(--text-secondary)]">级别</TableHead>
              <TableHead className="text-[var(--text-secondary)]">操作</TableHead>
              <TableHead className="text-[var(--text-secondary)]">目标</TableHead>
              <TableHead className="text-[var(--text-secondary)]">用户</TableHead>
              <TableHead className="text-[var(--text-secondary)]">详情</TableHead>
              <TableHead className="text-[var(--text-secondary)]">IP</TableHead>
              <TableHead className="text-[var(--text-secondary)]">时间</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagedLogs.map((log) => (
              <motion.tr
                key={log.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-b border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)] transition-colors"
              >
                <TableCell>
                  <Badge variant="outline" className={`text-xs ${log.level === 'error' ? 'border-[var(--accent-danger)] text-[var(--accent-danger)]' : log.level === 'warning' ? 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]' : 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]'}`}>
                    {log.level}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-[var(--text-primary)]">{log.action}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{log.target || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-secondary)]">{log.username || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-muted)] max-w-[200px] truncate">{log.detail || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-muted)]">{log.ip || '-'}</TableCell>
                <TableCell className="text-sm text-[var(--text-muted)]">{new Date(log.timestamp).toLocaleString()}</TableCell>
              </motion.tr>
            ))}
            {pagedLogs.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-[var(--text-muted)]">暂无日志</TableCell></TableRow>}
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
    </motion.div>
  );
}
