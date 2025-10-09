const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  // 清除现有数据
  await prisma.project.deleteMany()
  await prisma.user.deleteMany()

  // 创建管理员用户
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      username: 'admin',
      name: 'Administrator',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  // 创建普通用户
  const userPassword = await bcrypt.hash('user123', 12)
  const user = await prisma.user.create({
    data: {
      email: 'user@example.com',
      username: 'user',
      name: 'Regular User',
      password: userPassword,
      role: 'USER',
    },
  })

  // 创建5个团队成员账号
  const teamPassword = await bcrypt.hash('123456', 12)
  
  const teamMember1 = await prisma.user.create({
    data: {
      email: 'li.zhaohong@huatec.com',
      username: 'li.zhaohong',
      name: '李赵红',
      password: teamPassword,
      role: 'USER',
    },
  })

  const teamMember2 = await prisma.user.create({
    data: {
      email: 'zhu.baitong@huatec.com',
      username: 'zhu.baitong',
      name: '朱百通',
      password: teamPassword,
      role: 'USER',
    },
  })

  const teamMember3 = await prisma.user.create({
    data: {
      email: 'wang.peng@huatec.com',
      username: 'wang.peng',
      name: '王鹏',
      password: teamPassword,
      role: 'USER',
    },
  })

  const teamMember4 = await prisma.user.create({
    data: {
      email: 'zhang.yanlong@huatec.com',
      username: 'zhang.yanlong',
      name: '张延龙',
      password: teamPassword,
      role: 'USER',
    },
  })

  const teamMember5 = await prisma.user.create({
    data: {
      email: 'zhang.pengbo@huatec.com',
      username: 'zhang.pengbo',
      name: '张蓬勃',
      password: teamPassword,
      role: 'USER',
    },
  })

  // 创建测试项目
  const project1 = await prisma.project.create({
    data: {
      name: '智慧城市综合管理平台',
      description: '基于物联网和大数据技术的智慧城市综合管理平台建设项目',
      status: 'LV5',
      priority: 'HIGH',
      budget: 5000000,
      ownerId: admin.id,
      projectManagerId: admin.id,
      marketStaff: user.name,
      projectIntro: '该项目旨在构建一个集成化的智慧城市管理平台，通过物联网传感器、大数据分析和人工智能技术，实现城市基础设施的智能化监控和管理。',
      milestones: '需求分析完成,系统设计完成,核心模块开发完成',
      weeklyWork: '本周完成了用户权限模块的开发和测试，下周计划开始数据可视化模块的开发。',
      nextWeekPlan: '开始数据可视化模块开发，完成基础图表组件',
      contractAmount: 5200000,
      materialCost: 1500000,
      deliveryCost: 2000000,
      grossProfit: 1700000,
      grossProfitRate: 32.69,
      supportTime: '项目周期18个月，技术支持3年'
    }
  })

  const project2 = await prisma.project.create({
    data: {
      name: '工业物联网监控系统',
      description: '面向制造业的工业物联网实时监控和预警系统',
      status: 'LV3',
      priority: 'MEDIUM',
      budget: 3200000,
      ownerId: user.id,
      projectManagerId: user.id,
      marketStaff: admin.name,
      projectIntro: '为制造企业提供设备状态监控、生产数据分析、故障预警等功能的工业物联网解决方案。',
      milestones: '需求调研完成,技术方案确定',
      weeklyWork: '本周完成了设备接入协议的调研，下周开始原型系统开发。',
      nextWeekPlan: '开始原型系统开发，完成基础数据采集功能',
      contractAmount: 3500000,
      materialCost: 1000000,
      deliveryCost: 1200000,
      grossProfit: 1300000,
      grossProfitRate: 37.14,
      supportTime: '项目周期12个月，维护期2年'
    }
  })

  const project3 = await prisma.project.create({
    data: {
      name: '数据中心建设项目',
      description: '企业级数据中心基础设施建设和云平台部署',
      status: 'LV7',
      priority: 'HIGH',
      budget: 8000000,
      ownerId: admin.id,
      projectManagerId: user.id,
      marketStaff: admin.name,
      projectIntro: '建设高可用、高性能的企业级数据中心，包括服务器集群、存储系统、网络设备和云平台软件部署。',
      milestones: '硬件采购完成,机房建设完成,系统部署完成,性能测试完成',
      weeklyWork: '本周完成了系统性能优化和安全加固，下周进行最终验收测试。',
      nextWeekPlan: '进行最终验收测试，准备项目交付文档',
      contractAmount: 8500000,
      materialCost: 4000000,
      deliveryCost: 2500000,
      grossProfit: 2000000,
      grossProfitRate: 23.53,
      supportTime: '建设周期6个月，运维支持5年'
    }
  })

  console.log('Seed data created:')
  console.log('Admin:', admin)
  console.log('User:', user)
  console.log('Team Members:', [teamMember1, teamMember2, teamMember3, teamMember4, teamMember5])
  console.log('Projects:', [project1, project2, project3])
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })