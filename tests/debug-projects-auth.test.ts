// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import request from 'supertest';
import express from 'express';
import cors from 'cors';
import { PrismaClient, UserRole } from '@prisma/client';
import { mockDeep, mockReset, DeepMockProxy } from 'jest-mock-extended';
import { generateToken, verifyToken } from '../api/lib/jwt';

// Mock Prisma
const mockPrisma = mockDeep<PrismaClient>();
jest.mock('../api/lib/db', () => ({
  __esModule: true,
  default: mockPrisma,
}));

// Import after mocking
import projectsRouter from '../api/routes/projects';
import { authenticateToken } from '../api/middleware/auth';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/projects', authenticateToken, projectsRouter);

const testUser = {
  id: 'user-1',
  email: 'test@example.com',
  role: UserRole.USER
};

const mockProject = {
  id: 'project-1',
  name: 'Test Project',
  description: 'Test Description',
  projectIntro: 'Test Summary',
  status: 'PLANNING' as any,
  priority: 'MEDIUM' as any,
  progress: 0,
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-12-31'),
  budget: 10000,
  ownerId: 'user-1',
  projectManagerId: null,
  marketStaffId: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  supportTime: 100,
  projectOwnership: 'INTERNAL' as any,
  projectType: 'DEVELOPMENT' as any,
  clientId: null,
  clientName: null,
  clientContact: null,
  clientEmail: null,
  clientPhone: null,
  projectValue: 10000,
  profitMargin: 20,
  riskLevel: 'LOW' as any,
  notes: null
};

describe('Debug Projects Auth', () => {
  beforeEach(() => {
    mockReset(mockPrisma);
    
    // Mock user authentication
    mockPrisma.user.findUnique.mockResolvedValue({
      id: testUser.id,
      email: testUser.email,
      role: testUser.role,
      username: 'testuser',
      name: 'Test User',
      avatar: '',
      password: 'hashedpassword',
      createdAt: new Date(),
      updatedAt: new Date()
    });
  });

  it('should debug token generation and verification', async () => {
    console.log('Test User:', testUser);
    
    const token = generateToken(testUser);
    console.log('Generated Token:', token);
    
    try {
      const decoded = verifyToken(token);
      console.log('Decoded Token:', decoded);
    } catch (error) {
      console.log('Token verification error:', error);
    }
    
    console.log('JWT_SECRET:', process.env.JWT_SECRET);
  });

  it('should debug authentication middleware', async () => {
    const token = generateToken(testUser);
    
    // Mock project query with minimal data
    mockPrisma.project.findUnique.mockResolvedValue(mockProject as any);
    
    console.log('Making request with token:', token);
    console.log('Mock user findUnique setup:', mockPrisma.user.findUnique.getMockImplementation());
    
    const response = await request(app)
      .patch(`/api/projects/${mockProject.id}/progress`)
      .set('Authorization', `Bearer ${token}`)
      .send({ progress: 150 });
    
    console.log('Response status:', response.status);
    console.log('Response body:', response.body);
    
    // Check if user.findUnique was called
    console.log('user.findUnique call count:', mockPrisma.user.findUnique.mock.calls.length);
    console.log('user.findUnique calls:', mockPrisma.user.findUnique.mock.calls);
  });
});