import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { generateToken } from '../api/lib/jwt';
import authRoutes from '../api/routes/auth';
import projectRoutes from '../api/routes/projects';
import userRoutes from '../api/routes/users';
import { authenticateToken } from '../api/middleware/auth';

// 设置环境变量
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRES_IN = '24h';
process.env.NODE_ENV = 'test';

const prisma = new PrismaClient();

// 创建测试应用
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // 注册路由
  app.use('/api/auth', authRoutes);
  app.use('/api/projects', authenticateToken, projectRoutes);
  app.use('/api/users', authenticateToken, userRoutes);
  
  return app;
};

const app = createTestApp();

// 测试数据
const testUsers = {
  admin: {
    id: 'test-admin-id',
    email: 'testadmin@example.com',
    username: 'testadmin',
    password: 'admin123',
    name: 'Test Admin',
    role: 'ADMIN' as const
  },
  user: {
    id: 'test-user-id',
    email: 'testuser@example.com',
    username: 'testuser',
    password: 'user123',
    name: 'Test User',
    role: 'USER' as const
  }
};

let adminToken: string;
let userToken: string;
let testProjectId: string;

describe('系统功能全面测试', () => {
  beforeAll(async () => {
    // 清理测试数据
    await prisma.project.deleteMany({ where: { ownerId: { in: [testUsers.admin.id, testUsers.user.id] } } });
    await prisma.user.deleteMany({ where: { id: { in: [testUsers.admin.id, testUsers.user.id] } } });
    
    // 创建测试用户
    const hashedAdminPassword = await bcrypt.hash(testUsers.admin.password, 10);
    const hashedUserPassword = await bcrypt.hash(testUsers.user.password, 10);
    
    await prisma.user.create({
      data: {
        id: testUsers.admin.id,
        email: testUsers.admin.email,
        username: testUsers.admin.username,
        password: hashedAdminPassword,
        name: testUsers.admin.name,
        role: testUsers.admin.role
      }
    });
    
    await prisma.user.create({
      data: {
        id: testUsers.user.id,
        email: testUsers.user.email,
        username: testUsers.user.username,
        password: hashedUserPassword,
        name: testUsers.user.name,
        role: testUsers.user.role
      }
    });
    
    // 生成测试token
    adminToken = generateToken({
      id: testUsers.admin.id,
      email: testUsers.admin.email,
      role: testUsers.admin.role
    });
    userToken = generateToken({
      id: testUsers.user.id,
      email: testUsers.user.email,
      role: testUsers.user.role
    });
  });
  
  afterAll(async () => {
    // 清理测试数据
    try {
      await prisma.project.deleteMany({ where: { ownerId: { in: [testUsers.admin.id, testUsers.user.id] } } });
      await prisma.user.deleteMany({ where: { id: { in: [testUsers.admin.id, testUsers.user.id] } } });
    } catch (error) {
      console.log('清理测试数据时出错:', error);
    }
  });
  
  describe('登录功能测试', () => {
    test('管理员登录成功', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUsers.admin.email,
          password: testUsers.admin.password
        });
      
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(testUsers.admin.email);
      expect(response.body.data.user.role).toBe('ADMIN');
    });
    
    test('普通用户登录成功', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUsers.user.email,
          password: testUsers.user.password
        });
      
      expect(response.status).toBe(200);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(testUsers.user.email);
      expect(response.body.data.user.role).toBe('USER');
    });
    
    test('错误密码登录失败', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUsers.user.email,
          password: 'wrongpassword'
        });
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
    
    test('不存在的用户登录失败', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password'
        });
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });
  });
  
  describe('用户信息获取测试', () => {
    test('获取当前用户信息', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.data.email).toBe(testUsers.user.email);
      expect(response.body.data.role).toBe('USER');
    });
    
    test('无token获取用户信息失败', async () => {
      const response = await request(app)
        .get('/api/auth/me');
      
      expect(response.status).toBe(401);
    });
    
    test('无效token获取用户信息失败', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(403);
    });
  });
  
  describe('项目管理功能测试', () => {
    test('创建新项目', async () => {
      const projectData = {
        name: '测试项目',
        description: '这是一个测试项目',
        status: 'PLANNING',
        priority: 'HIGH',
        budget: 100000,
        projectIntro: '项目简介',
        supportTime: '2024-2025',
        projectOwnership: '公司内部',
        contractAmount: 120000,
        materialCost: 30000,
        deliveryCost: 20000,
        weeklyWork: '本周完成需求分析',
        nextWeekPlan: '下周开始设计阶段'
      };
      
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send(projectData);
      
      expect(response.status).toBe(201);
      expect(response.body.project.name).toBe(projectData.name);
      expect(response.body.project.ownerId).toBe(testUsers.user.id);
      
      testProjectId = response.body.project.id;
    });
    
    test('获取项目列表', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(200);
      expect(Array.isArray(response.body.projects)).toBe(true);
      expect(response.body.projects.length).toBeGreaterThan(0);
    });
    
    test('获取项目详情', async () => {
      const response = await request(app)
        .get(`/api/projects/${testProjectId}`)
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.id).toBe(testProjectId);
      expect(response.body.name).toBe('测试项目');
    });
    
    test('更新项目信息', async () => {
      const updateData = {
        name: '更新后的测试项目',
        status: 'IN_PROGRESS',
        progress: 25
      };
      
      const response = await request(app)
        .put(`/api/projects/${testProjectId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData);
      
      expect(response.status).toBe(200);
      expect(response.body.project.name).toBe(updateData.name);
      expect(response.body.project.status).toBe(updateData.status);
      expect(response.body.project.progress).toBe(updateData.progress);
    });
    
    test('删除项目', async () => {
      const response = await request(app)
        .delete(`/api/projects/${testProjectId}`)
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(200);
      
      // 验证项目已被删除
      const getResponse = await request(app)
        .get(`/api/projects/${testProjectId}`)
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(getResponse.status).toBe(404);
    });
  });
  
  describe('权限控制测试', () => {
    let adminProjectId: string;
    let userProjectId: string;
    
    beforeAll(async () => {
      // 创建管理员项目
      const adminProject = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: '管理员项目',
          description: '管理员创建的项目'
        });
      adminProjectId = adminProject.body.project.id;
      
      // 创建普通用户项目
      const userProject = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: '用户项目',
          description: '普通用户创建的项目'
        });
      userProjectId = userProject.body.project.id;
    });
    
    test('管理员可以查看所有项目', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.projects.length).toBeGreaterThanOrEqual(2);
      
      const projectIds = response.body.projects.map((p: any) => p.id);
      expect(projectIds).toContain(adminProjectId);
      expect(projectIds).toContain(userProjectId);
    });
    
    test('普通用户只能查看自己的项目', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(200);
      
      const userProjects = response.body.projects.filter((p: any) => p.ownerId === testUsers.user.id);
      expect(userProjects.length).toBe(response.body.projects.length);
    });
    
    test('普通用户不能访问其他用户的项目', async () => {
      const response = await request(app)
        .get(`/api/projects/${adminProjectId}`)
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(403);
    });
    
    test('管理员可以访问任何项目', async () => {
      const response = await request(app)
        .get(`/api/projects/${userProjectId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.id).toBe(userProjectId);
    });
    
    test('普通用户不能修改其他用户的项目', async () => {
      const response = await request(app)
        .put(`/api/projects/${adminProjectId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: '尝试修改管理员项目' });
      
      expect(response.status).toBe(403);
    });
    
    test('普通用户不能删除其他用户的项目', async () => {
      const response = await request(app)
        .delete(`/api/projects/${adminProjectId}`)
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(403);
    });
  });
  
  describe('错误处理测试', () => {
    test('访问不存在的项目返回404', async () => {
      const response = await request(app)
        .get('/api/projects/nonexistent-id')
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error');
    });
    
    test('创建项目时缺少必填字段', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send({}); // 缺少name字段
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });
    
    test('无效的项目ID格式', async () => {
      const response = await request(app)
        .get('/api/projects/invalid-id-format')
        .set('Authorization', `Bearer ${userToken}`);
      
      expect(response.status).toBe(404);
    });
  });
});