import { Router } from 'express';
import { z } from 'zod';
import prisma from '../lib/db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

// 权限检查辅助函数
const isProjectCollaborator = (project: any, userId: string): boolean => {
  // 检查用户是否在任何一个团队中
  const allTeams = [
    ...(project.firstStageTeam || []),
    ...(project.secondStageTeam || []),
    ...(project.thirdStageTeam || [])
  ];
  
  return allTeams.some(member => member.userId === userId);
};

// 检查用户是否有项目访问权限
// 简化逻辑：管理员、项目创建者、项目经理（包括移交后的新经理）、团队成员都可以访问
const hasProjectAccess = (project: any, user: any): boolean => {
  // 管理员可以访问所有项目
  if (user.role === 'ADMIN') {
    return true;
  }
  
  // 项目创建者可以访问
  if (project.ownerId === user.id) {
    return true;
  }
  
  // 项目经理可以访问（包括移交后的新项目经理）
  if (project.projectManagerId === user.id) {
    return true;
  }
  
  // 团队成员可以访问
  return isProjectCollaborator(project, user.id);
};

// 验证schemas
const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(40, 'Project name cannot exceed 40 characters'),
  description: z.string().nullable().optional(),
  status: z.enum(['LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  
  // 项目基础信息
  budget: z.number().nullable().optional(), // 金额（万元）
  projectIntro: z.string().nullable().optional(), // 项目简介
  projectManagerId: z.string().nullable().optional(), // 项目经理
  marketStaff: z.string().nullable().optional(), // 市场人员
  category: z.enum(['INACTIVE', 'ACTIVE', 'KEY', 'CLOSED']).optional(), // 项目分类
  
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
  name: z.string().min(1, 'Project name is required').max(40, 'Project name cannot exceed 40 characters').optional(),
  description: z.string().nullable().optional(),
  status: z.enum(['LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  
  // 项目基础信息
  budget: z.number().nullable().optional(), // 金额（万元）
  projectIntro: z.string().nullable().optional(), // 项目简介
  projectManagerId: z.string().nullable().optional(), // 项目经理
  marketStaff: z.string().nullable().optional(), // 市场人员
  category: z.enum(['INACTIVE', 'ACTIVE', 'KEY', 'CLOSED']).optional(), // 项目分类
  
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
    const { page = '1', limit = '10', status, priority, search, projectManagerId, category, sortBy, sortOrder } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // 构建查询条件
    const where: any = {};
    
    // 构建基础查询条件
    if (status) {
      where.status = status;
    }

    if (priority) {
      where.priority = priority;
    }

    if (projectManagerId) {
      where.projectManagerId = projectManagerId;
    }

    if (category) {
      // 支持多个分类筛选
      if (Array.isArray(category)) {
        where.category = { in: category };
      } else {
        where.category = category;
      }
    }

    if (search) {
      where.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    // 构建排序条件
    let orderBy: any = { createdAt: 'desc' }; // 默认排序
    if (sortBy && sortOrder) {
      const validSortFields = ['name', 'budget', 'status', 'priority', 'category', 'contractAmount', 'createdAt', 'updatedAt'];
      const validSortOrders = ['asc', 'desc'];
      
      if (validSortFields.includes(sortBy as string) && validSortOrders.includes(sortOrder as string)) {
        orderBy = { [sortBy as string]: sortOrder as string };
      }
    }

    // 获取所有符合基础条件的项目
    let allProjects = await prisma.project.findMany({
      where,
      orderBy,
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
    if (req.user!.role !== 'ADMIN') {
      allProjects = allProjects.filter(project => hasProjectAccess(project, req.user!));
    }

    // 应用分页
    const total = allProjects.length;
    const projects = allProjects.slice(skip, skip + limitNum);

    // 添加调试信息
    // console.log('后端返回的项目数据示例:', projects[0] ? {
    //   id: projects[0].id,
    //   name: projects[0].name,
    //   firstStageTeam: projects[0].firstStageTeam,
    //   secondStageTeam: projects[0].secondStageTeam,
    //   thirdStageTeam: projects[0].thirdStageTeam
    // } : '无项目数据');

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

      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 检查权限：使用新的权限检查函数
    if (!hasProjectAccess(project, req.user!)) {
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
    console.log('=== 后端 API 项目创建开始 ===');
    console.log('1. 原始请求体:', JSON.stringify(req.body, null, 2));
    console.log('2. req.body.name 详细信息:');
    console.log('   - req.body.name:', req.body.name);
    console.log('   - typeof req.body.name:', typeof req.body.name);
    console.log('   - req.body.name length:', req.body.name?.length);
    console.log('   - req.body.name trimmed:', req.body.name?.trim());
    
    console.log('3. 开始数据验证...');
    const validatedData = createProjectSchema.parse(req.body);
    console.log('4. 验证通过，验证后的数据:', JSON.stringify(validatedData, null, 2));
    
    const { startDate, endDate, name, ...projectData } = validatedData;
    console.log('5. 解构后的数据:');
    console.log('   - name:', name);
    console.log('   - typeof name:', typeof name);
    console.log('   - name length:', name?.length);
    console.log('   - name trimmed:', name?.trim());
    console.log('   - projectData keys:', Object.keys(projectData));

    // 检查项目名称是否重复
    if (name) {
      console.log('6. 检查项目名称重复...');
      const existingProject = await prisma.project.findFirst({
        where: {
          name: name.trim(),
        },
      });

      if (existingProject) {
        console.log('7. 发现重复项目名称:', existingProject.name);
        return res.status(400).json({
          error: '项目名称已存在，请核实后重新输入',
          code: 'DUPLICATE_NAME'
        });
      }
      console.log('8. 项目名称检查通过，无重复');
    } else {
      console.log('6. 警告：项目名称为空或未定义');
    }

    const { projectManagerId, marketStaff, firstStageTeam, secondStageTeam, thirdStageTeam, ...restProjectData } = projectData;
    
    console.log('9. 准备创建项目，最终数据:');
    const createData = {
      ...restProjectData,
      name,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      owner: { connect: { id: req.user!.id } },
      ...(projectManagerId && { projectManager: { connect: { id: projectManagerId } } }),
      ...(marketStaff && { marketStaff }),
    };
    console.log('   - createData:', JSON.stringify(createData, null, 2));
    console.log('   - createData.name:', createData.name);
    
    console.log('10. 调用 Prisma 创建项目...');
    const project = await prisma.project.create({
      data: createData,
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

    console.log('11. 项目创建成功:');
    console.log('   - project.id:', project.id);
    console.log('   - project.name:', project.name);
    console.log('   - 完整项目数据:', JSON.stringify(project, null, 2));

    const responseData = {
      success: true,
      message: 'Project created successfully',
      data: project
    };
    
    console.log('12. 准备返回响应:', JSON.stringify(responseData, null, 2));
    console.log('=== 后端 API 项目创建成功结束 ===');

    res.status(201).json(responseData);
  } catch (error: any) {
    console.error('=== 后端 API 项目创建错误 ===');
    console.error('错误类型:', error.constructor.name);
    console.error('错误消息:', error.message);
    console.error('错误堆栈:', error.stack);
    
    if (error instanceof z.ZodError) {
      console.error('Zod 验证错误详情:', JSON.stringify(error.issues, null, 2));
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
    const { startDate, endDate, name, category, ...projectData } = validatedData;
    
    console.log('Validated data:', validatedData);
    console.log('Project data after excluding name:', projectData);

    // 先检查项目是否存在
    const existingProject = await prisma.project.findUnique({
      where: { id }
    });

    if (!existingProject) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // 检查编辑权限：管理员、项目创建者、项目经理（包括移交后的新经理）都可以编辑项目
    if (req.user!.role !== 'ADMIN' && existingProject.ownerId !== req.user!.id && existingProject.projectManagerId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // 检查分类更新权限：只有项目经理才能修改项目分类
    if (category !== undefined && existingProject.projectManagerId !== req.user!.id && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: '只有项目经理才能修改项目分类' });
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

    const { projectManagerId, marketStaff, firstStageTeam, secondStageTeam, thirdStageTeam, ...restProjectData } = projectData;
    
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
        ...(marketStaff !== undefined && { marketStaff }),
        ...(category !== undefined && { category }),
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
router.post('/check-name', async (req, res) => {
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

    // 检查删除权限：管理员、项目创建者、项目经理（包括移交后的新经理）都可以删除项目
    if (req.user!.role !== 'ADMIN' && existingProject.ownerId !== req.user!.id && existingProject.projectManagerId !== req.user!.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await prisma.project.delete({
      where: { id }
    });

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error: any) {
    console.error('Delete project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 项目经理移交接口
router.post('/:id/transfer-manager', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { newProjectManagerId, reason } = req.body;

    // 验证请求参数
    if (!newProjectManagerId) {
      return res.status(400).json({ error: '新项目经理ID不能为空' });
    }

    // 检查项目是否存在
    const existingProject = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, name: true, email: true }
        },
        projectManager: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (!existingProject) {
      return res.status(404).json({ error: '项目不存在' });
    }

    // 权限检查：只有当前项目经理或管理员可以执行移交
    const isCurrentManager = existingProject.projectManagerId === req.user!.id;
    const isAdmin = req.user!.role === 'ADMIN';
    const isOwner = existingProject.ownerId === req.user!.id;
    
    if (!isAdmin && !isCurrentManager && !isOwner) {
      return res.status(403).json({ error: '只有项目经理、项目创建者或管理员可以执行移交操作' });
    }

    // 检查新项目经理是否存在
    const newManager = await prisma.user.findUnique({
      where: { id: newProjectManagerId },
      select: { id: true, email: true, role: true, name: true }
    });

    if (!newManager) {
      return res.status(404).json({ error: '新项目经理不存在' });
    }

    // 检查是否是移交给自己
    if (newProjectManagerId === existingProject.projectManagerId) {
      return res.status(400).json({ error: '不能移交给当前项目经理' });
    }

    // 执行移交操作
    const updatedProject = await prisma.project.update({
      where: { id },
      data: {
        projectManagerId: newProjectManagerId
      },
      include: {
        owner: {
          select: { id: true, name: true, email: true }
        },
        projectManager: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    // 记录移交日志（这里简化处理，实际可以创建专门的日志表）
    console.log('项目经理移交记录:', {
      projectId: id,
      projectName: existingProject.name,
      fromManagerId: existingProject.projectManagerId,
      fromManagerName: existingProject.projectManager?.name || '无',
      toManagerId: newProjectManagerId,
      toManagerName: newManager.name,
      operatorId: req.user!.id,
      reason: reason || '无',
      transferredAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `项目经理已成功移交给 ${newManager.name}`,
      data: {
        project: updatedProject,
        transferLog: {
          id: `transfer_${Date.now()}`, // 简化的ID生成
          fromUserId: existingProject.projectManagerId || '',
          toUserId: newProjectManagerId,
          transferredAt: new Date().toISOString(),
          reason: reason || ''
        }
      }
    });
  } catch (error: any) {
    console.error('Transfer project manager error:', error);
    res.status(500).json({ error: '移交操作失败，请稍后重试' });
  }
});



export default router;