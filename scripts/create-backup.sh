#!/bin/bash

# 创建备份脚本
# 使用方法: ./scripts/create-backup.sh [备份描述]

set -e

# 配置变量
REMOTE_HOST="172.16.161.250"
REMOTE_USER="root"
REMOTE_PATH="/home/projects_manager"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 获取备份描述
BACKUP_DESC=${1:-"manual-backup"}
BACKUP_TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="${BACKUP_TIMESTAMP}_${BACKUP_DESC}"

echo -e "${BLUE}📦 创建远程服务器备份${NC}"
echo -e "${YELLOW}服务器: ${REMOTE_HOST}${NC}"
echo -e "${YELLOW}备份名称: ${BACKUP_NAME}${NC}"
echo ""

# 1. 检查远程服务器连接
echo -e "${BLUE}🔍 步骤 1: 检查服务器连接${NC}"
if ! ssh -o ConnectTimeout=10 ${REMOTE_USER}@${REMOTE_HOST} 'echo "连接成功"' > /dev/null 2>&1; then
    echo -e "${RED}❌ 无法连接到服务器 ${REMOTE_HOST}${NC}"
    exit 1
fi
echo -e "${GREEN}✅ 服务器连接正常${NC}"
echo ""

# 2. 检查服务状态
echo -e "${BLUE}📊 步骤 2: 检查当前服务状态${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager
echo "当前 Docker 容器状态:"
docker compose -f docker-compose.prod.yml ps
EOF
echo ""

# 3. 创建备份目录
echo -e "${BLUE}📁 步骤 3: 创建备份目录${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager

# 创建备份根目录
mkdir -p backups

# 创建本次备份目录
mkdir -p backups/$BACKUP_NAME

echo "备份目录已创建: backups/$BACKUP_NAME"
EOF
echo -e "${GREEN}✅ 备份目录创建完成${NC}"
echo ""

# 4. 备份应用文件
echo -e "${BLUE}💾 步骤 4: 备份应用文件${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager

echo "备份应用代码..."
if [ -d "api" ]; then
    cp -r api backups/$BACKUP_NAME/
    echo "✅ API 代码已备份"
else
    echo "⚠️  API 目录不存在"
fi

echo "备份前端文件..."
if [ -d "dist" ]; then
    cp -r dist backups/$BACKUP_NAME/
    echo "✅ 前端文件已备份"
else
    echo "⚠️  前端 dist 目录不存在"
fi

echo "备份 Nginx 配置..."
if [ -d "nginx" ]; then
    cp -r nginx backups/$BACKUP_NAME/
    echo "✅ Nginx 配置已备份"
else
    echo "⚠️  Nginx 目录不存在"
fi

echo "备份数据库配置..."
if [ -d "prisma" ]; then
    cp -r prisma backups/$BACKUP_NAME/
    echo "✅ Prisma 配置已备份"
else
    echo "⚠️  Prisma 目录不存在"
fi
EOF
echo ""

# 5. 备份配置文件
echo -e "${BLUE}⚙️  步骤 5: 备份配置文件${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager

echo "备份环境配置..."
if [ -f ".env.production" ]; then
    cp .env.production backups/$BACKUP_NAME/
    echo "✅ 生产环境配置已备份"
else
    echo "⚠️  .env.production 文件不存在"
fi

echo "备份 Docker 配置..."
if [ -f "docker-compose.prod.yml" ]; then
    cp docker-compose.prod.yml backups/$BACKUP_NAME/
    echo "✅ Docker Compose 配置已备份"
else
    echo "⚠️  docker-compose.prod.yml 文件不存在"
fi

echo "备份 package.json..."
if [ -f "package.json" ]; then
    cp package.json backups/$BACKUP_NAME/
    echo "✅ package.json 已备份"
else
    echo "⚠️  package.json 文件不存在"
fi

if [ -f "package-lock.json" ]; then
    cp package-lock.json backups/$BACKUP_NAME/
    echo "✅ package-lock.json 已备份"
else
    echo "⚠️  package-lock.json 文件不存在"
fi
EOF
echo ""

# 6. 创建备份信息文件
echo -e "${BLUE}📝 步骤 6: 创建备份信息文件${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << EOF
cd /home/projects_manager/backups/$BACKUP_NAME

# 创建备份信息文件
cat > backup_info.txt << EOL
备份信息
========

备份时间: $(date '+%Y-%m-%d %H:%M:%S')
备份名称: $BACKUP_NAME
备份描述: $BACKUP_DESC
服务器: $REMOTE_HOST
备份路径: /home/projects_manager/backups/$BACKUP_NAME

备份内容:
EOL

# 列出备份的文件和目录
echo "文件和目录:" >> backup_info.txt
ls -la >> backup_info.txt

echo "" >> backup_info.txt
echo "Docker 容器状态 (备份时):" >> backup_info.txt
cd /home/projects_manager
docker compose -f docker-compose.prod.yml ps >> backups/$BACKUP_NAME/backup_info.txt

echo "备份信息文件已创建"
EOF
echo ""

# 7. 计算备份大小
echo -e "${BLUE}📏 步骤 7: 计算备份大小${NC}"
BACKUP_SIZE=$(ssh ${REMOTE_USER}@${REMOTE_HOST} "du -sh /home/projects_manager/backups/$BACKUP_NAME | cut -f1")
echo -e "${GREEN}✅ 备份大小: ${BACKUP_SIZE}${NC}"
echo ""

# 8. 清理旧备份 (保留最近10个)
echo -e "${BLUE}🧹 步骤 8: 清理旧备份${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager/backups

# 计算备份数量
BACKUP_COUNT=$(ls -1 | grep -E "^[0-9]{8}_[0-9]{6}_" | wc -l)

if [ $BACKUP_COUNT -gt 10 ]; then
    echo "当前备份数量: $BACKUP_COUNT，清理旧备份..."
    # 删除最旧的备份，保留最新的10个
    ls -1 | grep -E "^[0-9]{8}_[0-9]{6}_" | sort | head -n $((BACKUP_COUNT - 10)) | xargs rm -rf
    echo "已清理 $((BACKUP_COUNT - 10)) 个旧备份"
else
    echo "当前备份数量: $BACKUP_COUNT，无需清理"
fi
EOF
echo ""

# 9. 显示备份列表
echo -e "${BLUE}📋 步骤 9: 当前备份列表${NC}"
ssh ${REMOTE_USER}@${REMOTE_HOST} << 'EOF'
cd /home/projects_manager/backups
echo "可用的备份版本:"
ls -la | grep "^d" | awk '{print $9 "\t" $6 " " $7 " " $8}' | grep -v "^\.$" | grep -v "^\.\.$" | sort -r
EOF
echo ""

echo -e "${GREEN}🎉 备份创建完成！${NC}"
echo -e "${BLUE}备份信息:${NC}"
echo "  - 备份名称: ${BACKUP_NAME}"
echo "  - 备份大小: ${BACKUP_SIZE}"
echo "  - 备份路径: ${REMOTE_PATH}/backups/${BACKUP_NAME}"
echo ""
echo -e "${YELLOW}💡 使用提示:${NC}"
echo "- 使用 ./scripts/rollback.sh 进行回滚"
echo "- 使用 ./scripts/remote-monitor.sh 监控服务状态"
echo "- 建议在每次重要部署前都创建备份"
echo ""