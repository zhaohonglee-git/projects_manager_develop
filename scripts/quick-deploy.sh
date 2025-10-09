#!/bin/bash

# 快速部署脚本 - 从本地推送更新到生产服务器
# 使用方法: ./scripts/quick-deploy.sh

set -e  # 遇到错误立即退出

# 获取脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 加载配置文件
source "${SCRIPT_DIR}/deploy-config.sh"

# 验证配置
if ! validate_config; then
    exit 1
fi

LOCAL_PROJECT_PATH="$(pwd)"

log_info "🚀 开始快速部署到生产环境..."
echo -e "${YELLOW}目标服务器: ${REMOTE_HOST}${NC}"
echo ""

# 0. 创建部署前备份
if [ "$AUTO_BACKUP" = true ]; then
    log_info "📦 步骤 0: 创建部署前备份"
    echo "正在创建部署前备份..."
    "${SCRIPT_DIR}/create-backup.sh" "pre-deploy-$(date +%H%M%S)"
    if [ $? -eq 0 ]; then
        log_success "部署前备份创建成功"
    else
        log_error "备份创建失败，是否继续部署？"
        read -p "继续部署? (y/N): " CONTINUE_DEPLOY
        if [[ ! "$CONTINUE_DEPLOY" =~ ^[Yy]$ ]]; then
            log_warning "部署已取消"
            exit 1
        fi
    fi
    echo ""
fi

# 1. 检查本地环境
log_info "📋 步骤 1: 检查本地环境"
if ! check_local_environment; then
    exit 1
fi

log_success "本地环境检查通过"
echo ""

# 2. 构建前端应用
log_info "🔨 步骤 2: 构建前端应用"
echo "正在执行 ${BUILD_COMMAND}..."
${BUILD_COMMAND}

if [ $? -eq 0 ]; then
    log_success "前端构建成功"
else
    log_error "前端构建失败"
    exit 1
fi
echo ""

# 3. 同步文件到服务器
echo -e "${BLUE}📤 步骤 3: 同步文件到服务器${NC}"

# 同步前端构建文件
echo "同步前端构建文件..."
rsync -avz --progress --delete dist/ ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/dist/

# 同步后端代码
echo "同步后端代码..."
rsync -avz --progress \
    --exclude 'node_modules' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude 'test-results' \
    --exclude 'playwright-report' \
    api/ ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/api/

# 同步配置文件
echo "同步配置文件..."
rsync -avz --progress .env.production ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/
rsync -avz --progress docker-compose.prod.yml ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/
rsync -avz --progress package.json ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/
rsync -avz --progress package-lock.json ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/

# 同步 Nginx 配置
echo "同步 Nginx 配置..."
rsync -avz --progress nginx/ ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/nginx/

# 同步 Prisma 配置
echo "同步数据库配置..."
rsync -avz --progress prisma/ ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/prisma/

echo -e "${GREEN}✅ 文件同步完成${NC}"
echo ""

# 4. 重新部署服务
echo -e "${BLUE}🔄 步骤 4: 重新部署服务${NC}"
echo "正在重新部署 Docker 容器..."

ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager

# 设置环境变量
export NODE_ENV=production

# 重新构建并启动容器
echo "停止现有容器..."
docker compose -f docker-compose.prod.yml down

echo "重新构建应用镜像..."
docker compose -f docker-compose.prod.yml build app

echo "启动所有服务..."
docker compose -f docker-compose.prod.yml up -d

echo "等待服务启动..."
sleep 10

# 检查服务状态
echo "检查服务状态..."
docker compose -f docker-compose.prod.yml ps
EOF

echo -e "${GREEN}✅ 服务重新部署完成${NC}"
echo ""

# 5. 验证部署
echo -e "${BLUE}🔍 步骤 5: 验证部署${NC}"
echo "正在验证服务可用性..."

# 等待服务完全启动
sleep 5

# 检查健康状态
echo "检查 API 健康状态..."
if ssh ${REMOTE_USER}@${REMOTE_HOST} 'curl -f http://localhost:8888/api/health' > /dev/null 2>&1; then
    echo -e "${GREEN}✅ API 服务正常${NC}"
else
    echo -e "${YELLOW}⚠️  API 服务可能还在启动中${NC}"
fi

# 检查前端页面
echo "检查前端页面..."
if ssh ${REMOTE_USER}@${REMOTE_HOST} 'curl -f http://localhost:8888/' > /dev/null 2>&1; then
    echo -e "${GREEN}✅ 前端页面正常${NC}"
else
    echo -e "${YELLOW}⚠️  前端页面可能还在启动中${NC}"
fi

echo ""
echo -e "${GREEN}🎉 部署完成！${NC}"
echo -e "${BLUE}访问地址: http://${REMOTE_HOST}:8888${NC}"
echo ""
echo -e "${YELLOW}💡 提示:${NC}"
echo "- 如果服务还在启动中，请等待 1-2 分钟后再访问"
echo "- 可以使用 ./scripts/remote-logs.sh 查看服务日志"
echo "- 可以使用 ./scripts/remote-monitor.sh 监控服务状态"
echo ""