const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('🔍 检查数据库中的用户...');
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        role: true,
        password: true,
        createdAt: true
      }
    });
    
    console.log(`\n📊 找到 ${users.length} 个用户:`);
    
    for (const user of users) {
      console.log(`\n👤 用户: ${user.email}`);
      console.log(`   ID: ${user.id}`);
      console.log(`   用户名: ${user.username}`);
      console.log(`   姓名: ${user.name || 'N/A'}`);
      console.log(`   角色: ${user.role}`);
      console.log(`   创建时间: ${user.createdAt}`);
      console.log(`   密码哈希: ${user.password.substring(0, 20)}...`);
      
      // 测试密码验证
      const testPasswords = ['admin123', 'user123', '123456'];
      for (const testPassword of testPasswords) {
        const isValid = await bcrypt.compare(testPassword, user.password);
        if (isValid) {
          console.log(`   ✅ 密码匹配: ${testPassword}`);
          break;
        }
      }
    }
    
  } catch (error) {
    console.error('❌ 查询用户失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();