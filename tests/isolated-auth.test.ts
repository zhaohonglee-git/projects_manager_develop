// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '../src/types';

// Create a simple auth middleware without external dependencies
function simpleAuthMiddleware(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, 'test-secret-key');
    console.log('Token decoded:', decoded);
    req.user = decoded;
    next();
  } catch (error) {
    console.log('Token verification error:', error.message);
    return res.status(403).json({ error: 'Invalid token' });
  }
}

// Create test app
const app = express();
app.use(express.json());

// Test route
app.get('/test', simpleAuthMiddleware, (req: any, res) => {
  res.json({ success: true, user: req.user });
});

describe('Isolated Auth Test', () => {
  test('should work with manually created token', async () => {
    const payload = {
      userId: 'test-user-id',
      email: 'test@example.com',
      role: UserRole.USER
    };
    
    const token = jwt.sign(payload, 'test-secret-key', { expiresIn: '24h' });
    console.log('Manually created token:', token);
    
    const response = await request(app)
      .get('/test')
      .set('Authorization', `Bearer ${token}`);
    
    console.log('Response status:', response.status);
    console.log('Response body:', response.body);
    
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('should fail with invalid token', async () => {
    const response = await request(app)
      .get('/test')
      .set('Authorization', 'Bearer invalid-token');
    
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Invalid token');
  });
});