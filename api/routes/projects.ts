import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// 验证schemas
const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().nullable().optional(),
  status: z.enum(['LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  
  // 项目基础信息
  budget: z.number().nullable().optional(), // 金额（万元）
  projectIntro: z.string().nullable().optional(), // 项目简介
  projectManagerId: z.string().nullable().optional(), // 项目经理
  marketStaffId: z.string().nullable().optional(), // 市场人员
  
  // 项目推动汇报
  projectOwnership: z.enum(['EQUIPMENT_SALES', 'OPERATION', 'INDUSTRY_SERVICE']).nullable().optional(), // 项目归属
  milestones: z.string().nullable().optional(), // 里程碑事件
  weeklyWork: z.string().nullable().optional(), // 本周工作
  nextWeekPlan: z.string().nullable().optional(), // 下周工作计划
  weeklyWorkLastEditedAt: z.string().nullable().optional(), // 本周工作最后编辑时间
  nextWeekPlanLastEditedAt: z.string().nullable().optional(), // 下周工作计划最后编辑时间
  
  // 经济测算
  materialCost: z.number().nullable().optional(), // 物料成本（万元）
  deliveryCost: z.number().nullable().optional(), // 交付成本（万元）
  contractAmount: z.number().nullable().optional(), // 合同金额（万元）
  grossProfit: z.number().nullable().optional(), // 毛利（万元）
  grossProfitRate: z.number().nullable().optional(), // 毛利率
  
  // 保留的字段
  supportTime: z.string().nullable().optional(),
  
  // 团队分工字段
  firstStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
  secondStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
  thirdStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
});

const updateProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').optional(),
  description: z.string().nullable().optional(),
  status: z.enum(['LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  
  // 项目基础信息
  budget: z.number().nullable().optional(), // 金额（万元）
  projectIntro: z.string().nullable().optional(), // 项目简介
  projectManagerId: z.string().nullable().optional(), // 项目经理
  marketStaffId: z.string().nullable().optional(), // 市场人员
  
  // 项目推动汇报
  projectOwnership: z.enum(['EQUIPMENT_SALES', 'OPERATION', 'INDUSTRY_SERVICE']).nullable().optional(), // 项目归属
  milestones: z.string().nullable().optional(), // 里程碑事件
  weeklyWork: z.string().nullable().optional(), // 本周工作
  nextWeekPlan: z.string().nullable().optional(), // 下周工作计划
  weeklyWorkLastEditedAt: z.string().nullable().optional(), // 本周工作最后编辑时间
  nextWeekPlanLastEditedAt: z.string().nullable().optional(), // 下周工作计划最后编辑时间
  
  // 经济测算
  materialCost: z.number().nullable().optional(), // 物料成本（万元）
  deliveryCost: z.number().nullable().optional(), // 交付成本（万元）
  contractAmount: z.number().nullable().optional(), // 合同金额（万元）
  grossProfit: z.number().nullable().optional(), // 毛利（万元）
  grossProfitRate: z.number().nullable().optional(), // 毛利率
  
  // 保留的字段
  supportTime: z.string().nullable().optional(),
  
  // 团队分工字段
  firstStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
  secondStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
  thirdStageTeam: z.array(z.object({
    userId: z.string().optional(),
    responsibilities: z.string().optional()
  })).optional(),
});

