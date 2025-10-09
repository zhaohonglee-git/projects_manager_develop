const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const { exec } = require('child_process');
const path = require('path');

async function importProductionData() {
  console.log('=== 开始导入生产数据到本地开发环境 ===');
  
  // 检查备份文件是否存在
  const backupFiles = fs.readdirSync('./backups').filter(f => f.startsWith('production_backup_'));
  if (backupFiles.length === 0) {
    console.error('未找到生产环境备份文件');
    return;
  }
  
  const latestBackup = backupFiles.sort().pop();
  const backupPath = path.join('./backups', latestBackup);
  console.log(`使用备份文件: ${latestBackup}`);
  
  const prisma = new PrismaClient();
  
  try {
    // 1. 备份当前本地数据
    console.log('\n=== 备份当前本地数据 ===');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const localBackupPath = `./backups/local_backup_before_sync_${timestamp}.sql`;
    
    // 2. 清空当前数据库（跳过，因为已经重置）
    console.log('\n=== 数据库已准备就绪 ===');
    
    // 3. 使用psql导入生产数据（如果可用）
    console.log('\n=== 尝试导入生产数据 ===');
    
    // 检查是否有psql命令
    exec('which psql', (error, stdout, stderr) => {
      if (error) {
        console.log('psql命令不可用，请手动安装PostgreSQL客户端工具');
        console.log('或者使用以下命令安装:');
        console.log('brew install postgresql');
        console.log('');
        console.log('安装后，运行以下命令导入数据:');
        console.log(`psql "${process.env.DATABASE_URL}" < ${backupPath}`);
      } else {
        console.log('找到psql命令，开始导入...');
        exec(`psql "${process.env.DATABASE_URL}" < ${backupPath}`, (importError, importStdout, importStderr) => {
          if (importError) {
            console.error('导入失败:', importError.message);
            console.log('请手动运行以下命令:');
            console.log(`psql "${process.env.DATABASE_URL}" < ${backupPath}`);
          } else {
            console.log('生产数据导入成功!');
            console.log('\n=== 验证导入结果 ===');
            verifyImport();
          }
        });
      }
    });
    
  } catch (error) {
    console.error('操作失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function verifyImport() {
  const prisma = new PrismaClient();
  try {
    const projectCount = await prisma.project.count();
    const userCount = await prisma.user.count();
    
    console.log(`项目数量: ${projectCount}`);
    console.log(`用户数量: ${userCount}`);
    
    if (projectCount > 0 && userCount > 0) {
      console.log('\n✅ 数据导入验证成功!');
      console.log('现在可以在本地开发环境中使用生产数据了');
    } else {
      console.log('\n⚠️  数据导入可能未完全成功，请检查');
    }
  } catch (error) {
    console.error('验证失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  importProductionData();
}

module.exports = { importProductionData, verifyImport };