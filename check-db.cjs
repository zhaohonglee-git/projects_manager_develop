const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDatabase() {
  try {
    console.log('=== 检查数据库数据 ===\n');
    
    // 检查用户
    const users = await prisma.user.findMany();
    console.log('用户列表:');
    users.forEach(u => {
      console.log(`- ${u.email} (${u.role}) - ID: ${u.id}`);
    });
    
    // 检查项目
    const projects = await prisma.project.findMany();
    console.log('\n项目列表:');
    projects.forEach(p => {
      console.log(`- ${p.name} (ID: ${p.id}, ownerId: ${p.ownerId})`);
    });
    
    // 检查管理员用户
    const adminUser = users.find(u => u.role === 'ADMIN');
    if (adminUser) {
      console.log(`\n管理员用户: ${adminUser.email} (ID: ${adminUser.id})`);
      
      // 检查管理员能看到的项目
      console.log('\n管理员可以看到所有项目:');
      projects.forEach(p => {
        console.log(`- ${p.name}`);
      });
    }
    
    // 检查普通用户
    const regularUsers = users.filter(u => u.role === 'USER');
    if (regularUsers.length > 0) {
      console.log('\n普通用户及其项目:');
      for (const user of regularUsers) {
        const userProjects = projects.filter(p => p.ownerId === user.id);
        console.log(`- ${user.email}: ${userProjects.length} 个项目`);
        userProjects.forEach(p => console.log(`  * ${p.name}`));
      }
    }
    
  } catch (error) {
    console.error('检查数据库失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabase();