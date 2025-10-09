// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';
process.env.JWT_EXPIRES_IN = '24h';

import request from 'supertest';
import express from 'express';
import { generateToken, verifyToken } from '../api/lib/jwt';
import { UserRole } from '../src/types';

// Create a simplified auth middleware for testing
function testAuthMiddleware(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = verifyToken(token);
    console.log('Token decoded successfully:', decoded);
    
    // Simulate user lookup - for testing, we'll assume user exists if token is valid
    const user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role
    };
    
    req.user = user;
    next();
  } catch (error) {
    console.log('Token verification failed:', error.message);
    return res.status(403).json({ error: 'Invalid token' });
  }
}

// Create test app
const app = express();
app.use(express.json());

// Test route
app.get('/test', testAuthMiddleware, (req: any, res) => {
  res.json({ success: true, user: req.user });
});

describe('Simplified Authentication Test', () => {
  const testUser = {
    id: 'test-user-id',
    email: 'test@example.com',
    role: UserRole.USER
  };

  test('should pass with valid token', async () => {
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