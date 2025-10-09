#!/bin/bash

# 生产环境部署脚本
# 使用方法: ./deploy-production.sh

set -e  # 遇到错误立即退出

echo "🚀 开始生产环境部署..."

# 检查必要文件
echo "📋 检查必要文件..."
if [ ! -f ".env.production" ]; then
    echo "❌ 错误: .env.production 文件不存在"
    echo "请复制 .env.production.example 为 .env.production 并填入实际配置"
    exit 1
fi

if [ ! -f "docker-compose.prod.yml" ]; then
    echo "❌ 错误: docker-compose.prod.yml 文件不存在"
    exit 1
fi

if [ ! -f "Dockerfile" ]; then
    echo "❌ 错误: Dockerfile 文件不存在"
    exit 1
fi

# 检查 Docker 是否运行
echo "🐳 检查 Docker 状态..."
if ! docker info > /dev/null 2>&1; then
    echo "❌ 错误: Docker 未运行，请启动 Docker"
    exit 1
fi

# 停止现有容器
echo "🛑 停止现有容器..."
docker-compose -f docker-compose.prod.yml down || true

# 清理旧镜像（可选）
read -p "是否清理旧的 Docker 镜像? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 清理旧镜像..."
    docker system prune -f
    docker image prune -f
fi

# 构建前端
echo "🏗️  构建前端..."
npm run build

# 构建并启动容器
echo "🐳 构建并启动 Docker 容器..."
docker-compose -f docker-compose.prod.yml up --build -d

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 30

# 检查服务状态
echo "🔍 检查服务状态..."
docker-compose -f docker-compose.prod.yml ps

# 检查健康状态
echo "🏥 检查应用健康状态..."
for i in {1..10}; do
    if curl -f http://localhost:8888/api/health > /dev/null 2>&1; then
        echo "✅ 应用健康检查通过"
        break
    else
        echo "⏳ 等待应用启动... ($i/10)"
        sleep 10
    fi
    
    if [ $i -eq 10 ]; then
        echo "❌ 应用健康检查失败"
        echo "📋 查看日志:"
        docker-compose -f docker-compose.prod.yml logs app
        exit 1
    fi
done

# 显示访问信息
echo ""
echo "🎉 部署完成!"
echo "📱 应用访问地址: http://localhost:8888"
echo "🔧 API 健康检查: http://localhost:8888/api/health"
echo "📊 查看日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "🛑 停止服务: docker-compose -f docker-compose.prod.yml down"
echo ""
echo "📋 容器状态:"
docker-compose -f docker-compose.prod.yml ps

echo "✅ 生产环境部署完成!"