#!/bin/bash

# 优化的项目管理系统部署脚本
# 解决部署过程中的卡死问题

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

# 超时执行函数
execute_with_timeout() {
    local timeout_duration=$1
    local command="$2"
    local description="$3"
    
    log_info "执行: $description"
    if timeout $timeout_duration bash -c "$command"; then
        log_success "$description 完成"
        return 0
    else
        log_error "$description 超时或失败"
        return 1
    fi
}

# 检查Docker服务状态
check_docker_status() {
    log_info "检查Docker服务状态..."
    
    if ! systemctl is-active --quiet docker; then
        log_error "Docker服务未运行，请先启动Docker"
        exit 1
    fi
    
    # 检查Docker Compose
    if ! docker compose version &> /dev/null; then
        log_error "Docker Compose未安装或不可用"
        exit 1
    fi
    
    log_success "Docker服务检查通过"
}

# 清理旧的构建缓存
clean_build_cache() {
    log_info "清理Docker构建缓存..."
    
    # 清理未使用的镜像和容器
    docker system prune -f --volumes || log_warning "清理缓存时出现警告"
    
    # 清理构建缓存
    docker builder prune -f || log_warning "清理构建缓存时出现警告"
    
    log_success "缓存清理完成"
}

# 停止现有服务
stop_existing_services() {
    log_info "停止现有服务..."
    
    if docker compose -f docker-compose.prod.yml ps -q | grep -q .; then
        execute_with_timeout 120 "docker compose -f docker-compose.prod.yml down --remove-orphans" "停止现有服务"
    else
        log_info "没有运行中的服务需要停止"
    fi
}

# 构建镜像
build_images() {
    log_info "开始构建Docker镜像..."
    
    # 设置Docker构建参数
    export DOCKER_BUILDKIT=1
    export COMPOSE_DOCKER_CLI_BUILD=1
    
    # 使用超时构建
    if ! execute_with_timeout 1800 "docker compose -f docker-compose.prod.yml build --no-cache --parallel" "构建Docker镜像"; then
        log_error "镜像构建失败，尝试单独构建各个服务"
        
        # 尝试单独构建app服务
        if ! execute_with_timeout 1200 "docker compose -f docker-compose.prod.yml build --no-cache app" "构建应用镜像"; then
            log_error "应用镜像构建失败"
            exit 1
        fi
    fi
}

# 启动服务
start_services() {
    log_info "启动服务..."
    
    # 分步启动服务
    execute_with_timeout 180 "docker compose -f docker-compose.prod.yml up -d postgres redis" "启动数据库服务"
    
    # 等待数据库就绪
    log_info "等待数据库服务就绪..."
    sleep 30
    
    # 启动应用服务
    execute_with_timeout 300 "docker compose -f docker-compose.prod.yml up -d app" "启动应用服务"
    
    # 启动Nginx
    execute_with_timeout 60 "docker compose -f docker-compose.prod.yml up -d nginx" "启动Nginx服务"
}

# 等待服务健康检查
wait_for_health() {
    log_info "等待服务健康检查..."
    
    local max_attempts=30
    local attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        attempt=$((attempt + 1))
        
        # 检查所有服务是否正在运行
        local running_services=$(docker compose -f docker-compose.prod.yml ps --services --filter "status=running" | wc -l)
        local total_services=$(docker compose -f docker-compose.prod.yml config --services | wc -l)
        
        if [ "$running_services" -eq "$total_services" ]; then
            log_success "所有服务已启动"
            return 0
        fi
        
        log_info "等待服务启动... (尝试 $attempt/$max_attempts) - $running_services/$total_services 服务运行中"
        sleep 10
    done
    
    log_error "服务启动超时"
    return 1
}

# 显示服务状态
show_status() {
    log_info "显示服务状态..."
    
    echo "=== Docker Compose 服务状态 ==="
    docker compose -f docker-compose.prod.yml ps
    
    echo "\n=== 服务日志 (最近50行) ==="
    docker compose -f docker-compose.prod.yml logs --tail=50
}

# 主部署函数
main_deploy() {
    log_info "开始优化部署流程..."
    
    # 检查前置条件
    check_docker_status
    
    # 清理缓存
    clean_build_cache
    
    # 停止现有服务
    stop_existing_services
    
    # 构建镜像
    build_images
    
    # 启动服务
    start_services
    
    # 等待健康检查
    if wait_for_health; then
        log_success "部署成功完成！"
        show_status
    else
        log_error "部署过程中出现问题"
        show_status
        exit 1
    fi
}

# 错误处理
trap 'log_error "部署过程中发生错误，正在清理..."; docker compose -f docker-compose.prod.yml logs --tail=100; exit 1' ERR

# 执行主函数
main_deploy "$@"

log_success "优化部署脚本执行完成！"