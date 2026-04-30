import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine
from app import models
from app.dependencies import get_password_hash

def seed():
    models.Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    # 检查是否已有数据
    if db.query(models.User).first():
        print("数据库已有数据，跳过种子")
        db.close()
        return
    
    # 用户
    users = [
        models.User(id='stu001', username='student01', password_hash=get_password_hash('123456'), name='张三', role='student', email='stu01@example.com'),
        models.User(id='stu002', username='student02', password_hash=get_password_hash('123456'), name='李四', role='student', email='stu02@example.com'),
        models.User(id='stu003', username='student03', password_hash=get_password_hash('123456'), name='王五', role='student', email='stu03@example.com'),
        models.User(id='stu004', username='student04', password_hash=get_password_hash('123456'), name='赵六', role='student', email='stu04@example.com', status='inactive'),
        models.User(id='tea001', username='teacher01', password_hash=get_password_hash('123456'), name='陈教员', role='teacher', email='tea01@example.com'),
        models.User(id='tea002', username='teacher02', password_hash=get_password_hash('123456'), name='刘教员', role='teacher', email='tea02@example.com'),
        models.User(id='adm001', username='admin01', password_hash=get_password_hash('123456'), name='系统管理员', role='admin', email='admin@example.com'),
    ]
    for u in users:
        db.add(u)
    db.commit()
    
    # 分类
    cats = [
        models.Category(id='cat001', name='安全基础', type='course', description='网络安全基础课程分类', sort=1),
        models.Category(id='cat002', name='渗透测试', type='course', description='渗透测试技术课程', sort=2),
        models.Category(id='cat003', name='密码学', type='course', description='密码学理论与应用', sort=3),
        models.Category(id='cat004', name='应急响应', type='course', description='安全事件应急响应', sort=4),
        models.Category(id='cat005', name='漏洞分析', type='course', description='漏洞挖掘与分析', sort=5),
    ]
    for c in cats:
        db.add(c)
    db.commit()
    
    # 课程
    courses = [
        models.Course(id='c001', title='网络安全基础', type='theory', category_id='cat001', description='网络安全基本概念与原理', duration=120, status='published'),
        models.Course(id='c002', title='Web渗透测试实战', type='practical', category_id='cat002', description='Web应用漏洞挖掘与利用', duration=180, status='published'),
        models.Course(id='c003', title='密码学原理', type='theory', category_id='cat003', description='现代密码学基础理论', duration=90, status='published'),
        models.Course(id='c004', title='应急响应演练', type='video', category_id='cat004', description='安全事件应急响应流程', duration=60, status='published'),
        models.Course(id='c005', title='漏洞分析进阶', type='practical', category_id='cat005', description='高级漏洞利用技术', duration=240, status='draft'),
    ]
    for c in courses:
        db.add(c)
    db.commit()
    
    # 教学计划
    tp1 = models.TeachingPlan(id='tp001', title='2024春季网络安全培训', teacher_id='tea001', start_date='2024-03-01', end_date='2024-06-30', status='active', student_count=45, goal='掌握基础网络安全技能')
    tp2 = models.TeachingPlan(id='tp002', title='渗透测试专项班', teacher_id='tea002', start_date='2024-05-01', end_date='2024-08-31', status='draft', student_count=20, goal='培养渗透测试专业人才')
    db.add(tp1)
    db.add(tp2)
    db.commit()
    tp1.courses.append(courses[0])
    tp1.courses.append(courses[1])
    tp1.courses.append(courses[3])
    tp1.students.append(users[0])
    tp1.students.append(users[1])
    tp2.courses.append(courses[1])
    tp2.courses.append(courses[4])
    tp2.students.append(users[2])
    db.commit()
    
    # 题目
    qs = [
        models.ExamQuestion(id='q001', type='single', content='以下哪个协议用于安全远程登录？', options=['Telnet','SSH','FTP','HTTP'], answer='SSH', category='网络安全基础', difficulty='easy', score=5),
        models.ExamQuestion(id='q002', type='multiple', content='常见的Web漏洞包括？', options=['SQL注入','XSS','CSRF','DDoS'], answer='["SQL注入","XSS","CSRF"]', category='Web安全', difficulty='medium', score=10),
        models.ExamQuestion(id='q003', type='judgment', content='MD5是一种对称加密算法。', options=['正确','错误'], answer='错误', category='密码学', difficulty='easy', score=5),
        models.ExamQuestion(id='q004', type='fill', content='HTTP默认端口号是____。', options=[], answer='80', category='网络协议', difficulty='easy', score=5),
        models.ExamQuestion(id='q005', type='practical', content='利用Nmap扫描目标主机开放端口，并写出扫描命令。', options=[], answer='nmap -sV target_ip', category='渗透测试', difficulty='hard', score=25),
    ]
    for q in qs:
        db.add(q)
    db.commit()
    
    # 试卷
    ep1 = models.ExamPaper(id='ep001', title='网络安全基础测试A卷', duration=60, total_score=100, pass_score=60, type='random', status='published')
    ep2 = models.ExamPaper(id='ep002', title='渗透测试综合评估', duration=120, total_score=100, pass_score=60, type='manual', status='published')
    db.add(ep1)
    db.add(ep2)
    db.commit()
    ep1.questions.append(qs[0])
    ep1.questions.append(qs[1])
    ep1.questions.append(qs[2])
    ep1.questions.append(qs[3])
    ep2.questions.append(qs[1])
    ep2.questions.append(qs[4])
    db.commit()
    
    # VM模板
    vms = [
        models.VMTemplate(id='vmt001', name='Kali Linux 2024', os='Linux', cpu=4, memory=8192, disk=80, description='渗透测试专用系统'),
        models.VMTemplate(id='vmt002', name='Windows Server 2019', os='Windows', cpu=2, memory=4096, disk=60, description='靶机环境'),
        models.VMTemplate(id='vmt003', name='Ubuntu 22.04 LTS', os='Linux', cpu=2, memory=4096, disk=40, description='基础Linux环境'),
    ]
    for v in vms:
        db.add(v)
    db.commit()
    
    # VM实例
    vmi = [
        models.VMInstance(id='vmi001', template_id='vmt001', name='Kali-01', ip='10.0.1.101', status='running', user_id='stu001'),
        models.VMInstance(id='vmi002', template_id='vmt002', name='WinTarget-01', ip='10.0.1.102', status='running', user_id='stu001'),
        models.VMInstance(id='vmi003', template_id='vmt001', name='Kali-02', ip='10.0.1.103', status='stopped', user_id='stu002'),
    ]
    for v in vmi:
        db.add(v)
    db.commit()
    
    # 集群节点
    nodes = [
        models.ClusterNode(id='node01', name='Compute-Node-01', ip='192.168.1.101', cpu=32, memory=128, disk=2000, status='online', vms_running=12, vms_total=20),
        models.ClusterNode(id='node02', name='Compute-Node-02', ip='192.168.1.102', cpu=32, memory=128, disk=2000, status='online', vms_running=8, vms_total=20),
        models.ClusterNode(id='node03', name='Storage-Node-01', ip='192.168.1.103', cpu=16, memory=64, disk=8000, status='warning', vms_running=0, vms_total=0),
    ]
    for n in nodes:
        db.add(n)
    db.commit()
    
    # 职业路径
    cp1 = models.CareerPath(id='cp001', title='渗透测试工程师', description='从基础到高级的渗透测试技能路线', total_courses=5, completed_courses=2)
    cp2 = models.CareerPath(id='cp002', title='安全运维工程师', description='企业安全运维与应急响应路线', total_courses=3, completed_courses=1)
    db.add(cp1)
    db.add(cp2)
    db.commit()
    
    s1 = models.CareerPathStage(id='s001', path_id='cp001', name='基础阶段', required_score=80, sort=1)
    s2 = models.CareerPathStage(id='s002', path_id='cp001', name='进阶阶段', required_score=85, sort=2)
    s3 = models.CareerPathStage(id='s003', path_id='cp001', name='实战阶段', required_score=90, sort=3)
    s4 = models.CareerPathStage(id='s004', path_id='cp002', name='基础阶段', required_score=75, sort=1)
    s5 = models.CareerPathStage(id='s005', path_id='cp002', name='进阶阶段', required_score=80, sort=2)
    for s in [s1,s2,s3,s4,s5]:
        db.add(s)
    db.commit()
    s1.courses.append(courses[0])
    s1.courses.append(courses[2])
    s2.courses.append(courses[1])
    s2.courses.append(courses[4])
    s3.courses.append(courses[3])
    s4.courses.append(courses[0])
    s4.courses.append(courses[3])
    s5.courses.append(courses[2])
    db.commit()
    
    # 学习进度
    sp = [
        models.StudyProgress(user_id='stu001', course_id='c001', progress=65, completed=False),
        models.StudyProgress(user_id='stu001', course_id='c002', progress=30, completed=False),
        models.StudyProgress(user_id='stu001', course_id='c004', progress=100, completed=True),
        models.StudyProgress(user_id='stu002', course_id='c001', progress=100, completed=True),
    ]
    for s in sp:
        db.add(s)
    db.commit()
    
    # 日志
    logs = [
        models.OperationLog(id='log001', user_id='adm001', username='admin01', action='用户创建', target='student05', detail='创建新学员账号', ip='192.168.1.50', level='info'),
        models.OperationLog(id='log002', user_id='tea001', username='teacher01', action='教学计划发布', target='tp001', detail='发布春季培训计划', ip='192.168.1.51', level='info'),
        models.OperationLog(id='log003', user_id='stu001', username='student01', action='考试提交', target='ep001', detail='提交基础测试答卷', ip='192.168.1.60', level='info'),
        models.OperationLog(id='log004', user_id='adm001', username='admin01', action='VM删除', target='vmi003', detail='强制删除异常虚拟机', ip='192.168.1.50', level='warning'),
    ]
    for l in logs:
        db.add(l)
    db.commit()
    
    # 课表
    from datetime import datetime, timedelta
    now = datetime.utcnow()
    scheds = [
        models.Schedule(title='网络安全基础-第1课', teacher_id='tea001', course_id='c001', start_time=now+timedelta(days=1), end_time=now+timedelta(days=1, hours=2), location='教室A301', type='course'),
        models.Schedule(title='Web渗透测试-实验课', teacher_id='tea002', course_id='c002', start_time=now+timedelta(days=2), end_time=now+timedelta(days=2, hours=3), location='实验室B205', type='lab'),
    ]
    for s in scheds:
        db.add(s)
    db.commit()
    
    print("种子数据插入完成")
    db.close()

if __name__ == "__main__":
    seed()
