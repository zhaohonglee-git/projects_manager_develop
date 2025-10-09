#!/bin/bash
set -e

echo "Initializing database..."

# 等待数据库连接
echo "Waiting for database connection..."
until npx prisma db push --accept-data-loss 2>/dev/null; do
  echo "Database is unavailable - sleeping"
  sleep 2
done

echo "Database is ready!"

# 运行数据库迁移
echo "Running database migrations..."
npx prisma migrate deploy

# 生成 Prisma 客户端
echo "Generating Prisma client..."
npx prisma generate

# 创建默认管理员用户
echo "Creating default admin user..."
node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function createAdminUser() {
  const prisma = new PrismaClient();
  
  try {
    // 检查是否已存在管理员用户
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });
    
    if (existingAdmin) {
      console.log('Admin user already exists:', existingAdmin.email);
      return;
    }
    
    // 创建默认管理员用户
    const hashedPassword = await bcrypt.hash('admin123456', 10);
    
    const admin = await prisma.user.create({
      data: {
        email: 'admin@projects.com',
        username: 'admin',
        name: '系统管理员',
        password: hashedPassword,
        role: 'ADMIN'
      }
    });
    
    console.log('Default admin user created:', admin.email);
    console.log('Default password: admin123456');
    console.log('Please change the password after first login!');
    
  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    await prisma.\$disconnect();
  }
}

createAdminUser();
"

echo "Database initialization completed!"