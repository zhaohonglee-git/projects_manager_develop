import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import projectRoutes from '../../api/routes/projects';
import authRoutes from '../../api/routes/auth';

// Mock Prisma
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  project: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
};

jest.mock('../../api/lib/db', () => mockPrisma);

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

const testUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  name: 'Test User',
  username: 'testuser',
  avatar: null,
  password: 'hashedpassword',
  role: 'USER' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const generateToken = (user: any) => {
  return jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    'test-secret-key',
    { expiresIn: '24h' }
  );
};

describe('Project Creation Integration Test', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret-key';
    
    // Mock user authentication - return user with only required fields for auth
    mockPrisma.user.findUnique.mockResolvedValue({
      id: testUser.id,
      email: testUser.email,
      role: testUser.role,
    });
  });

  it('should create a new project successfully with all required fields', async () => {
    const projectData = {
      name: '新项目测试',
      description: '这是一个测试项目的描述',
      status: 'PLANNING',
      priority: 'HIGH',
      contractAmount: 100000,
      materialCost: 20000,
      deliveryCost: 5000,
      grossProfit: 75000,
      grossProfitRate: 75,
    };

    const createdProject = {
      id: 'new-project-id',
      ...projectData,
      ownerId: testUser.id,
      progress: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      startDate: null,
      endDate: null,
      budget: null,
      projectSummary: null,
      supportTime: null,
      projectOwnership: null,
      projectManagerId: null,
      marketStaffId: null,
      milestones: null,
      weeklyWork: null,
      nextWeekPlan: null,
      teamDivision: null,
      owner: {
        id: testUser.id,
        name: testUser.name,
        email: testUser.email,
      },
      projectManager: null,
      marketStaff: null,
    };

    mockPrisma.project.create.mockResolvedValue(createdProject);

    const token = generateToken(testUser);

    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send(projectData)
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Project created successfully',
      project: expect.objectContaining({
        id: 'new-project-id',
        name: projectData.name,
        description: projectData.description,
        status: projectData.status,
        priority: projectData.priority,
        ownerId: testUser.id,
      }),
    });

    expect(mockPrisma.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          name: projectData.name,
          description: projectData.description,
          status: projectData.status,
          priority: projectData.priority,
          ownerId: testUser.id,
        }),
      })
    );
  });

  it('should create project with minimal required data', async () => {
    const minimalProjectData = {
      name: '最小数据项目',
    };

    const createdProject = {
      id: 'minimal-project-id',
      ...minimalProjectData,
      ownerId: testUser.id,
      description: null,
      status: null,
      priority: null,
      progress: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      startDate: null,
      endDate: null,
      budget: null,
      contractAmount: null,
      materialCost: null,
      deliveryCost: null,
      grossProfit: null,
      grossProfitRate: null,
      projectSummary: null,
      supportTime: null,
      projectOwnership: null,
      projectManagerId: null,
      marketStaffId: null,
      milestones: null,
      weeklyWork: null,
      nextWeekPlan: null,
      teamDivision: null,
      owner: {
        id: testUser.id,
        name: testUser.name,
        email: testUser.email,
      },
      projectManager: null,
      marketStaff: null,
    };

    mockPrisma.project.create.mockResolvedValue(createdProject);

    const token = generateToken(testUser);

    const response = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send(minimalProjectData)
      .expect(201);

    expect(response.body).toMatchObject({
      message: 'Project created successfully',
      project: expect.objectContaining({
        id: 'minimal-project-id',
        name: minimalProjectData.name,
        ownerId: testUser.id,
      }),
    });
  });
});