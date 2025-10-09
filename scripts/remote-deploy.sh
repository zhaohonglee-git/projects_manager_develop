#!/bin/bash

# 远程部署脚本
# 用于将项目管理系统部署到远程服务器
# 服务器地址: root@172.16.161.250

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置变量
REMOTE_HOST="172.16.161.250"
REMOTE_USER="root"
REMOTE_PATH="/opt/projects-manager"
LOCAL_PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/.."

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

# 检查本地环境
check_local_env() {
    log_info "检查本地环境..."
    
    # 检查 SSH 连接
    if ! command -v ssh &> /dev/null; then
        log_error "SSH 客户端未安装"
        exit 1
    fi
    
    # 检查 rsync
    if ! command -v rsync &> /dev/null; then
        log_error "rsync 未安装，请先安装 rsync"
        exit 1
    fi
    
    # 检查项目文件
    if [[ ! -f "$LOCAL_PROJECT_DIR/package.json" ]]; then
        log_error "未找到项目文件，请在项目根目录运行此脚本"
        exit 1
    fi
    
    log_success "本地环境检查通过"
}

# 测试 SSH 连接
test_ssh_connection() {
    log_info "测试 SSH 连接到 $REMOTE_USER@$REMOTE_HOST..."
    
    if ! ssh -o ConnectTimeout=10 -o BatchMode=yes "$REMOTE_USER@$REMOTE_HOST" "echo 'SSH连接成功'" &> /dev/null; then
        log_error "无法连接到远程服务器 $REMOTE_USER@$REMOTE_HOST"
        log_error "请检查:"
        echo "  1. 服务器地址是否正确"
        echo "  2. SSH 密钥是否已配置"
        echo "  3. 服务器是否可访问"
        echo "  4. 防火墙是否开放 SSH 端口"
        exit 1
    fi
    
    log_success "SSH 连接测试成功"
}

# 检查远程服务器环境
check_remote_env() {
    log_info "检查远程服务器环境..."
    
    # 检查操作系统
    OS_INFO=$(ssh "$REMOTE_USER@$REMOTE_HOST" "cat /etc/os-release | grep PRETTY_NAME" 2>/dev/null || echo "Unknown")
    log_info "远程服务器系统: $OS_INFO"
    
    # 检查内存
    MEMORY=$(ssh "$REMOTE_USER@$REMOTE_HOST" "free -m | awk 'NR==2{printf \"%.1f\", \$2/1024}'")
    log_info "服务器内存: ${MEMORY}GB"
    
    if (( $(echo "$MEMORY < 2.0" | bc -l) )); then
        log_warning "服务器内存少于 2GB，可能影响性能"
    fi
    
    # 检查磁盘空间
    DISK_SPACE=$(ssh "$REMOTE_USER@$REMOTE_HOST" "df -h / | awk 'NR==2 {print \$4}' | sed 's/G//'")
    log_info "可用磁盘空间: ${DISK_SPACE}GB"
    
    if (( $(echo "$DISK_SPACE < 10" | bc -l) )); then
        log_error "磁盘空间不足 10GB，无法继续部署"
        exit 1
    fi
    
    log_success "远程服务器环境检查通过"
}

# 安装远程依赖
install_remote_dependencies() {
    log_info "安装远程服务器依赖..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << 'EOF'
        # 更新系统包
        if command -v yum &> /dev/null; then
            yum update -y
            yum install -y curl wget git unzip bc
        elif command -v apt &> /dev/null; then
            apt update
            apt install -y curl wget git unzip bc
        fi
        
        # 安装 Docker
        if ! command -v docker &> /dev/null; then
            curl -fsSL https://get.docker.com -o get-docker.sh
            sh get-docker.sh
            systemctl start docker
            systemctl enable docker
        fi
        
        # 检查 Docker Compose
        if ! docker compose version &> /dev/null; then
            echo "Docker Compose 插件未找到"
            echo "在 CentOS Stream 9 上，通常使用: dnf install docker-compose-plugin"
            echo "或者 Docker Compose 已经包含在 Docker 安装中"
        else
            echo "Docker Compose 已可用"
        fi
EOF
    
    log_success "远程依赖安装完成"
}

# 配置远程防火墙
config_remote_firewall() {
    log_info "配置远程服务器防火墙..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << 'EOF'
        # 检查并配置防火墙
        if systemctl is-active --quiet firewalld; then
            firewall-cmd --permanent --add-port=80/tcp
            firewall-cmd --permanent --add-port=443/tcp
            firewall-cmd --permanent --add-port=3000/tcp
            firewall-cmd --reload
        elif systemctl is-active --quiet ufw; then
            ufw allow 80/tcp
            ufw allow 443/tcp
            ufw allow 3000/tcp
        elif command -v iptables &> /dev/null; then
            iptables -A INPUT -p tcp --dport 80 -j ACCEPT
            iptables -A INPUT -p tcp --dport 443 -j ACCEPT
            iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
            # 保存 iptables 规则
            if command -v iptables-save &> /dev/null; then
                iptables-save > /etc/iptables/rules.v4 2>/dev/null || true
            fi
        fi
EOF
    
    log_success "防火墙配置完成"
}

# 创建远程项目目录
setup_remote_project() {
    log_info "设置远程项目目录..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        # 创建项目目录
        mkdir -p $REMOTE_PATH
        mkdir -p $REMOTE_PATH/{uploads,logs,backups,ssl}
        
        # 设置权限
        chmod 755 $REMOTE_PATH
        chmod 777 $REMOTE_PATH/{uploads,logs,backups}
EOF
    
    log_success "远程项目目录创建完成"
}

