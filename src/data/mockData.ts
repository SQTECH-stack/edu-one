import type { User, Course, TeachingPlan, ExamQuestion, ExamPaper, VMTemplate, VMInstance, CareerPath, StudyProgress, ClusterNode, OperationLog, Category } from '@/types';

export const mockUsers: User[] = [
  { id: 'stu001', username: 'student01', name: '张三', role: 'student', email: 'stu01@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2024-01-15' },
  { id: 'stu002', username: 'student02', name: '李四', role: 'student', email: 'stu02@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2024-02-20' },
  { id: 'stu003', username: 'student03', name: '王五', role: 'student', email: 'stu03@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2024-03-10' },
  { id: 'stu004', username: 'student04', name: '赵六', role: 'student', email: 'stu04@example.com', avatar: '/avatar-default.svg', status: 'inactive', createdAt: '2024-04-05' },
  { id: 'tea001', username: 'teacher01', name: '陈教员', role: 'teacher', email: 'tea01@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2023-09-01' },
  { id: 'tea002', username: 'teacher02', name: '刘教员', role: 'teacher', email: 'tea02@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2023-10-15' },
  { id: 'adm001', username: 'admin01', name: '系统管理员', role: 'admin', email: 'admin@example.com', avatar: '/avatar-default.svg', status: 'active', createdAt: '2023-06-01' },
];

export const mockCourses: Course[] = [
  { id: 'c001', title: '网络安全基础', type: 'theory', category: '安全基础', description: '网络安全基本概念与原理', duration: 120, progress: 65, status: 'published', createdAt: '2024-01-10' },
  { id: 'c002', title: 'Web渗透测试实战', type: 'practical', category: '渗透测试', description: 'Web应用漏洞挖掘与利用', duration: 180, progress: 30, status: 'published', createdAt: '2024-02-15' },
  { id: 'c003', title: '密码学原理', type: 'theory', category: '密码学', description: '现代密码学基础理论', duration: 90, progress: 0, status: 'published', createdAt: '2024-03-01' },
  { id: 'c004', title: '应急响应演练', type: 'video', category: '应急响应', description: '安全事件应急响应流程', duration: 60, progress: 100, status: 'published', createdAt: '2024-01-20' },
  { id: 'c005', title: '漏洞分析进阶', type: 'practical', category: '漏洞分析', description: '高级漏洞利用技术', duration: 240, progress: 0, status: 'draft', createdAt: '2024-04-10' },
];

export const mockTeachingPlans: TeachingPlan[] = [
  { id: 'tp001', title: '2024春季网络安全培训', teacherId: 'tea001', courseIds: ['c001', 'c002', 'c004'], startDate: '2024-03-01', endDate: '2024-06-30', status: 'active', studentCount: 45, goal: '掌握基础网络安全技能' },
  { id: 'tp002', title: '渗透测试专项班', teacherId: 'tea002', courseIds: ['c002', 'c005'], startDate: '2024-05-01', endDate: '2024-08-31', status: 'draft', studentCount: 20, goal: '培养渗透测试专业人才' },
];

export const mockExamQuestions: ExamQuestion[] = [
  { id: 'q001', type: 'single', content: '以下哪个协议用于安全远程登录？', options: ['Telnet', 'SSH', 'FTP', 'HTTP'], answer: 'SSH', category: '网络安全基础', difficulty: 'easy', score: 5 },
  { id: 'q002', type: 'multiple', content: '常见的Web漏洞包括？', options: ['SQL注入', 'XSS', 'CSRF', 'DDoS'], answer: ['SQL注入', 'XSS', 'CSRF'], category: 'Web安全', difficulty: 'medium', score: 10 },
  { id: 'q003', type: 'judgment', content: 'MD5是一种对称加密算法。', options: ['正确', '错误'], answer: '错误', category: '密码学', difficulty: 'easy', score: 5 },
  { id: 'q004', type: 'fill', content: 'HTTP默认端口号是____。', options: [], answer: '80', category: '网络协议', difficulty: 'easy', score: 5 },
  { id: 'q005', type: 'practical', content: '利用Nmap扫描目标主机开放端口，并写出扫描命令。', options: [], answer: 'nmap -sV target_ip', category: '渗透测试', difficulty: 'hard', score: 25 },
];

export const mockExamPapers: ExamPaper[] = [
  { id: 'ep001', title: '网络安全基础测试A卷', questions: ['q001', 'q002', 'q003', 'q004'], duration: 60, totalScore: 100, passScore: 60, type: 'random', status: 'published', createdAt: '2024-03-01' },
  { id: 'ep002', title: '渗透测试综合评估', questions: ['q002', 'q005'], duration: 120, totalScore: 100, passScore: 60, type: 'manual', status: 'published', createdAt: '2024-04-01' },
];

