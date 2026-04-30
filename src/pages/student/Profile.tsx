import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { UserCircle, Save, Upload, Award, Clock, BookOpen, Star, Shield, Zap, Target, Trophy, Medal } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';

const mockAchievements = [
  { id: '1', name: '初出茅庐', description: '完成第一门课程', icon: Star, color: 'text-[var(--accent-primary)]', bg: 'bg-[var(--accent-primary)]/10', unlocked: true },
  { id: '2', name: '学霸', description: '考试平均分超过90分', icon: Trophy, color: 'text-[var(--accent-secondary)]', bg: 'bg-[var(--accent-secondary)]/10', unlocked: true },
  { id: '3', name: '实践达人', description: '完成10次实验', icon: Zap, color: 'text-[var(--accent-tertiary)]', bg: 'bg-[var(--accent-tertiary)]/10', unlocked: true },
  { id: '4', name: '安全卫士', description: '通过网络安全认证', icon: Shield, color: 'text-[var(--accent-purple)]', bg: 'bg-[var(--accent-purple)]/10', unlocked: false },
  { id: '5', name: '百折不挠', description: '连续学习30天', icon: Target, color: 'text-[var(--accent-danger)]', bg: 'bg-[var(--accent-danger)]/10', unlocked: false },
  { id: '6', name: '大师', description: '完成所有职业路径', icon: Medal, color: 'text-[var(--accent-primary)]', bg: 'bg-[var(--accent-primary)]/10', unlocked: false },
];

const mockTimeline = [
  { id: '1', title: '注册账号', time: '2024-01-15', icon: UserCircle, color: 'var(--accent-primary)' },
  { id: '2', title: '完成《网络安全基础》', time: '2024-02-10', icon: BookOpen, color: 'var(--accent-secondary)' },
  { id: '3', title: '第一次考试通过', time: '2024-02-20', icon: Award, color: 'var(--accent-tertiary)' },
  { id: '4', title: '创建第一台虚拟机', time: '2024-03-05', icon: Zap, color: 'var(--accent-purple)' },
  { id: '5', title: '学习时长超过100小时', time: '2024-04-01', icon: Clock, color: 'var(--accent-primary)' },
];

export default function StudentProfile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', password: '' });
  const [avatarPreview, setAvatarPreview] = useState<string>(user?.avatar || '');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    try {
      const body: any = { name: form.name, email: form.email };
      if (form.password) body.password = form.password;
      await api.put(`/users/${user?.id}`, body);
      toast.success('保存成功');
    } catch (e: any) { toast.error(e.message); }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const localUrl = URL.createObjectURL(file);
    setAvatarPreview(localUrl);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('course_id', 'avatar');

    setUploading(true);
    try {
      await api.upload('/files/upload', formData);
      toast.success('头像上传成功');
    } catch (err: any) {
      toast.error(err.message || '上传失败');
      setAvatarPreview(user?.avatar || '');
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">个人中心</h1>

      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar className="h-16 w-16 border-2 border-[var(--border-default)]">
                <AvatarImage src={avatarPreview} />
                <AvatarFallback className="bg-[var(--bg-elevated)] text-[var(--text-primary)] text-xl">
                  {user?.name?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <button
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center shadow hover:opacity-90"
                title="上传头像"
              >
                <Upload className="h-3 w-3" />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </div>
            <div>
              <CardTitle className="text-[var(--text-primary)]">{user?.name || '用户'}</CardTitle>
              <p className="text-sm text-[var(--text-secondary)]">{user?.username || '-'}</p>
              <div className="flex gap-2 mt-1">
                <Badge variant="outline" className="text-[10px] border-[var(--accent-primary)] text-[var(--accent-primary)]">学生</Badge>
                <Badge variant="outline" className="text-[10px] border-[var(--accent-secondary)] text-[var(--accent-secondary)]">在线</Badge>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">姓名</label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">邮箱</label>
            <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">新密码（留空不修改）</label>
            <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--text-primary)]" />
          </div>
          <Button onClick={handleSave} disabled={uploading} className="bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:opacity-90">
            <Save className="h-4 w-4 mr-1" /> 保存
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader>
          <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--accent-primary)]" /> 学习成就
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {mockAchievements.map((ach, i) => {
              const Icon = ach.icon;
              return (
                <motion.div
                  key={ach.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className={`relative rounded-lg border p-3 text-center ${ach.unlocked ? 'border-[var(--border-default)] bg-[var(--bg-elevated)]' : 'border-[var(--border-default)] bg-[var(--bg-surface)] opacity-50'}`}
                >
                  {!ach.unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg-surface)]/50 rounded-lg">
                      <span className="text-xs text-[var(--text-muted)]">未解锁</span>
                    </div>
                  )}
                  <div className={`w-10 h-10 rounded-full ${ach.bg} flex items-center justify-center mx-auto mb-2`}>
                    <Icon className={`h-5 w-5 ${ach.color}`} />
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{ach.name}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{ach.description}</p>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-[var(--bg-surface)] border-[var(--border-default)]">
        <CardHeader>
          <CardTitle className="text-[var(--text-primary)] text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--accent-secondary)]" /> 学习轨迹
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-0">
            {mockTimeline.map((item, i) => {
              const Icon = item.icon;
              const isLast = i === mockTimeline.length - 1;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="relative pl-8 pb-6 last:pb-0"
                >
                  {!isLast && (
                    <div className="absolute left-[11px] top-6 bottom-0 w-0.5 bg-[var(--border-default)]" />
                  )}
                  <div className="absolute left-0 top-0 w-6 h-6 rounded-full border-2 border-[var(--border-default)] bg-[var(--bg-surface)] flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4" style={{ color: item.color }} />
                      <span className="text-sm text-[var(--text-primary)]">{item.title}</span>
                    </div>
                    <span className="text-xs text-[var(--text-muted)]">{item.time}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
