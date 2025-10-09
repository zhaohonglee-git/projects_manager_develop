#!/bin/sh
set -e

echo "Starting Project Manager Application..."

# 等待数据库连接
echo "Waiting for database connection..."
COUNTER=0
MAX_RETRIES=30
until timeout 30 npx prisma db push --accept-data-loss 2>/dev/null; do
  COUNTER=$((COUNTER+1))
  if [ $COUNTER -ge $MAX_RETRIES ]; then
    echo "Database connection timeout after $MAX_RETRIES attempts"
    exit 1
  fi
  echo "Database is unavailable - sleeping (attempt $COUNTER/$MAX_RETRIES)"
  sleep 5
done

echo "Database is ready!"

# 运行数据库迁移
echo "Running database migrations..."
timeout 60 npx prisma db push || (echo "Database migration timeout" && exit 1)

# 启动应用
echo "Starting the application..."
exec node dist/server.js