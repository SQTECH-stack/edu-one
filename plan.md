# 网络教学靶场系统 — 实施计划

## 项目概述
构建一个前后端分离的网络教学靶场平台，支持三大用户角色（学员/教师/管理员），涵盖教学管理、在线考试、虚拟化实操、职业路径、运维监控等核心模块。

## 技术栈选型
- **前端**: React 18 + TypeScript + Tailwind CSS + shadcn/ui + Recharts(图表)
- **后端**: Node.js + Express + TypeScript (或 Python FastAPI)
- **数据库**: PostgreSQL (主库) + Redis (缓存/会话)
- **虚拟化**: Docker API + WebSocket (终端) + 自定义靶场调度
- **认证**: JWT + RBAC 权限控制

## 阶段划分

### Stage 1 — 需求分析与架构设计
- 梳理全部功能模块的依赖关系
- 设计数据库ER图（核心实体：User, Course, Exam, VMInstance, Schedule, Path等）
- 设计API接口规范
- 设计前端路由与页面结构
- 输出：design.md（系统设计文档）

### Stage 2 — 基础框架搭建
- 搭建React + TypeScript + Tailwind + shadcn/ui 前端框架
- 搭建Node.js/Express 后端框架
- 配置PostgreSQL + Redis
- 实现JWT认证与RBAC权限中间件
- 实现基础布局（三端导航、路由守卫）
- 输出：可运行的基础框架

### Stage 3 — 核心模块开发（并行）
3A — 用户与权限管理模块（管理员后台）
3B — 教学计划与课表管理模块（教师端）
3C — 考试与题库管理模块（教师端+学员端）
3D — 虚拟化靶场与实操模块（核心难点）
3E — 学情统计与教学看板模块（数据可视化）
3F — 职业路径管理模块

### Stage 4 — 前后端集成与联调
- 对接所有API接口
- 实现WebSocket终端（SSH/RDP）
- 虚拟化调度联调
- 考试流程完整联调

### Stage 5 — 系统运维与管理模块
- 日志审计功能
- 集群节点管理
- 系统设置与许可管理
- 分类管理（CRUD）

### Stage 6 — 测试优化与部署
- UI/UX细节打磨
- 响应式适配
- 性能优化
- 构建部署

## 技能加载策略
- Stage 2-6: `vibecoding-webapp-swarm` — 提供React+Tailwind+shadcn构建指南
- 所有前端构建严格遵循vibecoding-webapp-swarm的规范

## 数据库核心实体
```
users (id, username, email, password_hash, role, avatar, status, created_at)
courses (id, name, type, category, difficulty, hours, description, status)
teaching_plans (id, name, term, target, start_date, end_date, status, creator_id)
plan_courses (id, plan_id, course_id, sequence, scheduled_hours)
schedules (id, plan_id, user_id, day_of_week, time_slot, course_id)
exams (id, title, type, start_time, end_time, duration, total_score, status)
questions (id, type, content, options, answer, score, category, difficulty)
exam_papers (id, exam_id, paper_type, questions_json, total_score)
exam_records (id, exam_id, user_id, score, answers, start_time, end_time, status)
vm_templates (id, name, image_ref, os_type, specs, category)
vm_instances (id, template_id, user_id, status, ip, port, created_at)
paths (id, name, direction, type, difficulty, description)
path_items (id, path_id, item_type, item_id, sequence)
study_progress (id, user_id, item_type, item_id, progress, status)
clusters (id, name, node_ip, status, cpu, memory, disk)
operation_logs (id, user_id, action, target, ip, created_at)
```

## 页面结构
### 前台（学员）
- 首页 / Dashboard
- 我的课表
- 课程学习（理论/视频/实操入口）
- 考试中心（考试列表/答题/成绩回顾）
- 职业路径
- 靶场实操（VM终端）
- 个人中心

### 教师端
- 教学看板
- 教学计划管理
- 课表编排
- 学员学情监控
- 在线答疑
- 题库管理
- 组卷管理
- 考试管理

### 管理后台
- 系统首页/Dashboard
- 用户管理（批量导入/密码修改）
- 课程管理
- 分类管理
- 靶机/镜像管理
- 集群节点管理
- 实例运维
- 日志审计
- 系统设置（软件信息/权限/许可/升级）

## 风险点
1. **虚拟化实操模块**：靶机生命周期管理、Web终端集成复杂度较高，采用模拟实现+接口预留策略
2. **并发考试**：多人同时考核需要事务控制，通过乐观锁实现
3. **数据量**：题库4200+题目，采用分页+虚拟滚动

## 质量目标
- 界面美观：采用indigo/slate配色方案，卡片式布局，数据可视化图表
- 功能完备：所有需求点均有对应界面和交互
- 交互流畅：页面切换、数据加载、表单提交均有loading和反馈
- 权限严格：路由级+按钮级权限控制
