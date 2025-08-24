// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import request from 'supertest';
// Mock Prisma first
jest.mock('@prisma/client');

const mockPrisma = {
  project: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
};

jest.mock('../../api/lib/db', () => mockPrisma);
import express from 'express';
import jwt from 'jsonwebtoken';
import projectRoutes from '../../api/routes/projects';
import { generateToken } from '../../api/lib/jwt';
import { UserRole } from '../../src/types';

// Create test app
const app = express();
app.use(express.json());
app.use('/api/projects', projectRoutes);

// Test user data
const testUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  role: UserRole.USER,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const adminUser = {
  id: 'admin-1',
  email: 'admin@example.com',
  name: 'Admin User',
  role: UserRole.ADMIN,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockProject = {
  id: 'project-1',
  name: 'Test Project',
  description: 'Test project description',
  status: 'PLANNING',
  priority: 'MEDIUM',
  ownerId: testUser.id,
  projectSummary: 'Project introduction',
  contractAmount: 100000,
  materialCost: 20000,
  deliveryCost: 10000,
  grossProfit: 70000,
  grossProfitRate: 70,
  createdAt: new Date(),
  updatedAt: new Date(),
  owner: {
    id: testUser.id,
    name: testUser.name,
    email: testUser.email,
    role: 'USER',
    createdAt: testUser.createdAt,
    updatedAt: testUser.updatedAt,
  },
  projectManager: null,
  marketStaff: null,
};

describe('Projects API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock user authentication - return complete user object
    mockPrisma.user.findUnique.mockResolvedValue({
      id: testUser.id,
      email: testUser.email,
      name: testUser.name,
      role: testUser.role,
      username: 'testuser',
      avatar: '',
      password: 'hashedpassword',
      createdAt: new Date(testUser.createdAt),
      updatedAt: new Date(testUser.updatedAt)
    });
  });

  describe('GET /api/projects', () => {
    it('should get projects for authenticated user', async () => {
      const projects = [mockProject];
      mockPrisma.project.findMany.mockResolvedValue(projects);
      mockPrisma.project.count.mockResolvedValue(1);

      const token = generateToken(testUser);

      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        projects: expect.arrayContaining([
          expect.objectContaining({
            id: mockProject.id,
            name: mockProject.name,
          })
        ]),
        pagination: expect.objectContaining({
          page: 1,
          limit: 10,
          total: 1,
        }),
      });

      // Verify that query filters by user ID
      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ownerId: testUser.id,
          }),
        })
      );
    });

    it('should filter projects by status', async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);

      const token = generateToken(testUser);

      await request(app)
        .get('/api/projects?status=IN_PROGRESS')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ownerId: testUser.id,
            status: 'IN_PROGRESS',
          }),
        })
      );
    });

    it('should filter projects by search term', async () => {
      mockPrisma.project.findMany.mockResolvedValue([]);
      mockPrisma.project.count.mockResolvedValue(0);

      const token = generateToken(testUser);

      await request(app)
        .get('/api/projects?search=test')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(mockPrisma.project.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            ownerId: testUser.id,
            OR: expect.arrayContaining([
              { name: { contains: 'test', mode: 'insensitive' } },
              { description: { contains: 'test', mode: 'insensitive' } },
            ]),
          }),
        })
      );
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .get('/api/projects')
        .expect(401);

      expect(response.body).toMatchObject({
        error: 'Access token required',
      });
    });
  });

  describe('GET /api/projects/:id', () => {
    it('should get specific project for authenticated user', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(mockProject);

      const token = generateToken(testUser);

      const response = await request(app)
        .get(`/api/projects/${mockProject.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        id: mockProject.id,
        name: mockProject.name,
      });

      expect(mockPrisma.project.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: mockProject.id,
          },
        })
      );
    });

    it('should return 404 for non-existent project', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .get('/api/projects/non-existent')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });

    it('should not allow access to other users projects', async () => {
      // Mock project owned by different user
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .get('/api/projects/other-user-project')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });
  });

  describe('POST /api/projects', () => {
    const validProjectData = {
      name: 'New Test Project',
      description: 'New project description',
      status: 'PLANNING',
      priority: 'HIGH',
      projectIntro: 'Project introduction',
      contractAmount: 150000,
      materialCost: 30000,
      deliveryCost: 15000,
      grossProfit: 105000,
      grossProfitRate: 70,
    };

    it('should create new project successfully', async () => {
      const createdProject = {
        ...mockProject,
        ...validProjectData,
        id: 'new-project-id',
      };

      mockPrisma.project.create.mockResolvedValue(createdProject);

      const token = generateToken(testUser);

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send(validProjectData)
        .expect(201);

      expect(response.body).toMatchObject({
        message: 'Project created successfully',
        project: expect.objectContaining({
          name: validProjectData.name,
          description: validProjectData.description,
        }),
      });

      expect(mockPrisma.project.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            name: validProjectData.name,
            ownerId: testUser.id,
          }),
        })
      );
    });

    it('should return validation error for missing required fields', async () => {
      const token = generateToken(testUser);

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Validation failed',
        details: expect.any(Array),
      });
    });

    it('should return validation error for invalid status', async () => {
      const token = generateToken(testUser);

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({
          ...validProjectData,
          status: 'INVALID_STATUS',
        })
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Validation failed',
        details: expect.any(Array),
      });
    });

    it('should require authentication', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send(validProjectData)
        .expect(401);

      expect(response.body).toMatchObject({
        error: 'Access token required',
      });
    });
  });

  describe('PUT /api/projects/:id', () => {
    const updateData = {
      name: 'Updated Project Name',
      status: 'IN_PROGRESS',
      contractAmount: 200000,
    };

    it('should update project successfully', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(mockProject);
      const updatedProject = { ...mockProject, ...updateData };
      mockPrisma.project.update.mockResolvedValue(updatedProject);

      const token = generateToken(testUser);

      const response = await request(app)
        .put(`/api/projects/${mockProject.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toMatchObject({
        message: 'Project updated successfully',
        project: expect.objectContaining({
          name: updateData.name,
          status: updateData.status,
        }),
      });
    });

    it('should return 404 for non-existent project', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .put('/api/projects/non-existent')
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });

    it('should not allow updating other users projects', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .put('/api/projects/other-user-project')
        .set('Authorization', `Bearer ${token}`)
        .send(updateData)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });
  });

  describe('DELETE /api/projects/:id', () => {
    it('should delete project successfully', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(mockProject);
      mockPrisma.project.delete.mockResolvedValue(mockProject);

      const token = generateToken(testUser);

      const response = await request(app)
        .delete(`/api/projects/${mockProject.id}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        message: 'Project deleted successfully',
      });

      expect(mockPrisma.project.delete).toHaveBeenCalledWith({
        where: { id: mockProject.id },
      });
    });

    it('should return 404 for non-existent project', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .delete('/api/projects/non-existent')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });

    it('should not allow deleting other users projects', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .delete('/api/projects/other-user-project')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });
  });

  describe('PATCH /api/projects/:id/progress', () => {

    it('should update project progress successfully', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(mockProject);
      const updatedProject = { ...mockProject, progress: 75 };
      mockPrisma.project.update.mockResolvedValue(updatedProject);

      const token = generateToken(testUser);

      const response = await request(app)
        .patch(`/api/projects/${mockProject.id}/progress`)
        .set('Authorization', `Bearer ${token}`)
        .send({ progress: 75 })
        .expect(200);

      expect(response.body).toMatchObject({
        message: 'Project progress updated successfully',
        project: expect.objectContaining({
          progress: 75,
        }),
      });
    });

    it('should return validation error for invalid progress value', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(mockProject);
      
      const token = generateToken(testUser);

      const response = await request(app)
        .patch(`/api/projects/${mockProject.id}/progress`)
        .set('Authorization', `Bearer ${token}`)
        .send({ progress: 150 })
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Progress must be a number between 0 and 100',
      });
    });

    it('should return 404 for non-existent project', async () => {
      mockPrisma.project.findUnique.mockResolvedValue(null);

      const token = generateToken(testUser);

      const response = await request(app)
        .patch('/api/projects/non-existent/progress')
        .set('Authorization', `Bearer ${token}`)
        .send({ progress: 50 })
        .expect(404);

      expect(response.body).toMatchObject({
        error: 'Project not found',
      });
    });
  });
});