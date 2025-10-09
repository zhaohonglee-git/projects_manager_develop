// Simple authentication test
import request from 'supertest';
import express from 'express';
import { generateToken } from '../../api/lib/jwt';
import { UserRole } from '../../src/types';

// Set JWT_SECRET for testing
process.env.JWT_SECRET = 'test-secret-key';

// Mock Prisma first
jest.mock('@prisma/client');

const mockPrisma = {
  user: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

jest.mock('../../api/lib/db', () => ({ default: mockPrisma }));

import authRoutes from '../../api/routes/auth';

// Create test app
const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Simple Authentication Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        username: 'testuser',
        password: 'password123',
        name: 'Test User',
      };

      const mockUser = {
        id: '1',
        email: userData.email,
        username: userData.username,
        name: userData.name,
        role: UserRole.USER,
        createdAt: new Date(),
      };

      mockPrisma.user.findFirst.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(userData.email);
      expect(response.body.data.token).toBeDefined();
    });

    it('should return error for existing email', async () => {
      const userData = {
        email: 'existing@example.com',
        username: 'testuser',
        password: 'password123',
      };

      mockPrisma.user.findFirst.mockResolvedValue({
        id: '1',
        email: userData.email,
        username: 'otheruser',
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Email already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with valid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      const mockUser = {
        id: '1',
        email: loginData.email,
        username: 'testuser',
        password: '$2a$12$hashedpassword', // This will be mocked
        role: UserRole.USER,
        name: 'Test User',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Mock findUnique for auth middleware
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@example.com',
        role: UserRole.USER,
      });
      
      // Mock bcrypt.compare to return true
      const bcrypt = require('bcryptjs');
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(loginData.email);
      expect(response.body.data.token).toBeDefined();
    });

    it('should return error for invalid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid credentials');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return user info with valid token', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
        name: 'Test User',
        role: UserRole.USER,
        avatar: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Mock findUnique for auth middleware and route handler
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const token = generateToken({ id: '1', email: 'test@example.com', role: UserRole.USER });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe('test@example.com');
    });

    it('should return error without token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.error).toBe('Access token required');
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout successfully', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        role: UserRole.USER,
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      const token = generateToken(mockUser);

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Logout successful');
    });
  });
});