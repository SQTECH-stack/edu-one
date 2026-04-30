import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Pencil, Trash2, Search, Eye, ClipboardCheck, UserCheck, X, CheckCircle2, FileText, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { toast } from 'sonner';

interface ExamResult {
  id: string;
  student_id: string;
  paper_id: string;
  score: number | null;
  submitted_at: string;
  answers?: any[];
  student?: { name: string };
  paper?: { title: string; pass_score: number; total_score: number; questions?: any[] };
}

export default function ExamManagement() {
  const [papers, setPapers] = useState<any[]>([]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewPaper, setViewPaper] = useState<any>(null);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ title: '', duration: 60, total_score: 100, pass_score: 60, type: 'manual', status: 'draft', question_ids: [] as string[] });
  const [activeTab, setActiveTab] = useState<'papers' | 'results'>('papers');
  const [gradingOpen, setGradingOpen] = useState(false);
  const [gradingResult, setGradingResult] = useState<ExamResult | null>(null);
  const [gradingPaper, setGradingPaper] = useState<any>(null);
  const [manualScores, setManualScores] = useState<Record<string, number>>({});

  const fetch = () => {
    const params = new URLSearchParams();
    if (search) params.append('keyword', search);
    api.get(`/exams/papers?${params.toString()}`).then(setPapers);
    api.get('/exams/questions').then(setQuestions);
    api.get('/exams/results').then((d) => setResults(d));
  };
  useEffect(() => { fetch(); }, [search]);

  const handleSubmit = async () => {
    try {
      if (editing) { await api.put(`/exams/papers/${editing.id}`, form); toast.success('更新成功'); }
      else { await api.post('/exams/papers', form); toast.success('创建成功'); }
      setOpen(false); setEditing(null); setForm({ title: '', duration: 60, total_score: 100, pass_score: 60, type: 'manual', status: 'draft', question_ids: [] }); fetch();
    } catch (e: any) { toast.error(e.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定删除？')) return;
    try { await api.delete(`/exams/papers/${id}`); toast.success('删除成功'); fetch(); } catch (e: any) { toast.error(e.message); }
  };

  const getPaperResults = (pid: string) => results.filter((r) => r.paper_id === pid);

  const startGrading = async (result: ExamResult) => {
    setGradingResult(result);
    setManualScores({});
    try {
      const paper = await api.get(`/exams/papers/${result.paper_id}`);
      setGradingPaper(paper);
      // Initialize manual scores from existing answers if any
      const initial: Record<string, number> = {};
      result.answers?.forEach((a: any) => {
        if (a.score != null) initial[a.question_id || a.questionId] = a.score;
      });
      setManualScores(initial);
      setGradingOpen(true);
    } catch (e: any) {
      toast.error('获取试卷详情失败: ' + e.message);
    }
  };

  const computeTotalScore = () => {
    if (!gradingPaper || !gradingResult) return 0;
    let total = 0;
    const paperQuestions = gradingPaper.questions || [];
    const answers = gradingResult.answers || [];
    paperQuestions.forEach((q: any) => {
      const qid = q.id;
      if (q.type === 'practical') {
        total += manualScores[qid] || 0;
      } else {
        const ans = answers.find((a: any) => (a.question_id || a.questionId) === qid);
        total += ans?.score || 0;
      }
    });
    return total;
  };

  const saveGrade = async () => {
    if (!gradingResult) return;
    const totalScore = computeTotalScore();
    try {
      const updatedAnswers = (gradingResult.answers || []).map((a: any) => {
        const qid = a.question_id || a.questionId;
        const q = gradingPaper?.questions?.find((qq: any) => qq.id === qid);
        if (q?.type === 'practical') {
          return { ...a, score: manualScores[qid] ?? a.score ?? 0 };
        }
        return a;
      });
      await api.put(`/exams/results/${gradingResult.id}/grade`, { score: totalScore, answers: updatedAnswers });
      toast.success('评分保存成功');
      setGradingOpen(false);
      fetch();
    } catch (e: any) {
      // Fallback to direct update if /grade endpoint doesn't exist
      try {
        await api.put(`/exams/results/${gradingResult.id}`, { score: totalScore, answers: gradingResult.answers });
        toast.success('评分保存成功');
        setGradingOpen(false);
        fetch();
      } catch (e2: any) {
        toast.error('保存评分失败: ' + e.message);
      }
    }
  };

  const hasPractical = (result: ExamResult) => {
    return result.answers?.some((a: any) => {
      const qid = a.question_id || a.questionId;
      const q = questions.find((qq) => qq.id === qid);
      return q?.type === 'practical';
    });
  };

  const resultSearchMatch = (r: ExamResult) => {
    if (!search) return true;
    return (r.student?.name || '').includes(search) || (r.paper?.title || '').includes(search);
  };

  const filteredResults = results.filter(resultSearchMatch);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">考试管理</h1>
        {activeTab === 'papers' && (
          <Button onClick={() => { setEditing(null); setForm({ title: '', duration: 60, total_score: 100, pass_score: 60, type: 'manual', status: 'draft', question_ids: [] }); setOpen(true); }} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">
            <Plus className="h-4 w-4 mr-1" /> 新建试卷
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="bg-[var(--bg-elevated)]">
          <TabsTrigger value="papers" className="text-xs data-[state=active]:bg-[var(--accent-primary)] data-[state=active]:text-[var(--text-inverse)]">
            <FileText className="h-3.5 w-3.5 mr-1" /> 试卷管理
          </TabsTrigger>
          <TabsTrigger value="results" className="text-xs data-[state=active]:bg-[var(--accent-primary)] data-[state=active]:text-[var(--text-inverse)]">
            <ClipboardCheck className="h-3.5 w-3.5 mr-1" /> 考试结果
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={activeTab === 'papers' ? '搜索试卷' : '搜索学员或试卷'} className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]" />
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'papers' ? (
          <motion.div key="papers" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <Table>
                <TableHeader>
                  <TableRow className="border-[var(--border-default)] hover:bg-transparent">
                    <TableHead className="text-[var(--text-secondary)]">试卷名称</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">时长</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">总分</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">考试人数</TableHead>
                    <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {papers.map((p) => (
                    <TableRow key={p.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                      <TableCell className="text-sm font-medium text-[var(--text-primary)]">{p.title}</TableCell>
                      <TableCell className="text-sm text-[var(--text-secondary)]">{p.duration}分钟</TableCell>
                      <TableCell className="text-sm text-[var(--text-secondary)]">{p.total_score}/{p.pass_score}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${p.status === 'published' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]'}`}>
                          {p.status === 'published' ? '已发布' : '草稿'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-[var(--text-secondary)]">{getPaperResults(p.id).length}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button size="sm" variant="ghost" onClick={() => { setViewPaper(p); setViewOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Eye className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => { setEditing(p); setForm({ title: p.title, duration: p.duration, total_score: p.total_score, pass_score: p.pass_score, type: p.type, status: p.status, question_ids: p.questions?.map((q: any) => q.id) || [] }); setOpen(true); }} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"><Pencil className="h-4 w-4" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => handleDelete(p.id)} className="text-[var(--accent-danger)] hover:text-[var(--accent-danger)] hover:bg-[var(--bg-elevated)]"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {papers.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </motion.div>
        ) : (
          <motion.div key="results" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
                <div className="p-2 rounded-md bg-[var(--accent-primary)]/10"><ClipboardCheck className="h-5 w-5 text-[var(--accent-primary)]" /></div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">总考试次数</p>
                  <p className="text-xl font-bold text-[var(--text-primary)]">{results.length}</p>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
                <div className="p-2 rounded-md bg-[var(--accent-secondary)]/10"><CheckCircle2 className="h-5 w-5 text-[var(--accent-secondary)]" /></div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">已通过</p>
                  <p className="text-xl font-bold text-[var(--text-primary)]">{results.filter((r) => r.score != null && r.score >= (r.paper?.pass_score || 60)).length}</p>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center gap-3">
                <div className="p-2 rounded-md bg-[var(--accent-tertiary)]/10"><UserCheck className="h-5 w-5 text-[var(--accent-tertiary)]" /></div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">待阅卷</p>
                  <p className="text-xl font-bold text-[var(--text-primary)]">{results.filter((r) => r.score == null).length}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
              <Table>
                <TableHeader>
                  <TableRow className="border-[var(--border-default)] hover:bg-transparent">
                    <TableHead className="text-[var(--text-secondary)]">学员</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">试卷</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">提交时间</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">得分</TableHead>
                    <TableHead className="text-[var(--text-secondary)]">状态</TableHead>
                    <TableHead className="text-[var(--text-secondary)] text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredResults.map((r) => {
                    const passScore = r.paper?.pass_score || 60;
                    const isPassed = r.score != null && r.score >= passScore;
                    const needsGrading = r.score == null || hasPractical(r);
                    return (
                      <TableRow key={r.id} className="border-[var(--border-default)] hover:bg-[rgba(34,211,238,0.04)]">
                        <TableCell className="text-sm font-medium text-[var(--text-primary)]">{r.student?.name || '-'}</TableCell>
                        <TableCell className="text-sm text-[var(--text-secondary)]">{r.paper?.title || '-'}</TableCell>
                        <TableCell className="text-sm text-[var(--text-secondary)]">{r.submitted_at ? new Date(r.submitted_at).toLocaleString() : '-'}</TableCell>
                        <TableCell>
                          {r.score != null ? (
                            <span className={`text-sm font-medium ${isPassed ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>{r.score} / {r.paper?.total_score || '-'}</span>
                          ) : (
                            <span className="text-sm text-[var(--text-muted)]">未评分</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {r.score != null ? (
                            <Badge variant="outline" className={`text-xs ${isPassed ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
                              {isPassed ? '通过' : '未通过'}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-xs border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]">待阅卷</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {needsGrading && (
                            <Button size="sm" variant="ghost" onClick={() => startGrading(r)} className="text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]">
                              <ClipboardCheck className="h-4 w-4 mr-1" /> 阅卷
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {filteredResults.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-[var(--text-muted)]">暂无数据</TableCell></TableRow>}
                </TableBody>
              </Table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Paper Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader><DialogTitle>{editing ? '编辑试卷' : '新建试卷'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto">
            <Input placeholder="试卷名称" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            <div className="grid grid-cols-3 gap-2">
              <Input type="number" placeholder="时长" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="number" placeholder="总分" value={form.total_score} onChange={(e) => setForm({ ...form, total_score: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
              <Input type="number" placeholder="及格分" value={form.pass_score} onChange={(e) => setForm({ ...form, pass_score: Number(e.target.value) })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
            </div>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]"><SelectValue placeholder="状态" /></SelectTrigger>
              <SelectContent className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                <SelectItem value="published">已发布</SelectItem>
                <SelectItem value="draft">草稿</SelectItem>
              </SelectContent>
            </Select>
            <div className="space-y-1">
              <p className="text-xs text-[var(--text-secondary)]">选择题目（多选）</p>
              <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                {questions.map((q) => (
                  <label key={q.id} className="flex items-center gap-1 text-xs text-[var(--text-secondary)] cursor-pointer bg-[var(--bg-input)] px-2 py-1 rounded border border-[var(--border-default)]">
                    <input type="checkbox" checked={form.question_ids.includes(q.id)} onChange={(e) => {
                      const ids = e.target.checked ? [...form.question_ids, q.id] : form.question_ids.filter((id) => id !== q.id);
                      setForm({ ...form, question_ids: ids });
                    }} className="accent-[var(--accent-primary)]" />
                    <span className="truncate max-w-[200px]">{q.content.slice(0, 30)}...</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={handleSubmit} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Paper View Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-lg">
          <DialogHeader><DialogTitle>{viewPaper?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-[60vh] overflow-y-auto">
            <p className="text-sm text-[var(--text-secondary)]">时长: {viewPaper?.duration}分钟 · 总分: {viewPaper?.total_score} · 及格: {viewPaper?.pass_score}</p>
            <div className="space-y-2">
              {viewPaper?.questions?.map((q: any, i: number) => (
                <div key={q.id} className="p-3 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                  <p className="text-sm text-[var(--text-primary)]">{i + 1}. {q.content}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{q.type === 'single' ? '单选' : q.type === 'multiple' ? '多选' : q.type === 'judgment' ? '判断' : q.type === 'fill' ? '填空' : '实操'} · {q.score}分</p>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Grading Dialog */}
      <Dialog open={gradingOpen} onOpenChange={setGradingOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-[var(--accent-primary)]" />
                阅卷 · {gradingResult?.student?.name} · {gradingPaper?.title}
              </span>
              <Button size="sm" variant="ghost" onClick={() => setGradingOpen(false)} className="h-6 w-6 p-0"><X className="h-4 w-4" /></Button>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-4 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
              <div>
                <p className="text-xs text-[var(--text-muted)]">当前总分</p>
                <p className="text-2xl font-bold text-[var(--accent-primary)]">{computeTotalScore()}</p>
              </div>
              <div className="h-8 w-px bg-[var(--border-default)]" />
              <div>
                <p className="text-xs text-[var(--text-muted)]">试卷满分</p>
                <p className="text-lg font-medium text-[var(--text-primary)]">{gradingPaper?.total_score}</p>
              </div>
              <div className="h-8 w-px bg-[var(--border-default)]" />
              <div>
                <p className="text-xs text-[var(--text-muted)]">及格分</p>
                <p className="text-lg font-medium text-[var(--text-primary)]">{gradingPaper?.pass_score}</p>
              </div>
              <div className="flex-1 text-right">
                {computeTotalScore() >= (gradingPaper?.pass_score || 60) ? (
                  <Badge className="bg-[var(--accent-secondary)]/10 text-[var(--accent-secondary)] border-[var(--accent-secondary)]">通过</Badge>
                ) : (
                  <Badge className="bg-[var(--accent-danger)]/10 text-[var(--accent-danger)] border-[var(--accent-danger)]">未通过</Badge>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {(gradingPaper?.questions || []).map((q: any, idx: number) => {
                const ans = (gradingResult?.answers || []).find((a: any) => (a.question_id || a.questionId) === q.id);
                const isPractical = q.type === 'practical';
                return (
                  <motion.div key={q.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.03 }}
                    className="p-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-input)]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-[var(--text-primary)]">{idx + 1}. {q.content}</p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">
                          {q.type === 'single' ? '单选题' : q.type === 'multiple' ? '多选题' : q.type === 'judgment' ? '判断题' : q.type === 'fill' ? '填空题' : '实操题'} · 满分 {q.score}分
                        </p>
                      </div>
                      {isPractical ? (
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min={0}
                            max={q.score}
                            value={manualScores[q.id] ?? ans?.score ?? ''}
                            onChange={(e) => setManualScores({ ...manualScores, [q.id]: Number(e.target.value) })}
                            className="w-20 h-8 text-sm bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]"
                          />
                          <span className="text-xs text-[var(--text-muted)]">/ {q.score}</span>
                        </div>
                      ) : (
                        <div className="text-right">
                          <span className={`text-sm font-bold ${(ans?.score || 0) >= q.score ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>
                            {ans?.score ?? 0} / {q.score}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-default)]">
                      <p className="text-xs text-[var(--text-muted)] mb-1">学员答案</p>
                      <p className="text-sm text-[var(--text-primary)]">{ans?.answer != null ? String(ans.answer) : <span className="text-[var(--text-muted)]">未作答</span>}</p>
                    </div>
                    {q.type !== 'practical' && (
                      <div className="mt-1 text-xs text-[var(--text-muted)]">
                        正确答案: <span className="text-[var(--accent-secondary)]">{Array.isArray(q.answer) ? q.answer.join(', ') : q.answer}</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
              {(gradingPaper?.questions || []).length === 0 && <p className="text-sm text-[var(--text-muted)] text-center py-4">暂无题目数据</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setGradingOpen(false)} className="text-[var(--text-secondary)]">取消</Button>
            <Button onClick={saveGrade} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary)]/90">
              <Save className="h-4 w-4 mr-1" /> 保存评分
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
