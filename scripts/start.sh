#!/bin/bash
set -e

echo "Starting Project Manager Application..."

# 等待数据库连接
echo "Waiting for database connection..."
until npx prisma db push --accept-data-loss 2>/dev/null; do
  echo "Database is unavailable - sleeping"
  sleep 2
done

echo "Database is ready!"

# 运行数据库迁移
echo "Running database migrations..."
npx prisma db push

# 启动应用
echo "Starting the application..."
exec node api/server.js