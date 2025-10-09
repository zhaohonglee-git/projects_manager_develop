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

import request from 'supertest';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import authRoutes from '../../api/routes/auth';
import { generateToken } from '../../api/lib/jwt';
import { UserRole } from '../../src/types';

// Create test app
const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Authentication API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    const validUserData = {
      email: 'test@example.com',
      username: 'testuser',
      password: 'password123',
      name: 'Test User',
    };

    it('should register a new user successfully', async () => {
      // Mock no existing user
      mockPrisma.user.findFirst.mockResolvedValue(null);
      
      // Mock user creation
      const mockUser = {
        id: '1',
        email: validUserData.email,
        username: validUserData.username,
        name: validUserData.name,
        role: UserRole.USER,
        createdAt: new Date(),
      };
      mockPrisma.user.create.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect(201);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          user: expect.objectContaining({
            email: validUserData.email,
            username: validUserData.username,
          }),
          token: expect.any(String),
        },
        message: 'User registered successfully',
      });
    });

    it('should return error if email already exists', async () => {
      // Mock existing user with same email
      mockPrisma.user.findFirst.mockResolvedValue({
        id: '1',
        email: validUserData.email,
        username: 'different',
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Email already exists',
      });
    });

    it('should return error if username already exists', async () => {
      // Mock existing user with same username
      mockPrisma.user.findFirst.mockResolvedValue({
        id: '1',
        email: 'different@example.com',
        username: validUserData.username,
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData)
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Username already exists',
      });
    });

    it('should return validation error for invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...validUserData, email: 'invalid-email' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Validation failed',
      });
    });

    it('should return validation error for short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...validUserData, password: '123' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Validation failed',
      });
    });
  });

  describe('POST /api/auth/login', () => {
    const loginData = {
      username: 'admin',
      password: 'admin123',
    };

    it('should login successfully with valid credentials', async () => {
      const hashedPassword = await bcrypt.hash(loginData.password, 12);
      const mockUser = {
        id: '1',
        email: 'admin@example.com',
        username: loginData.username,
        password: hashedPassword,
        role: UserRole.ADMIN,
        name: 'Admin User',
        createdAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: {
          user: expect.objectContaining({
            username: loginData.username,
            role: UserRole.ADMIN,
          }),
          token: expect.any(String),
        },
        message: 'Login successful',
      });

      // Ensure password is not returned
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('should return error for non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Invalid credentials',
      });
    });

    it('should return error for invalid password', async () => {
      const mockUser = {
        id: '1',
        email: 'admin@example.com',
        username: loginData.username,
        password: await bcrypt.hash('wrongpassword', 12),
        role: UserRole.USER,
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Invalid credentials',
      });
    });

    it('should return validation error for invalid username format', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: '', password: 'password' })
        .expect(400);

      expect(response.body).toMatchObject({
        success: false,
        error: 'Validation failed',
      });
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user info with valid token', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        username: 'testuser',
        name: 'Test User',
        role: UserRole.USER,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const token = generateToken(mockUser);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        data: expect.objectContaining({
          email: mockUser.email,
          username: mockUser.username,
          role: mockUser.role,
        }),
      });
    });

    it('should return error without token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body).toMatchObject({
        error: 'Access token required',
      });
    });

    it('should return error with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(403);

      expect(response.body).toMatchObject({
        error: 'Invalid token',
      });
    });

    it('should return error if user not found', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        role: UserRole.USER,
      };
      const token = generateToken(mockUser);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);

      expect(response.body).toMatchObject({
        success: false,
        error: 'User not found',
      });
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should logout successfully with valid token', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        role: UserRole.USER,
      };
      const token = generateToken(mockUser);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        success: true,
        message: 'Logout successful',
      });
    });

    it('should return error without token', async () => {
      const response = await request(app)
        .post('/api/auth/logout')
        .expect(401);

      expect(response.body).toMatchObject({
        error: 'Access token required',
      });
    });
  });
});