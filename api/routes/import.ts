import express from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { z } from 'zod';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { prisma as db } from '../lib/db';
import { UserRole } from '@prisma/client';

const router = express.Router();

// 配置multer用于文件上传
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持Excel文件(.xlsx, .xls)和CSV文件'));
    }
  }
});

// 项目导入数据验证schema - 与前端导出模板一致
const projectImportSchema = z.object({
  name: z.string().min(1, '项目名称不能为空'),
  budget: z.number().optional(), // 项目预计金额
  status: z.enum(['LV1', 'LV2', 'LV3', 'LV4', 'LV5', 'LV6', 'LV7', 'LV8', 'LV9']).default('LV1'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  startDate: z.string().optional(), // 开始日期
  endDate: z.string().optional(), // 结束日期
  projectManagerName: z.string().optional(), // 项目经理姓名
  marketStaff: z.string().optional(), // 市场人员
  projectIntro: z.string().optional(), // 项目简介
  supportTime: z.string().optional(), // 项目支撑时间
  projectOwnership: z.enum(['EQUIPMENT_SALES', 'OPERATION', 'INDUSTRY_SERVICE']).optional(),
  contractAmount: z.number().optional(), // 合同金额
  materialCost: z.number().optional(), // 物料成本
  deliveryCost: z.number().optional(), // 交付成本
  grossProfit: z.number().optional(), // 毛利
  grossProfitRate: z.number().optional(), // 毛利率
  milestones: z.string().optional(), // 里程碑事件
  weeklyWork: z.string().optional(), // 本周工作
  nextWeekPlan: z.string().optional(), // 下周工作计划
  firstStageTeam: z.string().optional(), // 售前方案支持阶段
  secondStageTeam: z.string().optional(), // 招投标支持阶段
  thirdStageTeam: z.string().optional() // 细化设计阶段
});

// 解析Excel文件
function parseExcelFile(buffer: Buffer): any[] {
  try {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (jsonData.length < 2) {
      throw new Error('Excel文件必须包含表头和至少一行数据');
    }
    
    const headers = jsonData[0] as string[];
    const rows = jsonData.slice(1) as any[][];
    
    // 将行数据转换为对象
    const data = rows.map((row, index) => {
      const obj: any = {};
      headers.forEach((header, colIndex) => {
        if (row[colIndex] !== undefined && row[colIndex] !== null && row[colIndex] !== '') {
          obj[header] = row[colIndex];
        }
      });
      obj._rowIndex = index + 2; // Excel行号（从2开始，因为第1行是表头）
      return obj;
    }).filter(obj => Object.keys(obj).length > 1); // 过滤空行
    
    return data;
  } catch (error) {
    throw new Error(`Excel文件解析失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
}

// 数据映射函数 - 与前端导出模板保持一致
function mapExcelDataToProject(excelRow: any): any {
  const mapping: { [key: string]: string } = {
    '序号': '_序号', // 忽略序号字段
    '项目名称': 'name',
    '项目预计金额': 'budget',
    '状态': 'status',
    '优先级': 'priority',
    '项目经理': 'projectManagerName',
    '市场人员': 'marketStaff',
    '项目简介': 'projectIntro',
    '项目支撑时间': 'supportTime',
    '项目归属': 'projectOwnership',
    '合同金额': 'contractAmount',
    '物料成本': 'materialCost',
    '交付成本': 'deliveryCost',
    '毛利': 'grossProfit',
    '毛利率': 'grossProfitRate',
    '里程碑事件': 'milestones',
    '本周工作': 'weeklyWork',
    '下周工作计划': 'nextWeekPlan',
    '售前方案支持阶段': 'firstStageTeam',
    '招投标支持阶段': 'secondStageTeam',
    '细化设计阶段': 'thirdStageTeam'
  };
  
  const mappedData: any = {};
  
  Object.keys(excelRow).forEach(key => {
    if (key === '_rowIndex') {
      mappedData._rowIndex = excelRow[key];
      return;
    }
    
    const mappedKey = mapping[key] || key;
    let value = excelRow[key];
    
    // 忽略序号字段
    if (mappedKey === '_序号') {
      return;
    }
    
    // 数据类型转换
    if (['budget', 'materialCost', 'deliveryCost', 'contractAmount', 'grossProfit'].includes(mappedKey)) {
      // 处理金额字段，移除可能的单位和格式化
      if (typeof value === 'string') {
        value = value.replace(/[万元,]/g, '').trim();
      }
      value = parseFloat(value) || undefined;
    }
    
    // 处理毛利率字段
    if (mappedKey === 'grossProfitRate' && value) {
      if (typeof value === 'string') {
        value = value.replace('%', '').trim();
      }
      value = parseFloat(value) || undefined;
    }
    
    // 处理优先级映射
    if (mappedKey === 'priority' && value) {
      const priorityMap: { [key: string]: string } = {
        '高': 'HIGH',
        '中': 'MEDIUM', 
        '低': 'LOW'
      };
      value = priorityMap[value] || value;
    }
    
    // 处理项目归属映射
    if (mappedKey === 'projectOwnership' && value) {
      const ownershipMap: { [key: string]: string } = {
        '设备销售': 'EQUIPMENT_SALES',
        '运营': 'OPERATION',
        '产业服务': 'INDUSTRY_SERVICE'
      };
      value = ownershipMap[value] || value;
    }
    
    if (value !== undefined && value !== null && value !== '') {
      mappedData[mappedKey] = value;
    }
  });
  
  return mappedData;
}

// 获取导入模板
router.get('/template', authenticateToken, async (req: AuthRequest, res) => {
  try {
    // 创建模板数据 - 与前端导出模板完全一致
    const templateData = [
      {
        '序号': 1,
        '项目名称': '示例项目1',
        '项目预计金额': '100',
        '状态': 'LV1',
        '优先级': '中',
        '项目经理': '张经理',
        '市场人员': '李市场',
        '项目简介': '这是一个示例项目的详细简介',
        '项目支撑时间': '2024年全年',
        '项目归属': '设备销售',
        '合同金额': '120',
        '物料成本': '50',
        '交付成本': '20',
        '毛利': '50',
        '毛利率': '41.67%',
        '里程碑事件': '第一阶段完成，进入第二阶段',
        '本周工作': '完成需求分析，开始设计阶段',
        '下周工作计划': '完成概要设计，开始详细设计',
        '售前方案支持阶段': '王工程师',
        '招投标支持阶段': '赵专员',
        '细化设计阶段': '陈设计师'
      },
      {
        '序号': 2,
        '项目名称': '示例项目2',
        '项目预计金额': '200',
        '状态': 'LV2',
        '优先级': '高',
        '项目经理': '刘经理',
        '市场人员': '周市场',
        '项目简介': '重要的战略项目，需要重点关注',
        '项目支撑时间': '2024年2-11月',
        '项目归属': '运营',
        '合同金额': '250',
        '物料成本': '80',
        '交付成本': '30',
        '毛利': '140',
        '毛利率': '56%',
        '里程碑事件': '需求分析完成，开始技术选型',
        '本周工作': '完成技术调研，确定技术方案',
        '下周工作计划': '开始原型开发，搭建基础架构',
        '售前方案支持阶段': '孙工程师',
        '招投标支持阶段': '吴专员',
        '细化设计阶段': '郑设计师'
      }
    ];
    
    // 创建工作簿
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(templateData);
    
    // 设置列宽 - 与前端导出模板一致
    const colWidths = [
      { wch: 6 },   // 序号
      { wch: 20 },  // 项目名称
      { wch: 15 },  // 项目预计金额
      { wch: 10 },  // 状态
      { wch: 8 },   // 优先级
      { wch: 12 },  // 项目经理
      { wch: 12 },  // 市场人员
      { wch: 20 },  // 项目简介
      { wch: 15 },  // 项目支撑时间
      { wch: 12 },  // 项目归属
      { wch: 15 },  // 合同金额
      { wch: 15 },  // 物料成本
      { wch: 15 },  // 交付成本
      { wch: 15 },  // 毛利
      { wch: 10 },  // 毛利率
      { wch: 30 },  // 里程碑事件
      { wch: 25 },  // 本周工作
      { wch: 25 },  // 下周工作计划
      { wch: 20 },  // 售前方案支持阶段
      { wch: 20 },  // 招投标支持阶段
      { wch: 20 }   // 细化设计阶段
    ];
    ws['!cols'] = colWidths;
    
    XLSX.utils.book_append_sheet(wb, ws, '项目数据');
    
    // 生成Excel文件
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename*=UTF-8\'\'\'%E9%A1%B9%E7%9B%AE%E5%AF%BC%E5%85%A5%E6%A8%A1%E6%9D%BF.xlsx');
    res.send(buffer);
  } catch (error) {
    console.error('生成模板失败:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'TEMPLATE_GENERATION_ERROR',
        message: '生成模板失败',
        details: error instanceof Error ? error.message : '未知错误'
      }
    });
  }
});

// 预览导入数据
router.post('/preview', authenticateToken, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILE',
          message: '请选择要上传的文件'
        }
      });
    }
    
    // 解析Excel文件
    const rawData = parseExcelFile(req.file.buffer);
    
    if (rawData.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'EMPTY_FILE',
          message: 'Excel文件中没有有效数据'
        }
      });
    }
    
    // 数据映射和验证
    const validData: any[] = [];
    const errors: any[] = [];
    const projectNames = new Set<string>();
    
    for (const row of rawData) {
      try {
        const mappedData = mapExcelDataToProject(row);
        const validatedData = projectImportSchema.parse(mappedData);
        
        // 额外验证
        const rowErrors: any[] = [];
        
        // 检查项目名称重复
        if (validatedData.name) {
          if (projectNames.has(validatedData.name)) {
            rowErrors.push({
              field: 'name',
              message: '项目名称在导入文件中重复'
            });
          } else {
            projectNames.add(validatedData.name);
            
            // 检查数据库中是否已存在
            const existingProject = await db.project.findFirst({
              where: { name: validatedData.name }
            });
            if (existingProject) {
              rowErrors.push({
                field: 'name',
                message: '项目名称已存在于系统中'
              });
            }
          }
        }
        
        // 日期验证
        if (validatedData.startDate && validatedData.endDate) {
          const startDate = new Date(validatedData.startDate);
          const endDate = new Date(validatedData.endDate);
          if (startDate > endDate) {
            rowErrors.push({
              field: 'endDate',
              message: '结束日期不能早于开始日期'
            });
          }
        }
        
        // 验证项目经理姓名
        if (validatedData.projectManagerName) {
          const projectManager = await db.user.findFirst({
            where: { name: validatedData.projectManagerName }
          });
          if (!projectManager) {
            rowErrors.push({
              field: 'projectManagerName',
              message: '项目经理姓名在系统中不存在'
            });
          }
        }
        
        if (rowErrors.length > 0) {
          errors.push({
            rowIndex: row._rowIndex,
            errors: rowErrors
          });
        } else {
          validData.push({
            ...validatedData,
            _rowIndex: row._rowIndex
          });
        }
      } catch (error) {
        if (error instanceof z.ZodError) {
          errors.push({
            rowIndex: row._rowIndex,
            errors: error.issues.map(issue => ({
              field: issue.path.join('.'),
              message: issue.message,
              value: issue.code === 'invalid_type' ? row[issue.path[0]] : undefined
            }))
          });
        } else {
          errors.push({
            rowIndex: row._rowIndex,
            errors: [{
              field: 'general',
              message: error instanceof Error ? error.message : '数据处理错误'
            }]
          });
        }
      }
    }
    
    res.json({
      success: true,
      data: {
        totalRows: rawData.length,
        validRows: validData.length,
        errorRows: errors.length,
        validData: validData.slice(0, 10), // 只返回前10条预览
        errors: errors.slice(0, 20), // 只返回前20个错误
        hasMore: {
          validData: validData.length > 10,
          errors: errors.length > 20
        }
      }
    });
  } catch (error) {
    console.error('预览导入数据失败:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'PREVIEW_ERROR',
        message: '预览导入数据失败',
        details: error instanceof Error ? error.message : '未知错误'
      }
    });
  }
});

// 执行数据导入
router.post('/execute', authenticateToken, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    const user = req.user;
    
    // 检查权限（只有管理员可以导入数据）
    if (user.role !== UserRole.ADMIN) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: '只有管理员可以导入数据'
        }
      });
    }
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_FILE',
          message: '请选择要上传的文件'
        }
      });
    }
    
    // 解析Excel文件
    const rawData = parseExcelFile(req.file.buffer);
    
    if (rawData.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'EMPTY_FILE',
          message: 'Excel文件中没有有效数据'
        }
      });
    }
    
    // 数据映射和验证
    const validData: any[] = [];
    const errors: any[] = [];
    const projectNames = new Set<string>();
    
    for (const row of rawData) {
      try {
        const mappedData = mapExcelDataToProject(row);
        const validatedData = projectImportSchema.parse(mappedData);
        
        // 额外验证
        const rowErrors: any[] = [];
        
        // 检查项目名称重复
        if (validatedData.name) {
          if (projectNames.has(validatedData.name)) {
            rowErrors.push({
              field: 'name',
              message: '项目名称在导入文件中重复'
            });
          } else {
            projectNames.add(validatedData.name);
            
            // 检查数据库中是否已存在
            const existingProject = await db.project.findFirst({
              where: { name: validatedData.name }
            });
            if (existingProject) {
              rowErrors.push({
                field: 'name',
                message: '项目名称已存在于系统中'
              });
            }
          }
        }
        
        // 日期验证
        if (validatedData.startDate && validatedData.endDate) {
          const startDate = new Date(validatedData.startDate);
          const endDate = new Date(validatedData.endDate);
          if (startDate > endDate) {
            rowErrors.push({
              field: 'endDate',
              message: '结束日期不能早于开始日期'
            });
          }
        }
        
        // 验证项目经理姓名
        if (validatedData.projectManagerName) {
          const projectManager = await db.user.findFirst({
            where: { name: validatedData.projectManagerName }
          });
          if (!projectManager) {
            rowErrors.push({
              field: 'projectManagerName',
              message: '项目经理姓名在系统中不存在'
            });
          }
        }
        
        if (rowErrors.length > 0) {
          errors.push({
            rowIndex: row._rowIndex,
            errors: rowErrors
          });
        } else {
          validData.push({
            ...validatedData,
            _rowIndex: row._rowIndex
          });
        }
      } catch (error) {
        if (error instanceof z.ZodError) {
          errors.push({
            rowIndex: row._rowIndex,
            errors: error.issues.map(issue => ({
              field: issue.path.join('.'),
              message: issue.message
            }))
          });
        }
      }
    }
    
    if (validData.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_VALID_DATA',
          message: '没有有效的数据可以导入',
          details: errors
        }
      });
    }
    
    // 批量插入数据
    const importResults = {
      successful: 0,
      failed: 0,
      errors: [] as any[]
    };
    
    for (const projectData of validData) {
      try {
        // 移除行索引和项目经理姓名
        const { _rowIndex, projectManagerName, ...projectCreateData } = projectData;
        
        // 查找项目经理
        let projectManagerId = undefined;
        if (projectManagerName) {
          const projectManager = await db.user.findFirst({
            where: { name: projectManagerName }
          });
          if (projectManager) {
            projectManagerId = projectManager.id;
          } else {
            console.warn(`项目经理姓名 ${projectManagerName} 未找到对应用户`);
          }
        }
        
        // 创建项目
        await db.project.create({
          data: {
            ...projectCreateData,
            projectManagerId,
            ownerId: user.id
          }
        });
        
        importResults.successful++;
      } catch (error) {
        importResults.failed++;
        importResults.errors.push({
          rowIndex: projectData._rowIndex,
          projectName: projectData.name,
          error: error instanceof Error ? error.message : '创建项目失败'
        });
      }
    }
    
    res.json({
      success: true,
      data: {
        totalProcessed: validData.length,
        successful: importResults.successful,
        failed: importResults.failed,
        validationErrors: errors.length,
        importErrors: importResults.errors
      },
      message: `导入完成：成功 ${importResults.successful} 个，失败 ${importResults.failed} 个`
    });
  } catch (error) {
    console.error('执行数据导入失败:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'IMPORT_ERROR',
        message: '执行数据导入失败',
        details: error instanceof Error ? error.message : '未知错误'
      }
    });
  }
});

export default router;