export const mockVMTemplates: VMTemplate[] = [
  { id: 'vmt001', name: 'Kali Linux 2024', os: 'Linux', cpu: 4, memory: 8192, disk: 80, description: '渗透测试专用系统', status: 'available' },
  { id: 'vmt002', name: 'Windows Server 2019', os: 'Windows', cpu: 2, memory: 4096, disk: 60, description: '靶机环境', status: 'available' },
  { id: 'vmt003', name: 'Ubuntu 22.04 LTS', os: 'Linux', cpu: 2, memory: 4096, disk: 40, description: '基础Linux环境', status: 'available' },
];

export const mockVMInstances: VMInstance[] = [
  { id: 'vmi001', templateId: 'vmt001', name: 'Kali-01', ip: '10.0.1.101', status: 'running', userId: 'stu001', createdAt: '2024-05-01' },
  { id: 'vmi002', templateId: 'vmt002', name: 'WinTarget-01', ip: '10.0.1.102', status: 'running', userId: 'stu001', createdAt: '2024-05-01' },
  { id: 'vmi003', templateId: 'vmt001', name: 'Kali-02', ip: '10.0.1.103', status: 'stopped', userId: 'stu002', createdAt: '2024-05-02' },
];

export const mockCareerPaths: CareerPath[] = [
  { id: 'cp001', title: '渗透测试工程师', description: '从基础到高级的渗透测试技能路线', stages: [
    { name: '基础阶段', courses: ['c001', 'c003'], requiredScore: 80 },
    { name: '进阶阶段', courses: ['c002', 'c005'], requiredScore: 85 },
    { name: '实战阶段', courses: ['c004'], requiredScore: 90 },
  ], totalCourses: 5, completedCourses: 2 },
  { id: 'cp002', title: '安全运维工程师', description: '企业安全运维与应急响应路线', stages: [
    { name: '基础阶段', courses: ['c001', 'c004'], requiredScore: 75 },
    { name: '进阶阶段', courses: ['c003'], requiredScore: 80 },
  ], totalCourses: 3, completedCourses: 1 },
];

export const mockStudyProgress: StudyProgress[] = [
  { userId: 'stu001', courseId: 'c001', progress: 65, lastStudyAt: '2024-05-15', completed: false },
  { userId: 'stu001', courseId: 'c002', progress: 30, lastStudyAt: '2024-05-10', completed: false },
  { userId: 'stu001', courseId: 'c004', progress: 100, lastStudyAt: '2024-04-20', completed: true },
  { userId: 'stu002', courseId: 'c001', progress: 100, lastStudyAt: '2024-05-01', completed: true },
];

export const mockClusterNodes: ClusterNode[] = [
  { id: 'node01', name: 'Compute-Node-01', ip: '192.168.1.101', cpu: 32, memory: 128, disk: 2000, status: 'online', vmsRunning: 12, vmsTotal: 20, lastHeartbeat: '2024-05-20T10:00:00Z' },
  { id: 'node02', name: 'Compute-Node-02', ip: '192.168.1.102', cpu: 32, memory: 128, disk: 2000, status: 'online', vmsRunning: 8, vmsTotal: 20, lastHeartbeat: '2024-05-20T10:00:00Z' },
  { id: 'node03', name: 'Storage-Node-01', ip: '192.168.1.103', cpu: 16, memory: 64, disk: 8000, status: 'warning', vmsRunning: 0, vmsTotal: 0, lastHeartbeat: '2024-05-20T09:30:00Z' },
];

export const mockOperationLogs: OperationLog[] = [
  { id: 'log001', userId: 'adm001', username: 'admin01', action: '用户创建', target: 'student05', detail: '创建新学员账号', ip: '192.168.1.50', timestamp: '2024-05-20T09:00:00Z', level: 'info' },
  { id: 'log002', userId: 'tea001', username: 'teacher01', action: '教学计划发布', target: 'tp001', detail: '发布春季培训计划', ip: '192.168.1.51', timestamp: '2024-05-19T14:30:00Z', level: 'info' },
  { id: 'log003', userId: 'stu001', username: 'student01', action: '考试提交', target: 'ep001', detail: '提交基础测试答卷', ip: '192.168.1.60', timestamp: '2024-05-18T16:00:00Z', level: 'info' },
  { id: 'log004', userId: 'adm001', username: 'admin01', action: 'VM删除', target: 'vmi003', detail: '强制删除异常虚拟机', ip: '192.168.1.50', timestamp: '2024-05-17T11:00:00Z', level: 'warning' },
];

export const mockCategories: Category[] = [
  { id: 'cat001', name: '安全基础', type: 'course', description: '网络安全基础课程分类', sort: 1 },
  { id: 'cat002', name: '渗透测试', type: 'course', description: '渗透测试技术课程', sort: 2 },
  { id: 'cat003', name: '密码学', type: 'course', description: '密码学理论与应用', sort: 3 },
  { id: 'cat004', name: '应急响应', type: 'course', description: '安全事件应急响应', sort: 4 },
  { id: 'cat005', name: '漏洞分析', type: 'course', description: '漏洞挖掘与分析', sort: 5 },
];
