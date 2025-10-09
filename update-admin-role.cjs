const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateAdminRole() {
  try {
    console.log('🔄 更新管理员账户角色...');
    
    // 更新admin@example.com的角色为ADMIN
    const updatedUser = await prisma.user.update({
      where: {
        email: 'admin@example.com'
      },
      data: {
        role: 'ADMIN'
      },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true
      }
    });
    
    console.log('✅ 管理员角色更新成功:');
    console.log('   邮箱:', updatedUser.email);
    console.log('   用户名:', updatedUser.username);
    console.log('   姓名:', updatedUser.name);
    console.log('   角色:', updatedUser.role);
    
  } catch (error) {
    console.error('❌ 更新管理员角色失败:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

updateAdminRole();