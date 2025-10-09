import * as XLSX from 'xlsx';
import { Project, ProjectStatus, Priority, User } from '../types';
import { getStatusText } from './statusUtils';

// 根据用户截图中的表头定义Excel列结构
interface ExcelRow {
  序号: number;
  项目名称: string;
  项目预计金额: string;
  状态: string;
  优先级: string;
  项目经理: string;
  市场人员: string;
  项目简介: string;
  项目支撑时间: string;
  项目归属: string;
  合同金额: string;
  物料成本: string;
  交付成本: string;
  毛利: string;
  毛利率: string;
  里程碑事件: string;
  本周工作: string;
  下周工作计划: string;
  售前方案支持阶段: string;
  招投标支持阶段: string;
  细化设计阶段: string;
}

// 优先级映射
const getPriorityText = (priority: Priority): string => {
  switch (priority) {
    case Priority.HIGH:
      return '高';
    case Priority.MEDIUM:
      return '中';
    case Priority.LOW:
      return '低';
    default:
      return '未知';
  }
};

// 项目归属映射
const getProjectOwnershipText = (ownership: string): string => {
  switch (ownership) {
    case 'EQUIPMENT_SALES':
      return '设备销售';
    case 'OPERATION':
      return '运营';
    case 'INDUSTRY_SERVICE':
      return '产业服务';
    default:
      return ownership || '未知';
  }
};

// 格式化金额
const formatAmount = (amount: number | undefined): string => {
  if (amount === undefined || amount === null) return '';
  return `¥${amount.toLocaleString()}`;
};

// 格式化金额为纯数值（用于项目预计金额和合同金额）
const formatAmountAsNumber = (amount: number | undefined): string => {
  if (amount === undefined || amount === null) return '';
  return amount.toString();
};

// 格式化百分比
const formatPercentage = (rate: number | undefined): string => {
  if (rate === undefined || rate === null) return '';
  return `${(rate * 100).toFixed(2)}%`;
};

// 格式化日期
const formatDate = (date: string | undefined): string => {
  if (!date) return '';
  return new Date(date).toLocaleDateString('zh-CN');
};

// 格式化团队信息
const formatTeam = (team: any[] | string | undefined, users: User[] = []): string => {
  if (!team) return '';
  
  // 处理字符串格式的团队数据（JSON字符串）
  let teamArray: any[] = [];
  if (typeof team === 'string') {
    try {
      teamArray = JSON.parse(team);
    } catch (error) {
      console.warn('Failed to parse team data:', team);
      return '';
    }
  } else if (Array.isArray(team)) {
    teamArray = team;
  } else {
    return '';
  }
  
  if (teamArray.length === 0) return '';
  
  return teamArray.map(member => {
    if (typeof member === 'object' && member !== null) {
      const userId = member.userId || '';
      const responsibilities = member.responsibilities || '';
      
      // 根据userId查找用户名
      const user = users.find(u => u.id === userId);
      const userName = user ? user.name : userId;
      
      if (userName && responsibilities) {
        return `${userName}(${responsibilities})`;
      } else if (userName) {
        return userName;
      } else if (responsibilities) {
        return responsibilities;
      }
    }
    return member || '';
  }).filter(item => item).join('; ');
};

// 将项目数据转换为Excel行数据
const convertProjectToExcelRow = (project: Project, index: number, users: User[] = []): ExcelRow => {
  return {
    序号: index + 1,
    项目名称: project.name || '',
    项目预计金额: formatAmountAsNumber(project.budget),
    状态: getStatusText(project.status),
    优先级: getPriorityText(project.priority),
    项目经理: project.projectManager?.name || '',
    市场人员: project.marketStaff || '',
    项目简介: project.projectIntro || '',
    项目支撑时间: project.supportTime || '',
    项目归属: getProjectOwnershipText(project.projectOwnership),
    合同金额: formatAmountAsNumber(project.contractAmount),
    物料成本: formatAmountAsNumber(project.materialCost),
    交付成本: formatAmountAsNumber(project.deliveryCost),
    毛利: formatAmountAsNumber(project.grossProfit),
    毛利率: formatPercentage(project.grossProfitRate),
    里程碑事件: project.milestones || '',
    本周工作: project.weeklyWork || '',
    下周工作计划: project.nextWeekPlan || '',
    售前方案支持阶段: formatTeam(project.firstStageTeam, users),
    招投标支持阶段: formatTeam(project.secondStageTeam, users),
    细化设计阶段: formatTeam(project.thirdStageTeam, users)
  };
};

// 导出项目数据为Excel文件
export const exportProjectsToExcel = (projects: Project[], users: User[] = [], filename?: string) => {
  try {
    // 转换数据
    const excelData = projects.map((project, index) => 
      convertProjectToExcelRow(project, index, users)
    );

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    
    // 创建工作表
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    
    // 设置列宽
    const columnWidths = [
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
      { wch: 20 },  // 第一阶段团队
      { wch: 20 },  // 第二阶段团队
      { wch: 20 }   // 第三阶段团队
    ];
    
    worksheet['!cols'] = columnWidths;
    
    // 添加工作表到工作簿
    XLSX.utils.book_append_sheet(workbook, worksheet, '项目列表');
    
    // 生成文件名
    const defaultFilename = `项目列表_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xlsx`;
    const finalFilename = filename || defaultFilename;
    
    // 导出文件
    XLSX.writeFile(workbook, finalFilename);
    
    return {
      success: true,
      message: `成功导出 ${projects.length} 个项目到 ${finalFilename}`,
      filename: finalFilename
    };
  } catch (error) {
    console.error('Excel导出失败:', error);
    return {
      success: false,
      message: `导出失败: ${error instanceof Error ? error.message : '未知错误'}`,
      filename: null
    };
  }
};

// 导出选中的项目
export const exportSelectedProjects = (selectedProjects: Project[], users: User[] = []) => {
  if (selectedProjects.length === 0) {
    return {
      success: false,
      message: '请先选择要导出的项目',
      filename: null
    };
  }
  
  const filename = `选中项目列表_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xlsx`;
  return exportProjectsToExcel(selectedProjects, users, filename);
};

// 导出所有项目
export const exportAllProjects = (allProjects: Project[], users: User[] = []) => {
  if (allProjects.length === 0) {
    return {
      success: false,
      message: '没有项目可以导出',
      filename: null
    };
  }
  
  const filename = `全部项目列表_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xlsx`;
  return exportProjectsToExcel(allProjects, users, filename);
};