// 获取所有项目
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { page = '1', limit = '10', status, priority, search, projectManagerId } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // 构建查询条件
    const where: any = {};
    
    // 普通用户只能看到自己的项目，管理员可以看到所有项目
    if (req.user!.role !== 'ADMIN') {
      where.ownerId = req.user!.id;
    }

    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (projectManagerId) {
      where.projectManagerId = projectManagerId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [projects, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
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
          },
          marketStaff: {
            select: {
              id: true,
              name: true,
              email: true,
            }
          }
        }
      }),
      prisma.project.count({ where })
    ]);

    // 添加调试信息
    console.log('后端返回的项目数据示例:', projects[0] ? {
      id: projects[0].id,
      name: projects[0].name,
      firstStageTeam: projects[0].firstStageTeam,
      secondStageTeam: projects[0].secondStageTeam,
      thirdStageTeam: projects[0].thirdStageTeam
    } : '无项目数据');

    res.json({
      success: true,
      data: projects,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      }
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 获取单个项目
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // 先检查项目是否存在
    const project = await prisma.project.findUnique({
      where: { id },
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
        },
        marketStaff: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 检查权限：管理员可以访问所有项目，普通用户只能访问自己的项目
    if (req.user!.role !== 'ADMIN' && project.ownerId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 创建项目
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const validatedData = createProjectSchema.parse(req.body);
    const { startDate, endDate, name, ...projectData } = validatedData;

    // 检查项目名称是否重复
    if (name) {
      const existingProject = await prisma.project.findFirst({
        where: {
          name: name.trim(),
        },
      });

      if (existingProject) {
        return res.status(400).json({
          error: '项目名称已存在，请核实后重新输入',
          code: 'DUPLICATE_NAME'
        });
      }
    }

    const { projectManagerId, marketStaffId, ...restProjectData } = projectData;
    
    const project = await prisma.project.create({
      data: {
        ...restProjectData,
        name,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        owner: { connect: { id: req.user!.id } },
        ...(projectManagerId && { projectManager: { connect: { id: projectManagerId } } }),
        ...(marketStaffId && { marketStaff: { connect: { id: marketStaffId } } }),
      },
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
        },
        marketStaff: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: project
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: error.issues
      });
    }
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 更新项目
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    
    // 记录原始请求数据用于调试
    console.log('Update project request:', {
      projectId: id,
      requestBody: req.body
    });
    
    const validatedData = updateProjectSchema.parse(req.body);
    const { startDate, endDate, name, ...projectData } = validatedData;
    
    console.log('Validated data:', validatedData);
    console.log('Project data after excluding name:', projectData);

    // 先检查项目是否存在
    const existingProject = await prisma.project.findUnique({
      where: { id }
    });

    if (!existingProject) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 检查权限：管理员可以访问所有项目，普通用户只能访问自己的项目
    if (req.user!.role !== 'ADMIN' && existingProject.ownerId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // 如果要更新项目名称，检查是否与其他项目重复
    if (name && name.trim() !== existingProject.name) {
      const duplicateProject = await prisma.project.findFirst({
        where: {
          name: name.trim(),
          id: { not: id }, // 排除当前项目
        },
      });

      if (duplicateProject) {
        return res.status(400).json({
          error: '项目名称已存在，请核实后重新输入',
          code: 'DUPLICATE_NAME'
        });
      }
    }

    const { projectManagerId, marketStaffId, firstStageTeam, secondStageTeam, thirdStageTeam, ...restProjectData } = projectData;
    
    console.log('团队分工数据:', {
      firstStageTeam,
      secondStageTeam,
      thirdStageTeam
    });
    
    const project = await prisma.project.update({
      where: { id },
      data: {
        ...restProjectData,
        ...(name && { name }),
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
        ...(projectManagerId !== undefined && {
          projectManager: projectManagerId ? { connect: { id: projectManagerId } } : { disconnect: true }
        }),
        ...(marketStaffId !== undefined && {
          marketStaff: marketStaffId ? { connect: { id: marketStaffId } } : { disconnect: true }
        }),
        // 处理团队分工字段
        ...(firstStageTeam !== undefined && { firstStageTeam }),
        ...(secondStageTeam !== undefined && { secondStageTeam }),
        ...(thirdStageTeam !== undefined && { thirdStageTeam }),
      },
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
        },
        marketStaff: {
          select: {
            id: true,
            name: true,
            email: true,
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: project
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      console.error('Project update validation error:', {
        projectId: req.params.id,
        requestBody: req.body,
        validationErrors: error.issues
      });
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.issues 
      });
    }
    console.error('Update project error:', {
      projectId: req.params.id,
      error: error.message,
      stack: error.stack
    });
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 检查项目名称是否重复
router.post('/check-name', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, excludeId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const whereCondition: any = {
      name: name.trim(),
    };

    // 如果提供了excludeId，则排除该项目（用于编辑时检查）
    if (excludeId) {
      whereCondition.id = { not: excludeId };
    }

    const existingProject = await prisma.project.findFirst({
      where: whereCondition,
    });

    res.json({
      isDuplicate: !!existingProject,
      message: existingProject ? '项目名称已存在，请核实后重新输入' : '项目名称可用'
    });
  } catch (error) {
    console.error('Check project name error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 删除项目
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    // 先检查项目是否存在
    const existingProject = await prisma.project.findUnique({
      where: { id }
    });

    if (!existingProject) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 检查权限：管理员可以访问所有项目，普通用户只能访问自己的项目
    if (req.user!.role !== 'ADMIN' && existingProject.ownerId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await prisma.project.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});



export default router;