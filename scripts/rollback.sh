#!/bin/bash

# 快速回滚脚本
# 使用方法: ./scripts/rollback.sh

set -e

# 配置变量
REMOTE_HOST="172.16.161.250"
REMOTE_USER="root"
REMOTE_PATH="/home/projects_manager"
BACKUP_PATH="/home/projects_manager/backups"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔄 项目回滚工具${NC}"
echo -e "${YELLOW}目标服务器: ${REMOTE_HOST}${NC}"
echo ""

# 检查备份目录
echo -e "${BLUE}📋 检查可用的备份版本${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
if [ ! -d "/home/projects_manager/backups" ]; then
    echo "备份目录不存在，创建备份目录..."
    mkdir -p /home/projects_manager/backups
    echo "备份目录已创建，但没有可用的备份版本"
    exit 1
fi

echo "可用的备份版本:"
ls -la /home/projects_manager/backups/ | grep "^d" | awk '{print $9}' | grep -v "^\.$" | grep -v "^\.\.$" | sort -r
EOF

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ 没有找到可用的备份版本${NC}"
    echo -e "${YELLOW}💡 建议: 在下次部署前先创建备份${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}请选择要回滚到的版本 (输入备份目录名，如: 2024-01-15_14-30-25):${NC}"
read -p "版本: " BACKUP_VERSION

if [ -z "$BACKUP_VERSION" ]; then
    echo -e "${RED}❌ 未选择版本，退出回滚${NC}"
    exit 1
fi

# 验证备份版本是否存在
echo -e "${BLUE}🔍 验证备份版本${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} "test -d /home/projects_manager/backups/$BACKUP_VERSION"

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ 备份版本 $BACKUP_VERSION 不存在${NC}"
    exit 1
fi

echo -e "${GREEN}✅ 备份版本验证通过${NC}"
echo ""

# 确认回滚操作
echo -e "${YELLOW}⚠️  确认回滚操作${NC}"
echo "即将回滚到版本: $BACKUP_VERSION"
echo "这将会:"
echo "  1. 停止当前运行的服务"
echo "  2. 备份当前版本"
echo "  3. 恢复到指定版本"
echo "  4. 重新启动服务"
echo ""
read -p "确认执行回滚? (y/N): " CONFIRM

if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
    echo -e "${YELLOW}回滚操作已取消${NC}"
    exit 0
fi

echo ""
echo -e "${BLUE}🚀 开始回滚操作...${NC}"

# 1. 创建当前版本的备份
echo -e "${BLUE}📦 步骤 1: 备份当前版本${NC}"
CURRENT_BACKUP="rollback-$(date +%Y%m%d_%H%M%S)"
echo "创建当前版本备份: $CURRENT_BACKUP"

ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager

# 创建当前版本备份
mkdir -p backups/$CURRENT_BACKUP

# 备份应用代码
cp -r api backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp -r dist backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp -r nginx backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp -r prisma backups/$CURRENT_BACKUP/ 2>/dev/null || true

# 备份配置文件
cp .env.production backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp docker-compose.prod.yml backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp package.json backups/$CURRENT_BACKUP/ 2>/dev/null || true
cp package-lock.json backups/$CURRENT_BACKUP/ 2>/dev/null || true

echo "当前版本已备份到: backups/$CURRENT_BACKUP"
EOF

echo -e "${GREEN}✅ 当前版本备份完成${NC}"
echo ""

# 2. 停止当前服务
echo -e "${BLUE}🛑 步骤 2: 停止当前服务${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager
echo "停止 Docker 服务..."
docker compose -f docker-compose.prod.yml down
EOF

echo -e "${GREEN}✅ 服务已停止${NC}"
echo ""

# 3. 恢复到指定版本
echo -e "${BLUE}📥 步骤 3: 恢复到版本 $BACKUP_VERSION${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager

echo "恢复应用代码..."
rm -rf api dist nginx prisma 2>/dev/null || true
cp -r backups/$BACKUP_VERSION/api . 2>/dev/null || true
cp -r backups/$BACKUP_VERSION/dist . 2>/dev/null || true
cp -r backups/$BACKUP_VERSION/nginx . 2>/dev/null || true
cp -r backups/$BACKUP_VERSION/prisma . 2>/dev/null || true

echo "恢复配置文件..."
cp backups/$BACKUP_VERSION/.env.production . 2>/dev/null || true
cp backups/$BACKUP_VERSION/docker-compose.prod.yml . 2>/dev/null || true
cp backups/$BACKUP_VERSION/package.json . 2>/dev/null || true
cp backups/$BACKUP_VERSION/package-lock.json . 2>/dev/null || true

echo "版本恢复完成"
EOF

echo -e "${GREEN}✅ 版本恢复完成${NC}"
echo ""

# 4. 重新启动服务
echo -e "${BLUE}🚀 步骤 4: 重新启动服务${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager

echo "重新构建并启动服务..."
export NODE_ENV=production
docker compose -f docker-compose.prod.yml build app
docker compose -f docker-compose.prod.yml up -d

echo "等待服务启动..."
sleep 15

echo "检查服务状态..."
docker compose -f docker-compose.prod.yml ps
EOF

echo -e "${GREEN}✅ 服务重新启动完成${NC}"
echo ""

# 5. 验证回滚结果
echo -e "${BLUE}🔍 步骤 5: 验证回滚结果${NC}"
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
echo -e "${GREEN}🎉 回滚完成！${NC}"
echo -e "${BLUE}回滚信息:${NC}"
echo "  - 回滚到版本: $BACKUP_VERSION"
echo "  - 当前版本备份: $CURRENT_BACKUP"
echo "  - 访问地址: http://${REMOTE_HOST}:8888"
echo ""
echo -e "${YELLOW}💡 提示:${NC}"
echo "- 如果服务还在启动中，请等待 1-2 分钟后再访问"
echo "- 可以使用 ./scripts/remote-logs.sh 查看服务日志"
echo "- 可以使用 ./scripts/remote-monitor.sh 监控服务状态"
echo "- 如需再次回滚，当前版本已备份为: $CURRENT_BACKUP"
echo ""