# 同步项目文件
sync_project_files() {
    log_info "同步项目文件到远程服务器..."
    
    # 排除不需要的文件和目录
    rsync -avz --progress \
        --exclude 'node_modules' \
        --exclude '.git' \
        --exclude 'dist' \
        --exclude 'build' \
        --exclude '.env*' \
        --exclude 'logs' \
        --exclude 'uploads' \
        --exclude 'backups' \
        --exclude 'test-results' \
        --exclude 'playwright-report' \
        --exclude '.trae' \
        "$LOCAL_PROJECT_DIR/" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH/"
    
    log_success "项目文件同步完成"
}

# 生成远程环境配置
generate_remote_env() {
    log_info "生成远程环境配置..."
    
    # 生成随机密码
    DB_PASSWORD=$(openssl rand -base64 32)
    REDIS_PASSWORD=$(openssl rand -base64 32)
    JWT_SECRET=$(openssl rand -base64 64)
    
    # 获取服务器IP
    SERVER_IP=$(ssh "$REMOTE_USER@$REMOTE_HOST" "hostname -I | awk '{print \$1}'")
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
cat > $REMOTE_PATH/.env.production << 'ENVEOF'
# 生产环境配置
NODE_ENV=production
PORT=3000

# 数据库配置
POSTGRES_DB=projects_manager
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$DB_PASSWORD
DATABASE_URL=postgresql://postgres:$DB_PASSWORD@postgres:5432/projects_manager

# Redis 配置
REDIS_PASSWORD=$REDIS_PASSWORD
REDIS_URL=redis://:$REDIS_PASSWORD@redis:6379

# JWT 密钥
JWT_SECRET=$JWT_SECRET

# 文件上传配置
UPLOAD_MAX_SIZE=10485760
UPLOAD_DIR=/app/uploads

# 日志配置
LOG_LEVEL=info
LOG_DIR=/app/logs

# 域名配置
DOMAIN=$SERVER_IP
SSL_EMAIL=admin@$SERVER_IP

# 备份配置
BACKUP_SCHEDULE=0 2 * * *
BACKUP_RETENTION_DAYS=30
ENVEOF
EOF
    
    log_success "远程环境配置生成完成"
    log_info "服务器IP: $SERVER_IP"
}

# 部署应用到远程服务器
deploy_remote_app() {
    log_info "在远程服务器部署应用..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        # 构建并启动服务
        docker compose -f docker-compose.prod.yml down || true
        docker compose -f docker-compose.prod.yml up -d --build
EOF
    
    log_success "应用部署完成"
}

# 等待远程服务启动
wait_for_remote_services() {
    log_info "等待远程服务启动..."
    
    # 获取服务器IP
    SERVER_IP=$(ssh "$REMOTE_USER@$REMOTE_HOST" "hostname -I | awk '{print \$1}'")
    
    # 等待应用启动
    for i in {1..30}; do
        if curl -f "http://$SERVER_IP:3000/api/health" &> /dev/null; then
            log_success "远程应用服务已启动"
            break
        fi
        
        if [[ $i -eq 30 ]]; then
            log_error "远程应用启动超时"
            log_info "请检查远程服务器日志:"
            echo "  ssh $REMOTE_USER@$REMOTE_HOST 'cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml logs'"
            exit 1
        fi
        
        echo -n "."
        sleep 10
    done
}

# 显示部署信息
show_deployment_info() {
    SERVER_IP=$(ssh "$REMOTE_USER@$REMOTE_HOST" "hostname -I | awk '{print \$1}'")
    
    log_success "远程部署完成！"
    echo
    echo "=== 部署信息 ==="
    echo "服务器地址: $REMOTE_USER@$REMOTE_HOST"
    echo "应用地址: http://$SERVER_IP:3000"
    echo "项目目录: $REMOTE_PATH"
    echo "日志目录: $REMOTE_PATH/logs"
    echo "备份目录: $REMOTE_PATH/backups"
    echo
    echo "=== 远程管理命令 ==="
    echo "查看服务状态: ssh $REMOTE_USER@$REMOTE_HOST 'cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml ps'"
    echo "查看日志: ssh $REMOTE_USER@$REMOTE_HOST 'cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml logs -f'"
    echo "重启服务: ssh $REMOTE_USER@$REMOTE_HOST 'cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml restart'"
    echo "停止服务: ssh $REMOTE_USER@$REMOTE_HOST 'cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml down'"
    echo
    echo "=== 本地管理脚本 ==="
    echo "查看远程日志: ./scripts/remote-logs.sh"
    echo "远程备份: ./scripts/remote-backup.sh"
    echo "远程监控: ./scripts/remote-monitor.sh"
    echo
    echo "=== 下一步 ==="
    echo "1. 访问应用: http://$SERVER_IP:3000"
    echo "2. 配置域名和 SSL 证书（可选）"
    echo "3. 设置定期备份"
    echo "4. 配置监控和告警"
}

# 主函数
main() {
    log_info "开始远程部署项目管理系统到 $REMOTE_USER@$REMOTE_HOST..."
    
    check_local_env
    test_ssh_connection
    check_remote_env
    install_remote_dependencies
    config_remote_firewall
    setup_remote_project
    sync_project_files
    generate_remote_env
    deploy_remote_app
    wait_for_remote_services
    show_deployment_info
    
    log_success "远程部署脚本执行完成！"
}

# 执行主函数
main "$@"