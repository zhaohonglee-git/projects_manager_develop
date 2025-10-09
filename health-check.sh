#!/bin/bash

# 生产环境健康检查脚本
# 使用方法: ./health-check.sh

set -e

echo "🏥 开始健康检查..."

# 检查 Docker 容器状态
echo "🐳 检查 Docker 容器状态..."
if ! docker-compose -f docker-compose.prod.yml ps | grep -q "Up"; then
    echo "❌ 部分或全部容器未运行"
    docker-compose -f docker-compose.prod.yml ps
    exit 1
fi

echo "✅ 所有容器正在运行"

# 检查应用健康状态
echo "🔍 检查应用健康状态..."
if curl -f -s http://localhost:8888/api/health > /dev/null; then
    echo "✅ 应用健康检查通过"
else
    echo "❌ 应用健康检查失败"
    echo "📋 应用日志:"
    docker-compose -f docker-compose.prod.yml logs --tail=20 app
    exit 1
fi

# 检查数据库连接
echo "🗄️  检查数据库连接..."
if docker-compose -f docker-compose.prod.yml exec -T postgres pg_isready -U projects_user -d projects_manager_prod > /dev/null; then
    echo "✅ 数据库连接正常"
else
    echo "❌ 数据库连接失败"
    echo "📋 数据库日志:"
    docker-compose -f docker-compose.prod.yml logs --tail=20 postgres
    exit 1
fi

# 检查 Redis 连接
echo "🔴 检查 Redis 连接..."
if docker-compose -f docker-compose.prod.yml exec -T redis redis-cli ping | grep -q "PONG"; then
    echo "✅ Redis 连接正常"
else
    echo "❌ Redis 连接失败"
    echo "📋 Redis 日志:"
    docker-compose -f docker-compose.prod.yml logs --tail=20 redis
    exit 1
fi

# 检查 Nginx 状态
echo "🌐 检查 Nginx 状态..."
if curl -f -s http://localhost:8888 > /dev/null; then
    echo "✅ Nginx 服务正常"
else
    echo "❌ Nginx 服务异常"
    echo "📋 Nginx 日志:"
    docker-compose -f docker-compose.prod.yml logs --tail=20 nginx
    exit 1
fi

# 检查磁盘空间
echo "💾 检查磁盘空间..."
DISK_USAGE=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -gt 80 ]; then
    echo "⚠️  警告: 磁盘使用率 ${DISK_USAGE}%，建议清理空间"
else
    echo "✅ 磁盘空间充足 (${DISK_USAGE}%)"
fi

# 检查内存使用
echo "🧠 检查内存使用..."
MEM_USAGE=$(free | awk 'NR==2{printf "%.0f", $3*100/$2 }')
if [ "$MEM_USAGE" -gt 80 ]; then
    echo "⚠️  警告: 内存使用率 ${MEM_USAGE}%"
else
    echo "✅ 内存使用正常 (${MEM_USAGE}%)"
fi

# 显示容器资源使用情况
echo "📊 容器资源使用情况:"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"

echo ""
echo "🎉 健康检查完成!"
echo "📱 应用访问地址: http://localhost:8888"
echo "🔧 API 健康检查: http://localhost:8888/api/health"
echo "📊 查看实时日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "📈 查看容器状态: docker-compose -f docker-compose.prod.yml ps"

echo "✅ 系统运行正常!"