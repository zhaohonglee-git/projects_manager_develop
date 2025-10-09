const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// 状态映射
const statusMap = {
  'LV1': 'LV1',
  'LV2': 'LV2', 
  'LV3': 'LV3',
  'LV4': 'LV4',
  'LV5': 'LV5',
  'LV6': 'LV6',
  'LV7': 'LV7',
  'LV8': 'LV8',
  'LV9': 'LV9'
};

// 优先级映射
const priorityMap = {
  'LOW': '低',
  'MEDIUM': '中',
  'HIGH': '高',
  'URGENT': '紧急'
};

// 格式化日期
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

// 转义CSV字段
function escapeCSVField(field) {
  if (field === null || field === undefined) return '';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function exportTemplateData() {
  try {
    console.log('开始导出数据...');
    
    // 获取所有项目数据，包含项目经理信息
    const projects = await prisma.project.findMany({
      include: {
        projectManager: true,
        owner: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    console.log(`找到 ${projects.length} 个项目`);
    
    // 获取所有用户数据
    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    console.log(`找到 ${users.length} 个用户`);
    
    // 生成CSV内容
    const csvHeader = '项目名称,项目描述,开始日期,结束日期,状态,优先级,预算,项目经理邮箱,团队成员邮箱';
    const csvRows = [csvHeader];
    
    // 为每个项目生成CSV行
    projects.forEach(project => {
      const projectManagerEmail = project.projectManager ? project.projectManager.email : '';
      
      // 随机选择一些用户作为团队成员（模拟数据）
      const teamMembers = users
        .filter(user => user.id !== project.projectManagerId && user.id !== project.ownerId)
        .slice(0, Math.floor(Math.random() * 3) + 1) // 1-3个团队成员
        .map(user => user.email)
        .join(',');
      
      const row = [
        escapeCSVField(project.name),
        escapeCSVField(project.description || ''),
        escapeCSVField(formatDate(project.startDate)),
        escapeCSVField(formatDate(project.endDate)),
        escapeCSVField(statusMap[project.status] || project.status),
        escapeCSVField(priorityMap[project.priority] || project.priority),
        escapeCSVField(project.budget || ''),
        escapeCSVField(projectManagerEmail),
        escapeCSVField(teamMembers)
      ].join(',');
      
      csvRows.push(row);
    });
    
    // 写入CSV文件
    const csvContent = csvRows.join('\n');
    const outputPath = path.join(__dirname, '../public/templates/项目数据导入模板.csv');
    
    // 确保目录存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, csvContent, 'utf8');
    
    console.log(`CSV模板文件已生成: ${outputPath}`);
    console.log(`包含 ${projects.length} 个项目数据`);
    console.log(`基于 ${users.length} 个用户数据`);
    
    // 显示前几行作为预览
    console.log('\n文件预览（前5行）:');
    csvRows.slice(0, 5).forEach((row, index) => {
      console.log(`${index + 1}: ${row}`);
    });
    
  } catch (error) {
    console.error('导出数据时发生错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 运行导出
exportTemplateData();