import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

// 验证schemas
const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
  role: z.enum(['ADMIN', 'USER']).default('USER'),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email format').optional(),
  username: z.string().min(3, 'Username must be at least 3 characters').optional(),
  name: z.string().min(1, 'Name is required').optional(),
  role: z.enum(['ADMIN', 'USER']).optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
});

// 检查管理员权限的中间件
const requireAdmin = (req: AuthRequest, res: express.Response, next: express.NextFunction) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// 获取所有用户列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 创建新用户 (仅管理员)
router.post('/', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const validatedData = createUserSchema.parse(req.body);
    const { email, username, password, name, role } = validatedData;

    // 检查用户是否已存在
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username }
        ]
      }
    });

    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        error: existingUser.email === email ? 'Email already exists' : 'Username already exists' 
      });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 12);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        name,
        role,
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.status(201).json({
      success: true,
      data: user,
      message: 'User created successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.issues
      });
    }
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 更新用户信息 (仅管理员)
router.put('/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const validatedData = updateUserSchema.parse(req.body);
    const { email, username, name, role, password } = validatedData;

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      return res.status(404).json({ 
        success: false,
        error: 'User not found' 
      });
    }

    // 检查邮箱和用户名是否被其他用户使用
    if (email || username) {
      const conflictUser = await prisma.user.findFirst({
        where: {
          AND: [
            { id: { not: id } },
            {
              OR: [
                ...(email ? [{ email }] : []),
                ...(username ? [{ username }] : [])
              ]
            }
          ]
        }
      });

      if (conflictUser) {
        return res.status(400).json({ 
          success: false,
          error: conflictUser.email === email ? 'Email already exists' : 'Username already exists' 
        });
      }
    }

    // 准备更新数据
    const updateData: any = {};
    if (email) updateData.email = email;
    if (username) updateData.username = username;
    if (name) updateData.name = name;
    if (role) updateData.role = role;
    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    // 更新用户
    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json({
      success: true,
      data: updatedUser,
      message: 'User updated successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.issues
      });
    }
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 删除用户 (仅管理员)
router.delete('/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    // 防止管理员删除自己
    if (id === currentUser.id) {
      return res.status(400).json({ 
        success: false,
        error: 'Cannot delete your own account' 
      });
    }

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id }
    });

    if (!existingUser) {
      return res.status(404).json({ 
        success: false,
        error: 'User not found' 
      });
    }

    // 检查用户是否有关联的项目
    const userProjects = await prisma.project.findFirst({
      where: {
        OR: [
          { ownerId: id },
          { projectManagerId: id }
        ]
      }
    });

    if (userProjects) {
      return res.status(400).json({ 
        success: false,
        error: 'Cannot delete user with associated projects. Please transfer or delete projects first.' 
      });
    }

    // 删除用户
    await prisma.user.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 搜索用户
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const users = await prisma.user.findMany({
      where: {
        OR: [
          {
            name: {
              contains: q,
            },
          },
          {
            email: {
              contains: q,
            },
          },
        ],
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        name: 'asc',
      },
      take: 20, // 限制搜索结果数量
    });

    res.json(users);
  } catch (error) {
    console.error('Error searching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 根据ID获取用户
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 检查用户是否为项目协作成员
const isProjectCollaborator = (project: any, userId: string): boolean => {
  // 检查团队分工中是否包含该用户
  const teams = [project.firstStageTeam, project.secondStageTeam, project.thirdStageTeam];
  
  for (const team of teams) {
    if (Array.isArray(team)) {
      for (const member of team) {
        if (member && member.userId === userId) {
          return true;
        }
      }
    }
  }
  
  return false;
};

// 获取用户统计数据
router.get('/stats/overview', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const user = req.user!;
    
    // 检查用户是否有项目访问权限（创建者、管理员或团队成员）
    const hasProjectAccess = (project: any, user: any): boolean => {
      // 管理员可以访问所有项目
      if (user.role === 'ADMIN') {
        return true;
      }
      
      // 项目创建者可以访问
      if (project.ownerId === user.id) {
        return true;
      }
      
      // 团队成员可以访问
      return isProjectCollaborator(project, user.id);
    };

    // 获取当前年度的开始和结束时间
    const currentYear = new Date().getFullYear();
    const yearStart = new Date(currentYear, 0, 1); // 1月1日
    const yearEnd = new Date(currentYear + 1, 0, 1); // 下一年1月1日

    // 获取所有项目（不按创建时间筛选）
    let allProjects = await prisma.project.findMany({
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        },
        projectManager: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    });

    // 如果不是管理员，过滤出用户有权限访问的项目
    if (user.role !== 'ADMIN') {
      allProjects = allProjects.filter(project => hasProjectAccess(project, user));
    }

    // 筛选本年度活跃的项目（创建时间或更新时间在本年度内）
    const currentYearProjects = allProjects.filter(project => {
      const createdAt = new Date(project.createdAt);
      const updatedAt = new Date(project.updatedAt);
      return (createdAt >= yearStart && createdAt < yearEnd) || 
             (updatedAt >= yearStart && updatedAt < yearEnd);
    });

    // 计算统计数据
    const totalProjects = currentYearProjects.length;
    
    // 按状态分组统计
    const projectsByStatus: Record<string, number> = {};
    currentYearProjects.forEach(project => {
      const status = project.status;
      projectsByStatus[status] = (projectsByStatus[status] || 0) + 1;
    });

    // 按优先级分组统计
    const projectsByPriority: Record<string, number> = {};
    currentYearProjects.forEach(project => {
      const priority = project.priority;
      projectsByPriority[priority] = (projectsByPriority[priority] || 0) + 1;
    });

    // 按项目分类分组统计
    const projectsByCategory: Record<string, number> = {};
    currentYearProjects.forEach(project => {
      const category = project.category as string;
      projectsByCategory[category] = (projectsByCategory[category] || 0) + 1;
    });

    // 计算合同金额累计值
    // 管理员：计算所有团队成员的项目合同金额累加
    // 普通用户：只计算当前用户作为项目经理的项目合同金额
    const totalContractAmount = allProjects
      .filter(project => {
        // 如果是管理员，计算所有有项目经理的项目
        if (user.role === 'ADMIN') {
          // 必须有项目经理
          if (!project.projectManagerId) return false;
        } else {
          // 普通用户：必须是当前用户作为项目经理
          if (project.projectManagerId !== user.id) return false;
        }
        // 必须有合同金额
        if (!project.contractAmount || project.contractAmount <= 0) return false;
        // 项目更新时间必须在本年度内（表示合同金额是本年度确定的）
        const projectUpdatedAt = new Date(project.updatedAt);
        return projectUpdatedAt >= yearStart && projectUpdatedAt < yearEnd;
      })
      .reduce((sum, project) => {
        return sum + (project.contractAmount || 0);
      }, 0);

    const stats = {
      totalProjects,
      projectsByStatus,
      projectsByPriority,
      projectsByCategory,
      totalContractAmount
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;