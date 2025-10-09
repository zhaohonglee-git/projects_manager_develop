/**
 * This is a API server
 */

import express, { type Request, type Response, type NextFunction }  from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import userRoutes from './routes/users.js';
import importRoutes from './routes/import.js';

// __dirname is available in CommonJS mode

// load env
dotenv.config();


const app: express.Application = express();

// CORS配置 - 完全开放模式，允许所有来源访问
const corsOptions = {
  origin: true, // 允许所有来源访问
  credentials: true, // 允许携带凭证
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/**
 * API Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/users', userRoutes);
app.use('/api/import', importRoutes);

// 调试日志端点
app.post('/api/debug-log', (req, res) => {
  console.log('🔍 前端调试信息:', req.body);
  res.json({ success: true });
});

/**
 * health
 */
app.use('/api/health', (req: Request, res: Response, next: NextFunction): void => {
  res.status(200).json({
    success: true,
    message: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * error handler middleware
 */
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', error.stack);
  
  // Prisma error handling
  if ((error as any).code === 'P2002') {
    return res.status(400).json({ 
      success: false,
      error: 'Duplicate entry found' 
    });
  }
  
  if ((error as any).code === 'P2025') {
    return res.status(404).json({ 
      success: false,
      error: 'Record not found' 
    });
  }
  
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Route not found'
  });
});

export default app;