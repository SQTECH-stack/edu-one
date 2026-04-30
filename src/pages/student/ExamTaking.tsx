import { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardCheck, Clock, ArrowLeft, Send, History, Timer, CheckCircle2, XCircle, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';

export default function ExamTaking() {
  const [papers, setPapers] = useState<any[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [activeExam, setActiveExam] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    api.get('/exams/papers?status=published').then(setPapers);
    api.get('/exams/results').then(setResults);
  }, []);

  const getResult = (pid: string) => results.find((r) => r.paper_id === pid);

  const startExam = async (paper: any) => {
    try {
      const data = await api.post(`/exams/papers/${paper.id}/start`);
      setActiveExam({ paper, resultId: data.id });
      setAnswers({});
      setTimeLeft((paper.duration || 60) * 60);
    } catch (e: any) { toast.error(e.message); }
  };

  useEffect(() => {
    if (activeExam && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            toast.warning('考试时间已到，自动提交');
            submitExamInternal();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeExam]);

  const submitExamInternal = async () => {
    if (!activeExam) return;
    const ans = Object.entries(answers).map(([question_id, answer]) => ({ question_id, answer }));
    try {
      await api.post(`/exams/results/${activeExam.resultId}/submit`, { answers: ans });
      toast.success('提交成功');
      setActiveExam(null);
      api.get('/exams/results').then(setResults);
    } catch (e: any) { toast.error(e.message); }
  };

  const submitExam = async () => {
    if (!activeExam) return;
    if (!confirm('确定提交试卷吗？提交后不可修改。')) return;
    if (timerRef.current) clearInterval(timerRef.current);
    await submitExamInternal();
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const historyResults = useMemo(() => {
    return results
      .filter((r) => r.status === 'submitted' || r.status === 'graded')
      .sort((a, b) => new Date(b.submitted_at || b.created_at).getTime() - new Date(a.submitted_at || a.created_at).getTime());
  }, [results]);

  if (activeExam) {
    const isWarning = timeLeft < 300;
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 max-w-3xl mx-auto">
        <div className="flex items-center gap-3">
          <Button size="sm" variant="ghost" onClick={() => { if (timerRef.current) clearInterval(timerRef.current); setActiveExam(null); }} className="text-[var(--text-secondary)]"><ArrowLeft className="h-4 w-4 mr-1" /> 返回</Button>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">{activeExam.paper.title}</h1>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1 text-[var(--text-secondary)]"><Clock className="h-4 w-4" />{activeExam.paper.duration}分钟</span>
          <span className="text-[var(--text-secondary)]">总分: {activeExam.paper.total_score}</span>
          <span className="text-[var(--text-secondary)]">及格: {activeExam.paper.pass_score}</span>
          <motion.div
            animate={isWarning ? { scale: [1, 1.05, 1] } : {}}
            transition={{ repeat: Infinity, duration: 1 }}
            className={`ml-auto flex items-center gap-1 font-mono font-bold px-3 py-1 rounded-full border ${isWarning ? 'border-[var(--accent-danger)] text-[var(--accent-danger)] bg-[var(--accent-danger)]/10' : 'border-[var(--accent-primary)] text-[var(--accent-primary)] bg-[var(--accent-primary)]/10'}`}
          >
            <Timer className="h-4 w-4" /> {formatTime(timeLeft)}
          </motion.div>
        </div>
        <div className="space-y-4">
          {activeExam.paper.questions.map((q: any, i: number) => (
            <Card key={q.id} className="bg-[var(--bg-surface)] border-[var(--border-default)]">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-[var(--text-primary)]">{i + 1}. {q.content} <span className="text-xs text-[var(--text-muted)]">({q.score}分)</span></CardTitle>
              </CardHeader>
              <CardContent>
                {q.type === 'single' && (
                  <div className="space-y-2">
                    {q.options?.map((opt: string) => (
                      <label key={opt} className="flex items-center gap-2 p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)] cursor-pointer hover:border-[var(--border-active)]">
                        <input type="radio" name={q.id} value={opt} checked={answers[q.id] === opt} onChange={() => setAnswers({ ...answers, [q.id]: opt })} className="accent-[var(--accent-primary)]" />
                        <span className="text-sm text-[var(--text-secondary)]">{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {q.type === 'multiple' && (
                  <div className="space-y-2">
                    {q.options?.map((opt: string) => (
                      <label key={opt} className="flex items-center gap-2 p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)] cursor-pointer hover:border-[var(--border-active)]">
                        <input type="checkbox" value={opt} checked={(answers[q.id] || '').split(',').includes(opt)} onChange={(e) => {
                          const current = (answers[q.id] || '').split(',').filter(Boolean);
                          const next = e.target.checked ? [...current, opt] : current.filter((o) => o !== opt);
                          setAnswers({ ...answers, [q.id]: next.join(',') });
                        }} className="accent-[var(--accent-primary)]" />
                        <span className="text-sm text-[var(--text-secondary)]">{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {q.type === 'judgment' && (
                  <div className="flex gap-2">
                    {['正确', '错误'].map((opt) => (
                      <label key={opt} className="flex-1 flex items-center justify-center gap-2 p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)] cursor-pointer hover:border-[var(--border-active)]">
                        <input type="radio" name={q.id} value={opt} checked={answers[q.id] === opt} onChange={() => setAnswers({ ...answers, [q.id]: opt })} className="accent-[var(--accent-primary)]" />
                        <span className="text-sm text-[var(--text-secondary)]">{opt}</span>
                      </label>
                    ))}
                  </div>
                )}
                {(q.type === 'fill' || q.type === 'practical') && (
                  <textarea value={answers[q.id] || ''} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} placeholder="请输入答案" className="w-full h-24 p-3 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)] resize-none" />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="flex justify-end">
          <Button onClick={submitExam} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90"><Send className="h-4 w-4 mr-1" /> 提交试卷</Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">考试中心</h1>
      <Tabs defaultValue="papers" className="space-y-4">
        <TabsList className="bg-[var(--bg-surface)] border border-[var(--border-default)]">
          <TabsTrigger value="papers" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <ClipboardCheck className="h-4 w-4 mr-1" /> 试卷列表
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-[var(--bg-elevated)] data-[state=active]:text-[var(--text-primary)] text-[var(--text-secondary)]">
            <History className="h-4 w-4 mr-1" /> 考试记录
          </TabsTrigger>
        </TabsList>

        <TabsContent value="papers" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {papers.map((p) => {
              const r = getResult(p.id);
              return (
                <motion.div key={p.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <ClipboardCheck className="h-5 w-5 text-[var(--accent-primary)]" />
                    <Badge variant="outline" className={`text-xs ${r?.status === 'submitted' || r?.status === 'graded' ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-primary)] text-[var(--accent-primary)]'}`}>
                      {r?.status === 'submitted' || r?.status === 'graded' ? '已提交' : '未开始'}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{p.title}</p>
                  <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{p.duration}分钟</span>
                    <span>{p.total_score}分</span>
                    <span>及格{p.pass_score}分</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-[var(--text-muted)]">{p.questions?.length || 0}道题</span>
                    {r?.status === 'submitted' || r?.status === 'graded' ? (
                      <span className={`text-sm font-bold ${r.score >= p.pass_score ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>{r.score}分</span>
                    ) : (
                      <Button size="sm" className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90" onClick={() => startExam(p)}>开始考试</Button>
                    )}
                  </div>
                </motion.div>
              );
            })}
            {papers.length === 0 && <p className="text-sm text-[var(--text-muted)] col-span-full text-center py-8">暂无试卷</p>}
          </div>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <AnimatePresence>
            {historyResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {historyResults.map((r) => {
                  const paper = papers.find((p) => p.id === r.paper_id) || r.paper;
                  const passed = r.score >= (paper?.pass_score || 60);
                  return (
                    <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        {passed ? <CheckCircle2 className="h-5 w-5 text-[var(--accent-secondary)]" /> : <XCircle className="h-5 w-5 text-[var(--accent-danger)]" />}
                        <Badge variant="outline" className={`text-xs ${passed ? 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]' : 'border-[var(--accent-danger)] text-[var(--accent-danger)]'}`}>
                          {passed ? '已通过' : '未通过'}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{paper?.title || '未知试卷'}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
                          <Trophy className="h-3 w-3" /> 得分:
                        </div>
                        <span className={`text-lg font-bold ${passed ? 'text-[var(--accent-secondary)]' : 'text-[var(--accent-danger)]'}`}>{r.score}分</span>
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        提交时间: {new Date(r.submitted_at || r.created_at).toLocaleString()}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-[var(--text-muted)] py-8">暂无考试记录</motion.p>
            )}
          </AnimatePresence>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
