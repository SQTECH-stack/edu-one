import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, User, Lock, BookOpen, ClipboardCheck, Monitor, BarChart3, RefreshCw } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import type { UserRole } from '@/types';

const roles: { key: UserRole; label: string }[] = [
  { key: 'student', label: '学员' },
  { key: 'teacher', label: '教员' },
  { key: 'admin', label: '管理员' },
];

const featureTags = [
  { icon: <BookOpen size={14} />, label: '教学管理' },
  { icon: <ClipboardCheck size={14} />, label: '能力考核' },
  { icon: <Monitor size={14} />, label: '虚拟仿真' },
  { icon: <BarChart3 size={14} />, label: '学情统计' },
];

function NetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<{ x: number; y: number; vx: number; vy: number; size: number }[]>([]);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const nodeCount = 36;
    nodesRef.current = Array.from({ length: nodeCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      size: 3 + Math.random() * 3,
    }));

    const draw = () => {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const nodes = nodesRef.current;

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0) n.x = canvas.width;
        if (n.x > canvas.width) n.x = 0;
        if (n.y < 0) n.y = canvas.height;
        if (n.y > canvas.height) n.y = 0;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.6)';
        ctx.fill();
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            const alpha = 0.15 * (1 - dist / 120);
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }}
    />
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, role } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [error, setError] = useState('');
  const [captchaCode, setCaptchaCode] = useState('X7K9');
  const [refreshing, setRefreshing] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAuthenticated && role) {
      if (role === 'student') navigate('/student/dashboard', { replace: true });
      else if (role === 'teacher') navigate('/teacher/dashboard', { replace: true });
      else if (role === 'admin') navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => usernameRef.current?.focus(), 600);
    return () => clearTimeout(timer);
  }, []);

  const handleRefreshCaptcha = () => {
    setRefreshing(true);
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    setTimeout(() => {
      setCaptchaCode(code);
      setRefreshing(false);
    }, 400);
  };

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 300);
      setError('请填写账号和密码');
      return;
    }
    if (selectedRole === 'admin' && !captcha.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 300);
      setError('请填写验证码');
      return;
    }
    setLoading(true);
    const result = await login(username, password, selectedRole);
    setLoading(false);
    if (!result.success) {
      setError(result.message || '登录失败');
      setShake(true);
      setTimeout(() => setShake(false), 300);
    } else {
      if (rememberMe) localStorage.setItem('rememberMe', JSON.stringify({ username, role: selectedRole }));
      if (selectedRole === 'student') navigate('/student/dashboard');
      else if (selectedRole === 'teacher') navigate('/teacher/dashboard');
      else navigate('/admin/dashboard');
    }
  }, [username, password, selectedRole, captcha, rememberMe, login, navigate]);

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-base)] flex">
      <div className="hidden md:block w-[55%] relative overflow-hidden">
        <img
          src="/login-hero-bg.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to right, rgba(10,15,28,0.9) 0%, rgba(10,15,28,0.6) 100%)' }}
        />
        <NetworkCanvas />

        <div className="relative z-10 flex flex-col justify-center h-full px-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
          >
            <img src="/logo-main.svg" alt="logo" className="w-40 mb-8" />
            <h1 className="text-[36px] font-bold text-[var(--text-primary)] leading-tight tracking-tight">
              网络靶场教学平台
            </h1>
            <p className="mt-3 text-[16px] text-[var(--text-secondary)] leading-relaxed">
              安全技能训练 · 攻防实战演练 · 能力考核认证
            </p>
          </motion.div>

          <motion.div
            className="absolute bottom-12 left-16 flex gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            {featureTags.map((tag, i) => (
              <motion.div
                key={tag.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + i * 0.15, duration: 0.3 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-muted)] text-xs"
              >
                {tag.icon}
                <span>{tag.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 relative">
        <div className="absolute inset-0 md:hidden">
          <img src="/login-hero-bg.jpg" alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'rgba(10,15,28,0.85)' }} />
        </div>

        <motion.div
          className="relative z-10 w-full max-w-[420px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2, ease: [0, 0, 0.2, 1] as [number, number, number, number] }}
        >
          <div className="bg-[var(--bg-input)] rounded-xl p-1.5 flex mb-8">
            {roles.map((r) => (
              <button
                key={r.key}
                onClick={() => setSelectedRole(r.key)}
                className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 ${
                  selectedRole === r.key
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <motion.h2
            className="text-[28px] font-semibold text-[var(--text-primary)] text-center mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            欢迎登录
          </motion.h2>

          <AnimatePresence mode="wait">
            <motion.form
              key={selectedRole}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSubmit}
              className="space-y-5"
            >
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <label className="block text-sm text-[var(--text-secondary)] mb-1.5">账号</label>
                <div className="relative">
                  <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    ref={usernameRef}
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入账号"
                    className="w-full h-11 pl-10 pr-4 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)] transition-colors"
                  />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <label className="block text-sm text-[var(--text-secondary)] mb-1.5">密码</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="w-full h-11 pl-10 pr-10 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </motion.div>

              <AnimatePresence>
                {selectedRole === 'admin' && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <label className="block text-sm text-[var(--text-secondary)] mb-1.5">验证码</label>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={captcha}
                        onChange={(e) => setCaptcha(e.target.value)}
                        placeholder="请输入验证码"
                        maxLength={4}
                        className="flex-1 h-11 px-4 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-lg text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-active)] transition-colors"
                      />
                      <div className="relative w-[40%] h-11 bg-[var(--bg-elevated)] rounded-lg flex items-center justify-center border border-[var(--border-default)] overflow-hidden">
                        <span className="font-mono text-lg tracking-widest text-[var(--accent-primary)] select-none">
                          {captchaCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleRefreshCaptcha}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border-default)] bg-[var(--bg-input)] text-[var(--accent-primary)] focus:ring-[rgba(34,211,238,0.40)]"
                  />
                  <span className="text-sm text-[var(--text-secondary)]">记住我</span>
                </label>
                <button type="button" className="text-sm text-[var(--accent-primary)] hover:underline">
                  忘记密码？
                </button>
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm text-[var(--accent-danger)] text-center"
                >
                  {error}
                </motion.p>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                className={`w-full h-12 rounded-lg font-medium text-sm text-[#0A0F1C] gradient-accent hover:brightness-110 transition-all shadow-[0_2px_8px_rgba(34,211,238,0.25)] ${
                  shake ? 'animate-shake' : ''
                } ${loading ? 'opacity-70 pointer-events-none' : ''}`}
                whileTap={{ scale: 0.98 }}
              >
                {loading ? '登录中...' : '登录'}
              </motion.button>
            </motion.form>
          </AnimatePresence>

          <p className="mt-8 text-center text-xs text-[var(--text-muted)]">
            &copy; 2024 网络靶场教学平台 v3.2.1
          </p>
        </motion.div>
      </div>
    </div>
  );
}
