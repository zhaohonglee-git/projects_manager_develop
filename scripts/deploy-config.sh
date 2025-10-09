#!/bin/bash

# 部署配置文件
# 所有部署脚本的统一配置

# ===========================================
# 服务器配置
# ===========================================

# 远程服务器地址
export REMOTE_HOST="172.16.161.250"

# 远程服务器用户名
export REMOTE_USER="root"

# 远程部署路径
export REMOTE_PATH="/home/projects_manager"

# SSH 连接超时时间（秒）
export SSH_TIMEOUT=10

# ===========================================
# 应用配置
# ===========================================

# 应用端口
export APP_HTTP_PORT=8888
export APP_HTTPS_PORT=8443

# Node.js 环境
export NODE_ENV="production"

# ===========================================
# 部署配置
# ===========================================

# 构建命令
export BUILD_COMMAND="npm run build"

# 是否在部署前自动创建备份
export AUTO_BACKUP=true

# 备份保留数量
export BACKUP_KEEP_COUNT=10

# 部署后等待时间（秒）
export DEPLOY_WAIT_TIME=15

# 健康检查等待时间（秒）
export HEALTH_CHECK_WAIT=5

# ===========================================
# 同步配置
# ===========================================

# 需要同步的目录和文件
export SYNC_DIRS=(
    "api/"
    "dist/"
    "nginx/"
    "prisma/"
)

export SYNC_FILES=(
    ".env.production"
    "docker-compose.prod.yml"
    "package.json"
    "package-lock.json"
)

# 排除的文件和目录
export EXCLUDE_PATTERNS=(
    "node_modules"
    ".git"
    "test-results"
    "playwright-report"
    "*.log"
    ".DS_Store"
)

# ===========================================
# Docker 配置
# ===========================================

# Docker Compose 文件
export DOCKER_COMPOSE_FILE="docker-compose.prod.yml"

# 需要重新构建的服务
export REBUILD_SERVICES=("app")

# ===========================================
# 监控配置
# ===========================================

# 监控刷新间隔（秒）
export MONITOR_INTERVAL=30

# 日志显示行数
export LOG_TAIL_LINES=50

# ===========================================
# 颜色配置
# ===========================================

export RED='\033[0;31m'
export GREEN='\033[0;32m'
export YELLOW='\033[1;33m'
export BLUE='\033[0;34m'
export PURPLE='\033[0;35m'
export CYAN='\033[0;36m'
export NC='\033[0m' # No Color

# ===========================================
# 辅助函数
# ===========================================

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查SSH连接
check_ssh_connection() {
    if ! ssh -o ConnectTimeout=${SSH_TIMEOUT} ${REMOTE_USER}@${REMOTE_HOST} 'echo "连接成功"' > /dev/null 2>&1; then
        log_error "无法连接到服务器 ${REMOTE_HOST}"
        return 1
    fi
    return 0
}

# 检查本地环境
check_local_environment() {
    if [ ! -f "package.json" ]; then
        log_error "请在项目根目录下运行此脚本"
        return 1
    fi

    if [ ! -f ".env.production" ]; then
        log_error "缺少 .env.production 文件"
        return 1
    fi

    return 0
}

# 获取时间戳
get_timestamp() {
    date +%Y%m%d_%H%M%S
}

# 获取备份名称
get_backup_name() {
    local desc=${1:-"manual"}
    echo "$(get_timestamp)_${desc}"
}

# ===========================================
# 配置验证
# ===========================================

# 验证配置
validate_config() {
    local errors=0

    if [ -z "$REMOTE_HOST" ]; then
        log_error "REMOTE_HOST 未配置"
        ((errors++))
    fi

    if [ -z "$REMOTE_USER" ]; then
        log_error "REMOTE_USER 未配置"
        ((errors++))
    fi

    if [ -z "$REMOTE_PATH" ]; then
        log_error "REMOTE_PATH 未配置"
        ((errors++))
    fi

    if [ $errors -gt 0 ]; then
        log_error "配置验证失败，请检查 scripts/deploy-config.sh"
        return 1
    fi

    return 0
}

# ===========================================
# 配置显示
# ===========================================

# 显示当前配置
show_config() {
    echo -e "${BLUE}当前部署配置:${NC}"
    echo "═══════════════════════════════════════"
    echo -e "${YELLOW}服务器配置:${NC}"
    echo "  服务器地址: ${REMOTE_HOST}"
    echo "  用户名: ${REMOTE_USER}"
    echo "  部署路径: ${REMOTE_PATH}"
    echo "  SSH 超时: ${SSH_TIMEOUT}s"
    echo ""
    echo -e "${YELLOW}应用配置:${NC}"
    echo "  HTTP 端口: ${APP_HTTP_PORT}"
    echo "  HTTPS 端口: ${APP_HTTPS_PORT}"
    echo "  环境: ${NODE_ENV}"
    echo ""
    echo -e "${YELLOW}部署配置:${NC}"
    echo "  构建命令: ${BUILD_COMMAND}"
    echo "  自动备份: ${AUTO_BACKUP}"
    echo "  备份保留: ${BACKUP_KEEP_COUNT} 个"
    echo "  等待时间: ${DEPLOY_WAIT_TIME}s"
    echo "═══════════════════════════════════════"
    echo ""
}

# 如果直接运行此脚本，显示配置信息
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    show_config
fi