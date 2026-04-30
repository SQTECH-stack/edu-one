import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Play, CheckCircle2, Search, FileText, Download, X, FolderOpen, Tag } from 'lucide-react';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

const typeLabels: Record<string, string> = { theory: '理论', video: '视频', practical: '实操' };
const resourceTypeLabels: Record<string, string> = { pdf: 'PDF', video: '视频', doc: '文档', zip: '压缩包', other: '其他' };
const resourceTypeColors: Record<string, string> = {
  pdf: 'border-[var(--accent-danger)] text-[var(--accent-danger)]',
  video: 'border-[var(--accent-purple)] text-[var(--accent-purple)]',
  doc: 'border-[var(--accent-primary)] text-[var(--accent-primary)]',
  zip: 'border-[var(--accent-tertiary)] text-[var(--accent-tertiary)]',
  other: 'border-[var(--text-muted)] text-[var(--text-muted)]',
};

export default function CourseLearning() {
  const [courses, setCourses] = useState<any[]>([]);
  const [progress, setProgress] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [courseDetail, setCourseDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    api.get('/courses?status=published').then(setCourses);
    api.get('/progress').then(setProgress);
  }, []);

  const getProgress = (cid: string) => {
    const p = progress.find((x) => x.course_id === cid);
    return p ? p.progress : 0;
  };

  const updateProgress = async (cid: string, value: number) => {
    try {
      await api.post('/progress', { user_id: '', course_id: cid, progress: value, completed: value >= 100 });
      toast.success('进度已更新');
      api.get('/progress').then(setProgress);
    } catch (e: any) { toast.error(e.message); }
  };

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    courses.forEach((c) => {
      if (c.category?.id && c.category?.name) {
        map.set(c.category.id, c.category.name);
      }
    });
    return Array.from(map.entries());
  }, [courses]);

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const matchSearch = c.title.includes(search);
      const matchCategory = selectedCategory === 'all' || c.category?.id === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [courses, search, selectedCategory]);

  const openDetail = async (course: any) => {
    setSelectedCourse(course);
    setDetailOpen(true);
    setDetailLoading(true);
    setCourseDetail(null);
    try {
      const data = await api.get(`/courses/${course.id}`);
      setCourseDetail(data);
    } catch (e: any) {
      toast.error(e.message || '获取课程详情失败');
    } finally {
      setDetailLoading(false);
    }
  };

  const downloadResource = async (resource: any) => {
    try {
      toast.loading('正在下载...', { id: resource.id });
      await api.get(`/files/download/${resource.id}`);
      toast.success('下载已开始', { id: resource.id });
    } catch (e: any) {
      toast.error(e.message || '下载失败', { id: resource.id });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">课程学习</h1>
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索课程" className="pl-9 bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)]" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1 rounded-full text-xs border transition-colors ${selectedCategory === 'all' ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--accent-primary)]'}`}
        >
          全部
        </button>
        {categories.map(([id, name]) => (
          <button
            key={id}
            onClick={() => setSelectedCategory(id)}
            className={`px-3 py-1 rounded-full text-xs border transition-colors flex items-center gap-1 ${selectedCategory === id ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-default)] hover:border-[var(--accent-primary)]'}`}
          >
            <Tag className="h-3 w-3" /> {name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => {
          const p = getProgress(c.id);
          return (
            <motion.div key={c.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">{c.title}</span>
                </div>
                <Badge variant="outline" className={`text-xs ${c.type === 'theory' ? 'border-[var(--accent-primary)] text-[var(--accent-primary)]' : c.type === 'video' ? 'border-[var(--accent-purple)] text-[var(--accent-purple)]' : 'border-[var(--accent-secondary)] text-[var(--accent-secondary)]'}`}>
                  {typeLabels[c.type] || c.type}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] line-clamp-2">{c.description || '暂无描述'}</p>
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>{c.category?.name || '-'}</span>
                <span>·</span>
                <span>{c.duration}分钟</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">学习进度</span>
                  <span className="text-[var(--accent-primary)]">{p}%</span>
                </div>
                <Progress value={p} className="h-2 bg-[var(--bg-input)]" />
              </div>
              <div className="flex gap-2 pt-1">
                <Button size="sm" className="flex-1 bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90" onClick={() => updateProgress(c.id, Math.min(100, p + 10))}>
                  <Play className="h-3.5 w-3.5 mr-1" /> 继续学习
                </Button>
                <Button size="sm" variant="ghost" className="text-[var(--accent-secondary)] hover:text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]" onClick={() => updateProgress(c.id, 100)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]" onClick={() => openDetail(c)}>
                  <FolderOpen className="h-3.5 w-3.5" />
                </Button>
              </div>
            </motion.div>
          );
        })}
        {filtered.length === 0 && <p className="text-sm text-[var(--text-muted)] col-span-full text-center py-8">暂无课程</p>}
      </div>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="bg-[var(--bg-surface)] border-[var(--border-default)] text-[var(--text-primary)] max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-[var(--text-primary)]">{selectedCourse?.title}</DialogTitle>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-[var(--text-muted)]" onClick={() => setDetailOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3 py-4">
              <div className="h-4 w-1/3 bg-[var(--bg-elevated)] rounded animate-pulse" />
              <div className="h-4 w-2/3 bg-[var(--bg-elevated)] rounded animate-pulse" />
              <div className="h-4 w-1/2 bg-[var(--bg-elevated)] rounded animate-pulse" />
            </div>
          ) : (
            <AnimatePresence>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 py-2">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="text-xs border-[var(--accent-primary)] text-[var(--accent-primary)]">
                    {typeLabels[courseDetail?.type] || courseDetail?.type || '-'}
                  </Badge>
                  <Badge variant="outline" className="text-xs border-[var(--text-muted)] text-[var(--text-muted)]">
                    {courseDetail?.category?.name || '-'}
                  </Badge>
                  <Badge variant="outline" className="text-xs border-[var(--accent-secondary)] text-[var(--accent-secondary)]">
                    {courseDetail?.duration || selectedCourse?.duration || 0}分钟
                  </Badge>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{courseDetail?.description || selectedCourse?.description || '暂无描述'}</p>

                <Card className="bg-[var(--bg-elevated)] border-[var(--border-default)]">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[var(--text-primary)] flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[var(--accent-primary)]" /> 课程资源
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {courseDetail?.resources && courseDetail.resources.length > 0 ? (
                      <div className="space-y-2">
                        {courseDetail.resources.map((r: any) => (
                          <motion.div key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center justify-between p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-default)]">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText className="h-4 w-4 text-[var(--text-muted)] flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm text-[var(--text-primary)] truncate">{r.name || r.title || '未命名资源'}</p>
                                <p className="text-xs text-[var(--text-muted)]">{resourceTypeLabels[r.type] || r.type || '其他'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge variant="outline" className={`text-[10px] ${resourceTypeColors[r.type] || resourceTypeColors.other}`}>
                                {resourceTypeLabels[r.type] || '其他'}
                              </Badge>
                              <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-[var(--accent-primary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]" onClick={() => downloadResource(r)}>
                                <Download className="h-4 w-4" />
                              </Button>
                              {r.type === 'video' && (
                                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-[var(--accent-purple)] hover:text-[var(--accent-purple)] hover:bg-[var(--bg-elevated)]">
                                  <Play className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--text-muted)] py-4 text-center">暂无课程资源</p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
