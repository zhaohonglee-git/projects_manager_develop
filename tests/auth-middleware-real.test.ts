// Set environment variables for testing
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRES_IN = '24h';
process.env.DATABASE_URL = 'file:./test.db';

import request from 'supertest';
import express from 'express';
import { generateToken } from '../api/lib/jwt';
import { UserRole } from '../src/types';
import { authenticateToken, AuthRequest } from '../api/middleware/auth';
import prisma from '../api/lib/db';

// Create test app
const app = express();
app.use(express.json());

// Test route
app.get('/test', authenticateToken, (req: AuthRequest, res) => {
  res.json({ success: true, user: req.user });
});

describe('Real Authentication Middleware Test', () => {
  const testUser = {
    id: 'test-user-id',
    email: 'test@example.com',
    role: UserRole.USER
  };

  beforeAll(async () => {
    // Create test user in database
    try {
      await prisma.user.upsert({
        where: { email: testUser.email },
        update: {},
        create: {
          id: testUser.id,
          email: testUser.email,
          username: 'testuser',
          password: 'hashed-password',
          role: testUser.role,
          name: 'Test User'
        }
      });
    } catch (error) {
      console.log('Error creating test user:', error.message);
    }
  });

  afterAll(async () => {
    // Clean up test user
    try {
      await prisma.user.delete({
        where: { id: testUser.id }
      });
    } catch (error) {
      console.log('Error cleaning up test user:', error.message);
    }
    await prisma.$disconnect();
  });

  test('should pass with valid token and existing user', async () => {
    const token = generateToken(testUser);
    console.log('Generated token:', token);
    
    const response = await request(app)
      .get('/test')
      .set('Authorization', `Bearer ${token}`);
    
    console.log('Response status:', response.status);
    console.log('Response body:', response.body);
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.id).toBe(testUser.id);
  });

  test('should return 401 when user not found in database', async () => {
    const nonExistentUser = {
      id: 'non-existent-user',
      email: 'nonexistent@example.com',
      role: UserRole.USER
    };
    
    const token = generateToken(nonExistentUser);
    
    const response = await request(app)
      .get('/test')
      .set('Authorization', `Bearer ${token}`);
    
    console.log('Response status (user not found):', response.status);
    console.log('Response body (user not found):', response.body);
    
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('User not found');
  });

  test('should return 401 when no token provided', async () => {
    const response = await request(app)
      .get('/test');
    
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Access token required');
  });

  test('should return 403 when token is invalid', async () => {
    const response = await request(app)
      .get('/test')
      .set('Authorization', 'Bearer invalid-token');
    
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Invalid token');
  });
});