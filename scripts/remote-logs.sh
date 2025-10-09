#!/bin/bash

# 远程日志查看脚本
# 用于查看远程服务器上的应用日志

set -e

# 配置变量
REMOTE_HOST="172.16.161.250"
REMOTE_USER="root"
REMOTE_PATH="/home/projects_manager"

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

# 显示帮助信息
show_help() {
    echo "远程日志查看脚本"
    echo
    echo "用法: $0 [选项] [服务名]"
    echo
    echo "选项:"
    echo "  -f, --follow     实时跟踪日志"
    echo "  -t, --tail N     显示最后 N 行日志 (默认: 100)"
    echo "  -s, --since TIME 显示指定时间之后的日志 (如: 1h, 30m, 2023-01-01)"
    echo "  -h, --help       显示此帮助信息"
    echo
    echo "服务名 (可选):"
    echo "  app              应用服务日志"
    echo "  postgres         数据库日志"
    echo "  redis            Redis 日志"
    echo "  nginx            Nginx 日志"
    echo "  all              所有服务日志 (默认)"
    echo
    echo "示例:"
    echo "  $0                    # 查看所有服务的最后100行日志"
    echo "  $0 -f app            # 实时跟踪应用日志"
    echo "  $0 -t 50 postgres    # 查看数据库最后50行日志"
    echo "  $0 -s 1h             # 查看最近1小时的所有日志"
}

# 检查 SSH 连接
check_connection() {
    if ! ssh -o ConnectTimeout=5 -o BatchMode=yes "$REMOTE_USER@$REMOTE_HOST" "echo 'connected'" &> /dev/null; then
        log_error "无法连接到远程服务器 $REMOTE_USER@$REMOTE_HOST"
        exit 1
    fi
}

# 查看服务状态
show_status() {
    log_info "查看远程服务状态..."
    ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml ps"
}

# 查看日志
view_logs() {
    local service="$1"
    local follow="$2"
    local tail="$3"
    local since="$4"
    
    local cmd="cd $REMOTE_PATH && docker compose -f docker-compose.prod.yml logs"
    
    # 添加参数
    if [[ "$follow" == "true" ]]; then
        cmd="$cmd -f"
    fi
    
    if [[ -n "$tail" ]]; then
        cmd="$cmd --tail=$tail"
    fi
    
    if [[ -n "$since" ]]; then
        cmd="$cmd --since=$since"
    fi
    
    # 添加服务名
    if [[ "$service" != "all" ]]; then
        cmd="$cmd $service"
    fi
    
    log_info "执行命令: $cmd"
    ssh "$REMOTE_USER@$REMOTE_HOST" "$cmd"
}

# 主函数
main() {
    local follow="false"
    local tail="100"
    local since=""
    local service="all"
    
    # 解析参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            -f|--follow)
                follow="true"
                shift
                ;;
            -t|--tail)
                tail="$2"
                shift 2
                ;;
            -s|--since)
                since="$2"
                shift 2
                ;;
            -h|--help)
                show_help
                exit 0
                ;;
            app|postgres|redis|nginx|all)
                service="$1"
                shift
                ;;
            *)
                log_error "未知参数: $1"
                show_help
                exit 1
                ;;
        esac
    done
    
    log_info "连接到远程服务器 $REMOTE_USER@$REMOTE_HOST..."
    check_connection
    
    # 显示服务状态
    show_status
    echo
    
    # 查看日志
    log_info "查看 $service 服务日志..."
    view_logs "$service" "$follow" "$tail" "$since"
}

# 执行主函数
main "$@"