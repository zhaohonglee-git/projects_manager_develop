#!/bin/bash

# 项目管理系统部署脚本
# 适用于 CentOS 7/8 和 RHEL 系统

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# 检查是否为 root 用户
check_root() {
    if [[ $EUID -eq 0 ]]; then
        log_error "请不要使用 root 用户运行此脚本"
        exit 1
    fi
}

# 检查系统要求
check_system() {
    log_info "检查系统要求..."
    
    # 检查操作系统
    if [[ ! -f /etc/redhat-release ]]; then
        log_error "此脚本仅支持 CentOS/RHEL 系统"
        exit 1
    fi
    
    # 检查系统版本
    OS_VERSION=$(cat /etc/redhat-release)
    log_info "检测到系统: $OS_VERSION"
    
    # 检查内存
    MEMORY=$(free -m | awk 'NR==2{printf "%.1f", $2/1024}')
    if (( $(echo "$MEMORY < 2.0" | bc -l) )); then
        log_warning "系统内存少于 2GB，可能影响性能"
    fi
    
    # 检查磁盘空间
    DISK_SPACE=$(df -h / | awk 'NR==2 {print $4}' | sed 's/G//')
    if (( $(echo "$DISK_SPACE < 10" | bc -l) )); then
        log_error "磁盘空间不足 10GB，无法继续部署"
        exit 1
    fi
    
    log_success "系统检查通过"
}

# 安装 Docker
install_docker() {
    log_info "安装 Docker..."
    
    if command -v docker &> /dev/null; then
        log_info "Docker 已安装，跳过安装步骤"
        return
    fi
    
    # 卸载旧版本
    sudo yum remove -y docker docker-client docker-client-latest docker-common docker-latest docker-latest-logrotate docker-logrotate docker-engine
    
    # 安装依赖
    sudo yum install -y yum-utils device-mapper-persistent-data lvm2
    
    # 添加 Docker 仓库
    sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
    
    # 安装 Docker
    sudo yum install -y docker-ce docker-ce-cli containerd.io
    
    # 启动 Docker
    sudo systemctl start docker
    sudo systemctl enable docker
    
    # 添加用户到 docker 组
    sudo usermod -aG docker $USER
    
    log_success "Docker 安装完成"
}

# 安装 Docker Compose
install_docker_compose() {
    log_info "安装 Docker Compose..."
    
    if command -v docker &> /dev/null && docker compose version &> /dev/null; then
        log_info "Docker Compose 已安装，跳过安装步骤"
        return
    fi
    
    # 对于 CentOS Stream 9，Docker Compose 通常已经包含在 Docker 安装中
    # 如果需要单独安装，使用以下命令：
    log_info "检查 Docker Compose 插件..."
    if ! docker compose version &> /dev/null; then
        log_warning "Docker Compose 插件未找到，请手动安装"
        log_info "在 CentOS Stream 9 上，通常使用: dnf install docker-compose-plugin"
    fi
    
    log_success "Docker Compose 安装完成"
}

# 配置防火墙
config_firewall() {
    log_info "配置防火墙..."
    
    # 检查防火墙状态
    if sudo systemctl is-active --quiet firewalld; then
        log_info "配置 firewalld 规则"
        sudo firewall-cmd --permanent --add-port=80/tcp
        sudo firewall-cmd --permanent --add-port=443/tcp
        sudo firewall-cmd --permanent --add-port=3000/tcp
        sudo firewall-cmd --reload
    elif sudo systemctl is-active --quiet iptables; then
        log_info "配置 iptables 规则"
        sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
        sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT
        sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
        sudo service iptables save
    else
        log_warning "未检测到防火墙服务，请手动开放端口 80, 443, 3000"
    fi
    
    log_success "防火墙配置完成"
}

# 创建项目目录
setup_project() {
    log_info "设置项目目录..."
    
    PROJECT_DIR="/opt/projects-manager"
    
    # 创建项目目录
    sudo mkdir -p $PROJECT_DIR
    sudo chown $USER:$USER $PROJECT_DIR
    
    # 创建必要的子目录
    mkdir -p $PROJECT_DIR/{uploads,logs,backups,ssl}
    
    log_success "项目目录创建完成: $PROJECT_DIR"
}

# 生成环境配置
generate_env() {
    log_info "生成环境配置..."
    
    ENV_FILE="/opt/projects-manager/.env.production"
    
    if [[ -f $ENV_FILE ]]; then
        log_warning "环境配置文件已存在，跳过生成"
        return
    fi
    
    # 生成随机密码
    DB_PASSWORD=$(openssl rand -base64 32)
    REDIS_PASSWORD=$(openssl rand -base64 32)
    JWT_SECRET=$(openssl rand -base64 64)
    
    cat > $ENV_FILE << EOF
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
DOMAIN=localhost
SSL_EMAIL=admin@localhost

# 备份配置
BACKUP_SCHEDULE=0 2 * * *
BACKUP_RETENTION_DAYS=30
EOF
    
    log_success "环境配置文件生成完成"
    log_warning "请编辑 $ENV_FILE 文件，设置正确的域名和邮箱"
}

# 部署应用
deploy_app() {
    log_info "部署应用..."
    
    cd /opt/projects-manager
    
    # 构建并启动服务
    docker compose -f docker-compose.prod.yml up -d --build
    
    log_success "应用部署完成"
}

# 等待服务启动
wait_for_services() {
    log_info "等待服务启动..."
    
    # 等待应用启动
    for i in {1..30}; do
        if curl -f http://localhost:3000/api/health &> /dev/null; then
            log_success "应用服务已启动"
            break
        fi
        
        if [[ $i -eq 30 ]]; then
            log_error "应用启动超时"
            exit 1
        fi
        
        sleep 10
    done
}

# 显示部署信息
show_info() {
    log_success "部署完成！"
    echo
    echo "=== 部署信息 ==="
    echo "应用地址: http://$(hostname -I | awk '{print $1}'):3000"
    echo "项目目录: /opt/projects-manager"
    echo "日志目录: /opt/projects-manager/logs"
    echo "备份目录: /opt/projects-manager/backups"
    echo
    echo "=== 常用命令 ==="
    echo "查看服务状态: docker compose -f /opt/projects-manager/docker-compose.prod.yml ps"
    echo "查看日志: docker compose -f /opt/projects-manager/docker-compose.prod.yml logs -f"
    echo "重启服务: docker compose -f /opt/projects-manager/docker-compose.prod.yml restart"
    echo "停止服务: docker compose -f /opt/projects-manager/docker-compose.prod.yml down"
    echo
    echo "=== 下一步 ==="
    echo "1. 编辑环境配置: vi /opt/projects-manager/.env.production"
    echo "2. 配置域名和 SSL 证书"
    echo "3. 设置定期备份"
}

# 主函数
main() {
    log_info "开始部署项目管理系统..."
    
    check_root
    check_system
    install_docker
    install_docker_compose
    config_firewall
    setup_project
    generate_env
    deploy_app
    wait_for_services
    show_info
    
    log_success "部署脚本执行完成！"
}

# 执行主函数
main "$@"