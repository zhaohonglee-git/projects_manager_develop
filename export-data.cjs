const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function exportData() {
  try {
    console.log('=== 导出本地数据库数据 ===\n');
    
    // 导出用户数据
    const users = await prisma.user.findMany();
    console.log(`导出 ${users.length} 个用户`);
    
    // 导出项目数据
    const projects = await prisma.project.findMany();
    console.log(`导出 ${projects.length} 个项目`);
    
    // 创建备份目录
    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    
    // 生成SQL插入语句
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const sqlFile = path.join(backupDir, `data_export_${timestamp}.sql`);
    
    let sqlContent = '-- 数据导出文件\n';
    sqlContent += `-- 导出时间: ${new Date().toISOString()}\n`;
    sqlContent += '-- 清理现有数据\n';
    sqlContent += 'DELETE FROM projects;\n';
    sqlContent += 'DELETE FROM users;\n\n';
    
    // 导出用户数据
    sqlContent += '-- 用户数据\n';
    for (const user of users) {
      const values = [
        `'${user.id}'`,
        `'${user.email.replace(/'/g, "''")}'`,
        `'${user.username.replace(/'/g, "''")}'`,
        user.name ? `'${user.name.replace(/'/g, "''")}'` : 'NULL',
        `'${user.password}'`,
        `'${user.role}'`,
        `'${user.createdAt.toISOString()}'`,
        `'${user.updatedAt.toISOString()}'`
      ];
      
      sqlContent += `INSERT INTO users (id, email, username, name, password, role, "createdAt", "updatedAt") VALUES (${values.join(', ')});\n`;
    }
    
    sqlContent += '\n-- 项目数据\n';
    for (const project of projects) {
      const values = [
        `'${project.id}'`,
        `'${project.name.replace(/'/g, "''")}'`,
        project.description ? `'${project.description.replace(/'/g, "''")}'` : 'NULL',
        `'${project.status}'`,
        project.priority ? `'${project.priority}'` : 'NULL',
        project.startDate ? `'${project.startDate.toISOString()}'` : 'NULL',
        project.endDate ? `'${project.endDate.toISOString()}'` : 'NULL',
        project.contractAmount ? project.contractAmount : 'NULL',
        project.category ? `'${project.category}'` : 'NULL',
        `'${project.ownerId}'`,
        project.projectManagerId ? `'${project.projectManagerId}'` : 'NULL',
        `'${project.createdAt.toISOString()}'`,
        `'${project.updatedAt.toISOString()}'`
      ];
      
      sqlContent += `INSERT INTO projects (id, name, description, status, priority, "startDate", "endDate", "contractAmount", category, "ownerId", "projectManagerId", "createdAt", "updatedAt") VALUES (${values.join(', ')});\n`;
    }
    
    // 写入文件
    fs.writeFileSync(sqlFile, sqlContent);
    console.log(`\n数据导出完成: ${sqlFile}`);
    console.log(`文件大小: ${(fs.statSync(sqlFile).size / 1024).toFixed(2)} KB`);
    
    return sqlFile;
    
  } catch (error) {
    console.error('导出数据失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

exportData().catch(console.error);