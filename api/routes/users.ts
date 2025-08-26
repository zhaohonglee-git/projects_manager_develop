import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

// 获取所有用户列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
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
    });

    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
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
      const category = project.category;
      projectsByCategory[category] = (projectsByCategory[category] || 0) + 1;
    });

    // 计算当前用户作为项目经理的项目合同金额累计值
    // 只计算本年度有合同金额且项目更新时间在本年度内的项目
    const totalContractAmount = allProjects
      .filter(project => {
        // 必须是当前用户作为项目经理
        if (project.projectManagerId !== user.id) return false;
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