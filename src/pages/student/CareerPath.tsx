import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Route, Target, CheckCircle2, Circle, TrendingUp, Award, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts';

const COLORS = [
  'var(--accent-primary)',
  'var(--accent-secondary)',
  'var(--accent-tertiary)',
  'var(--accent-purple)',
  'var(--accent-danger)',
];

const mockSkillData = [
  { skill: '网络安全', value: 75 },
  { skill: '渗透测试', value: 60 },
  { skill: '密码学', value: 50 },
  { skill: '应急响应', value: 65 },
  { skill: '安全运维', value: 80 },
  { skill: '代码审计', value: 45 },
];

export default function CareerPathPage() {
  const [paths, setPaths] = useState<any[]>([]);
  const [progress, setProgress] = useState<any[]>([]);

  useEffect(() => {
    api.get('/career-paths').then(setPaths);
    api.get('/progress').then(setProgress);
  }, []);

  const getCourseProgress = (cid: string) => {
    const p = progress.find((x) => x.course_id === cid);
    return p ? p.progress : 0;
  };

  const overallStats = useMemo(() => {
    let totalCourses = 0;
    let completedCourses = 0;
    let totalStages = 0;
    let completedStages = 0;

    paths.forEach((cp) => {
      cp.stages?.forEach((stage: any) => {
        totalStages++;
        const stageCourses = stage.courses?.length || 0;
        const stageCompleted = stage.courses?.filter((c: any) => getCourseProgress(c.id) >= 100).length || 0;
        totalCourses += stageCourses;
        completedCourses += stageCompleted;
        if (stageCourses > 0 && stageCompleted === stageCourses) completedStages++;
      });
    });

    return { totalCourses, completedCourses, totalStages, completedStages };
  }, [paths, progress]);

  const overallProgress = useMemo(() => {
    if (overallStats.totalCourses === 0) return 0;
    return Math.round((overallStats.completedCourses / overallStats.totalCourses) * 100);
  }, [overallStats]);

  const pathDonutData = useMemo(() => {
    return paths.map((cp) => {
      let total = 0;
      let completed = 0;
      cp.stages?.forEach((stage: any) => {
        stage.courses?.forEach((c: any) => {
          total++;
          if (getCourseProgress(c.id) >= 100) completed++;
        });
      });
      return { name: cp.title, value: completed };
    }).filter((d) => d.value > 0);
  }, [paths, progress]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">职业路径</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--accent-primary)]" /> 总进度
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={[{ name: '已完成', value: overallStats.completedCourses }, { name: '未完成', value: overallStats.totalCourses - overallStats.completedCourses }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  <Cell fill="var(--accent-secondary)" />
                  <Cell fill="var(--bg-elevated)" />
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '0.5rem',
                    color: 'var(--text-primary)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="text-center -mt-4">
              <p className="text-3xl font-bold text-[var(--accent-secondary)]">{overallProgress}%</p>
              <p className="text-xs text-[var(--text-muted)]">{overallStats.completedCourses}/{overallStats.totalCourses} 课程</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)] lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--accent-purple)]" /> 技能雷达
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={mockSkillData}>
                <PolarGrid stroke="var(--border-default)" />
                <PolarAngleAxis dataKey="skill" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Radar
                  name="当前能力"
                  dataKey="value"
                  stroke="var(--accent-primary)"
                  fill="var(--accent-primary)"
                  fillOpacity={0.2}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '0.5rem',
                    color: 'var(--text-primary)',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <Award className="h-5 w-5 text-[var(--accent-primary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{paths.length}</p>
              <p className="text-xs text-[var(--text-muted)]">职业路径</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <CheckCircle2 className="h-5 w-5 text-[var(--accent-secondary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{overallStats.completedStages}</p>
              <p className="text-xs text-[var(--text-muted)]">已完成阶段</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <Route className="h-5 w-5 text-[var(--accent-tertiary)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{overallStats.totalStages}</p>
              <p className="text-xs text-[var(--text-muted)]">总阶段数</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardContent className="pt-4 pb-4 text-center">
              <TrendingUp className="h-5 w-5 text-[var(--accent-purple)] mx-auto mb-1" />
              <p className="text-2xl font-bold text-[var(--text-primary)]">{overallProgress}%</p>
              <p className="text-xs text-[var(--text-muted)]">整体完成度</p>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {pathDonutData.length > 0 && (
        <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
          <CardHeader>
            <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-[var(--accent-secondary)]" /> 各路径完成课程数
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={pathDonutData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {pathDonutData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '0.5rem',
                    color: 'var(--text-primary)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="space-y-6">
        {paths.map((cp) => (
          <Card key={cp.id} className="bg-[var(--bg-surface)] border-[var(--border-default)]">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Route className="h-6 w-6 text-[var(--accent-primary)]" />
                <div>
                  <CardTitle className="text-[var(--text-primary)] text-lg">{cp.title}</CardTitle>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{cp.description}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {cp.stages?.map((stage: any, si: number) => (
                <div key={stage.id} className="relative pl-6 border-l-2 border-[var(--border-default)] last:border-transparent">
                  <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-[var(--bg-surface)] border-2 border-[var(--accent-primary)] flex items-center justify-center">
                    <span className="text-[10px] text-[var(--accent-primary)] font-bold">{si + 1}</span>
                  </div>
                  <div className="pb-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="h-4 w-4 text-[var(--accent-tertiary)]" />
                      <span className="text-sm font-medium text-[var(--text-primary)]">{stage.name}</span>
                      <span className="text-xs text-[var(--text-muted)]">要求 {stage.required_score}分</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {stage.courses?.map((c: any) => {
                        const p = getCourseProgress(c.id);
                        return (
                          <div key={c.id} className="flex items-center gap-2 p-2 rounded bg-[var(--bg-input)] border border-[var(--border-default)]">
                            {p >= 100 ? <CheckCircle2 className="h-4 w-4 text-[var(--accent-secondary)] flex-shrink-0" /> : <Circle className="h-4 w-4 text-[var(--text-muted)] flex-shrink-0" />}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-[var(--text-secondary)] truncate">{c.title}</p>
                              <Progress value={p} className="h-1.5 mt-1 bg-[var(--bg-surface)]" />
                            </div>
                            <span className="text-xs text-[var(--text-muted)] flex-shrink-0">{p}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
        {paths.length === 0 && <p className="text-center text-sm text-[var(--text-muted)] py-8">暂无职业路径</p>}
      </div>
    </motion.div>
  );
}
