#!/bin/bash

# 项目管理系统监控服务启动脚本
# 用途：一键启动 Prometheus、Grafana、AlertManager 等监控服务
# 作者：项目管理系统
# 版本：1.0

set -e

# 配置变量
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
MONITORING_DIR="$SCRIPT_DIR"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# 检查 Docker 是否运行
check_docker() {
    log_info "检查 Docker 服务状态..."
    
    if ! docker info >/dev/null 2>&1; then
        log_error "Docker 服务未运行，请先启动 Docker"
        exit 1
    fi
    
    log_success "Docker 服务运行正常"
}

# 检查环境变量
check_environment() {
    log_info "检查环境变量..."
    
    # 检查必需的环境变量
    local required_vars=("POSTGRES_PASSWORD")
    local missing_vars=()
    
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -gt 0 ]; then
        log_error "缺少必需的环境变量: ${missing_vars[*]}"
        log_info "请设置以下环境变量:"
        for var in "${missing_vars[@]}"; do
            echo "  export $var=your_value"
        done
        exit 1
    fi
    
    # 设置默认值
    export GRAFANA_PASSWORD=${GRAFANA_PASSWORD:-admin123}
    export SMTP_PASSWORD=${SMTP_PASSWORD:-""}
    export WEBHOOK_PASSWORD=${WEBHOOK_PASSWORD:-webhook123}
    export SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-""}
    
    log_success "环境变量检查完成"
}

# 创建必要的目录
create_directories() {
    log_info "创建监控目录..."
    
    local dirs=(
        "$PROJECT_DIR/logs"
        "$PROJECT_DIR/logs/reports"
        "$MONITORING_DIR/grafana/dashboards/system"
        "$MONITORING_DIR/grafana/dashboards/application"
    )
    
    for dir in "${dirs[@]}"; do
        if [ ! -d "$dir" ]; then
            mkdir -p "$dir"
            log_info "创建目录: $dir"
        fi
    done
    
    log_success "目录创建完成"
}

# 检查配置文件
check_config_files() {
    log_info "检查配置文件..."
    
    local config_files=(
        "$MONITORING_DIR/prometheus.yml"
        "$MONITORING_DIR/alert_rules.yml"
        "$MONITORING_DIR/alertmanager.yml"
        "$MONITORING_DIR/docker-compose.monitoring.yml"
    )
    
    local missing_files=()
    
    for file in "${config_files[@]}"; do
        if [ ! -f "$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -gt 0 ]; then
        log_error "缺少配置文件:"
        for file in "${missing_files[@]}"; do
            echo "  $file"
        done
        exit 1
    fi
    
    log_success "配置文件检查完成"
}

# 启动监控服务
start_monitoring_services() {
    log_info "启动监控服务..."
    
    cd "$MONITORING_DIR"
    
    # 停止现有的监控服务
    log_info "停止现有的监控服务..."
    docker compose -f docker-compose.monitoring.yml down --remove-orphans 2>/dev/null || true
    
    # 启动监控服务
    log_info "启动新的监控服务..."
    docker compose -f docker-compose.monitoring.yml up -d
    
    # 等待服务启动
    log_info "等待服务启动..."
    sleep 10
    
    # 检查服务状态
    local services=("prometheus" "grafana" "node-exporter" "cadvisor" "alertmanager")
    local failed_services=()
    
    for service in "${services[@]}"; do
        if docker compose -f docker-compose.monitoring.yml ps | grep -q "$service.*Up"; then
            log_success "$service 服务启动成功"
        else
            log_error "$service 服务启动失败"
            failed_services+=("$service")
        fi
    done
    
    if [ ${#failed_services[@]} -gt 0 ]; then
        log_error "以下服务启动失败: ${failed_services[*]}"
        log_info "查看服务日志:"
        for service in "${failed_services[@]}"; do
            echo "  docker compose -f docker-compose.monitoring.yml logs $service"
        done
        exit 1
    fi
    
    log_success "所有监控服务启动成功"
}

# 显示访问信息
show_access_info() {
    log_info "监控服务访问信息:"
    echo ""
    echo "  📊 Grafana 仪表板:     http://localhost:3001"
    echo "     用户名: admin"
    echo "     密码: $GRAFANA_PASSWORD"
    echo ""
    echo "  📈 Prometheus:         http://localhost:9090"
    echo "  🚨 AlertManager:       http://localhost:9093"
    echo "  📊 Node Exporter:      http://localhost:9100"
    echo "  🐳 cAdvisor:           http://localhost:8080"
    echo ""
    log_success "监控系统启动完成！"
}

# 显示使用说明
show_usage() {
    cat << EOF
使用说明:
  $0 [选项]

选项:
  start     启动监控服务 (默认)
  stop      停止监控服务
  restart   重启监控服务
  status    查看服务状态
  logs      查看服务日志
  -h, --help 显示此帮助信息

示例:
  $0                # 启动监控服务
  $0 start          # 启动监控服务
  $0 stop           # 停止监控服务
  $0 restart        # 重启监控服务
  $0 status         # 查看服务状态
  $0 logs grafana   # 查看 Grafana 日志

EOF
}

# 停止监控服务
stop_monitoring_services() {
    log_info "停止监控服务..."
    
    cd "$MONITORING_DIR"
    docker compose -f docker-compose.monitoring.yml down --remove-orphans
    
    log_success "监控服务已停止"
}

# 查看服务状态
show_service_status() {
    log_info "监控服务状态:"
    
    cd "$MONITORING_DIR"
    docker compose -f docker-compose.monitoring.yml ps
}

# 查看服务日志
show_service_logs() {
    local service="$1"
    
    cd "$MONITORING_DIR"
    
    if [ -n "$service" ]; then
        docker compose -f docker-compose.monitoring.yml logs -f "$service"
    else
        docker compose -f docker-compose.monitoring.yml logs -f
    fi
}

# 主函数
main() {
    local action="${1:-start}"
    
    case "$action" in
        start)
            check_docker
            check_environment
            create_directories
            check_config_files
            start_monitoring_services
            show_access_info
            ;;
        stop)
            stop_monitoring_services
            ;;
        restart)
            stop_monitoring_services
            sleep 5
            check_docker
            check_environment
            create_directories
            check_config_files
            start_monitoring_services
            show_access_info
            ;;
        status)
            show_service_status
            ;;
        logs)
            show_service_logs "$2"
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        *)
            log_error "未知操作: $action"
            show_usage
            exit 1
            ;;
    esac
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi