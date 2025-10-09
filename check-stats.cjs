const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDatabaseStats() {
  try {
    console.log('=== 数据库统计信息 ===\n');
    
    // 统计用户总数
    const userCount = await prisma.user.count();
    console.log(`用户总数: ${userCount}`);
    
    // 按角色统计用户
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    const regularUserCount = await prisma.user.count({ where: { role: 'USER' } });
    console.log(`  - 管理员: ${adminCount}`);
    console.log(`  - 普通用户: ${regularUserCount}`);
    
    // 统计项目总数
    const projectCount = await prisma.project.count();
    console.log(`\n项目总数: ${projectCount}`);
    
    // 按状态统计项目 (LV1-LV9)
    const lv1Projects = await prisma.project.count({ where: { status: 'LV1' } });
    const lv2Projects = await prisma.project.count({ where: { status: 'LV2' } });
    const lv3Projects = await prisma.project.count({ where: { status: 'LV3' } });
    const lv4Projects = await prisma.project.count({ where: { status: 'LV4' } });
    const lv5Projects = await prisma.project.count({ where: { status: 'LV5' } });
    const lv6Projects = await prisma.project.count({ where: { status: 'LV6' } });
    const lv7Projects = await prisma.project.count({ where: { status: 'LV7' } });
    const lv8Projects = await prisma.project.count({ where: { status: 'LV8' } });
    const lv9Projects = await prisma.project.count({ where: { status: 'LV9' } });
    
    console.log(`\n按状态统计:`);
    console.log(`  - LV1状态: ${lv1Projects}`);
    console.log(`  - LV2状态: ${lv2Projects}`);
    console.log(`  - LV3状态: ${lv3Projects}`);
    console.log(`  - LV4状态: ${lv4Projects}`);
    console.log(`  - LV5状态: ${lv5Projects}`);
    console.log(`  - LV6状态: ${lv6Projects}`);
    console.log(`  - LV7状态: ${lv7Projects}`);
    console.log(`  - LV8状态: ${lv8Projects}`);
    console.log(`  - LV9状态: ${lv9Projects}`);
    
    // 按分类统计项目
    const activeCategory = await prisma.project.count({ where: { category: 'ACTIVE' } });
    const inactiveCategory = await prisma.project.count({ where: { category: 'INACTIVE' } });
    const keyCategory = await prisma.project.count({ where: { category: 'KEY' } });
    const closedCategory = await prisma.project.count({ where: { category: 'CLOSED' } });
    
    console.log(`\n按分类统计:`);
    console.log(`  - 活跃项目: ${activeCategory}`);
    console.log(`  - 非活跃项目: ${inactiveCategory}`);
    console.log(`  - 重点项目: ${keyCategory}`);
    console.log(`  - 已关闭项目: ${closedCategory}`);
    
    console.log('\n=== 统计完成 ===');
    
  } catch (error) {
    console.error('查询数据库统计信息失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseStats();