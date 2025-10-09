// Debug authentication middleware
process.env.JWT_SECRET = 'test-secret-key';

import request from 'supertest';
import express from 'express';
import { UserRole } from '@prisma/client';

// Mock Prisma
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
  },
};

jest.mock('../api/lib/db', () => mockPrisma);

import { generateToken } from '../api/lib/jwt';
import { authenticateToken, AuthRequest } from '../api/middleware/auth';

const testUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  name: 'Test User',
  role: UserRole.USER,
  username: 'testuser',
  avatar: '',
  password: 'hashedpassword',
  createdAt: new Date('2023-01-01'),
  updatedAt: new Date('2023-01-01'),
};

describe('Authentication Middleware Debug', () => {
  let app: express.Application;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    app = express();
    app.use(express.json());
    
    // Test route with auth middleware
    app.get('/test', authenticateToken, (req: AuthRequest, res) => {
      res.json({ success: true, user: req.user });
    });
    
    // Mock user lookup
    mockPrisma.user.findUnique.mockResolvedValue({
      id: testUser.id,
      email: testUser.email,
      role: testUser.role,
    } as any);
  });
  
  it('should authenticate valid token successfully', async () => {
    const token = generateToken(testUser);
    console.log('Generated token for test:', token);
    
    const response = await request(app)
      .get('/test')
      .set('Authorization', `Bearer ${token}`);
      
    console.log('Response status:', response.status);
    console.log('Response body:', response.body);
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.id).toBe(testUser.id);
  });
  
  it('should return 401 for missing token', async () => {
    const response = await request(app)
      .get('/test');
      
    console.log('No token - Response status:', response.status);
    console.log('No token - Response body:', response.body);
    
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Access token required');
  });
  
  it('should return 403 for invalid token', async () => {
    const response = await request(app)
      .get('/test')
      .set('Authorization', 'Bearer invalid-token');
      
    console.log('Invalid token - Response status:', response.status);
    console.log('Invalid token - Response body:', response.body);
    
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Invalid token');
  });
  
  it('should return 401 when user not found in database', async () => {
    // Mock user not found
    mockPrisma.user.findUnique.mockResolvedValue(null);
    
    const token = generateToken(testUser);
    
    const response = await request(app)
      .get('/test')
      .set('Authorization', `Bearer ${token}`);
      
    console.log('User not found - Response status:', response.status);
    console.log('User not found - Response body:', response.body);
    
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('User not found');
  });
});