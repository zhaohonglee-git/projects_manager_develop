#!/bin/bash

# 项目管理系统自动备份 Cron 设置脚本
# 用途：配置定时备份任务
# 作者：项目管理系统
# 版本：1.0

set -e

# 配置变量
PROJECT_DIR="/opt/projects-manager"
BACKUP_SCRIPT="$PROJECT_DIR/scripts/backup.sh"
LOG_DIR="$PROJECT_DIR/logs"
CRON_LOG="$LOG_DIR/cron.log"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

log_error() {
    echo -e "${RED}[ERROR] $1${NC}"
}

log_success() {
    echo -e "${GREEN}[SUCCESS] $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}[WARNING] $1${NC}"
}

# 检查前置条件
check_prerequisites() {
    log "检查前置条件..."
    
    # 检查是否为 root 用户
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用 root 用户运行此脚本"
        exit 1
    fi
    
    # 检查备份脚本是否存在
    if [ ! -f "$BACKUP_SCRIPT" ]; then
        log_error "备份脚本不存在: $BACKUP_SCRIPT"
        exit 1
    fi
    
    # 检查备份脚本是否可执行
    if [ ! -x "$BACKUP_SCRIPT" ]; then
        log_warning "备份脚本不可执行，正在设置权限..."
        chmod +x "$BACKUP_SCRIPT"
    fi
    
    # 创建日志目录
    mkdir -p "$LOG_DIR"
    
    # 检查 crontab 是否可用
    if ! command -v crontab >/dev/null 2>&1; then
        log_error "crontab 命令不可用，请安装 cron 服务"
        exit 1
    fi
    
    log_success "前置条件检查完成"
}

# 备份当前 crontab
backup_current_cron() {
    log "备份当前 crontab 配置..."
    
    local backup_file="$PROJECT_DIR/backup/crontab_backup_$(date +%Y%m%d_%H%M%S).txt"
    mkdir -p "$(dirname "$backup_file")"
    
    if crontab -l > "$backup_file" 2>/dev/null; then
        log_success "当前 crontab 已备份到: $backup_file"
    else
        log_warning "当前用户没有 crontab 配置"
        touch "$backup_file"
    fi
}

# 移除现有的备份任务
remove_existing_backup_jobs() {
    log "移除现有的备份任务..."
    
    # 获取当前 crontab
    local temp_cron="/tmp/crontab_temp_$$"
    crontab -l > "$temp_cron" 2>/dev/null || touch "$temp_cron"
    
    # 移除包含备份脚本路径的行
    grep -v "$BACKUP_SCRIPT" "$temp_cron" > "${temp_cron}.new" || true
    mv "${temp_cron}.new" "$temp_cron"
    
    # 应用新的 crontab
    crontab "$temp_cron"
    rm -f "$temp_cron"
    
    log_success "现有备份任务已移除"
}

# 添加新的备份任务
add_backup_jobs() {
    log "添加新的备份任务..."
    
    # 获取当前 crontab
    local temp_cron="/tmp/crontab_temp_$$"
    crontab -l > "$temp_cron" 2>/dev/null || touch "$temp_cron"
    
    # 添加备份任务注释
    echo "" >> "$temp_cron"
    echo "# 项目管理系统自动备份任务" >> "$temp_cron"
    echo "# 由 setup-cron.sh 脚本自动生成" >> "$temp_cron"
    
    # 每日备份 (凌晨2点)
    echo "0 2 * * * $BACKUP_SCRIPT >> $CRON_LOG 2>&1" >> "$temp_cron"
    
    # 每周完整备份 (周日凌晨3点)
    echo "0 3 * * 0 $BACKUP_SCRIPT --full >> $CRON_LOG 2>&1" >> "$temp_cron"
    
    # 每月备份清理 (每月1号凌晨4点)
    echo "0 4 1 * * $BACKUP_SCRIPT --cleanup >> $CRON_LOG 2>&1" >> "$temp_cron"
    
    # 每小时备份状态检查
    echo "0 * * * * $PROJECT_DIR/scripts/backup-health-check.sh >> $CRON_LOG 2>&1" >> "$temp_cron"
    
    # 应用新的 crontab
    crontab "$temp_cron"
    rm -f "$temp_cron"
    
    log_success "新的备份任务已添加"
}

# 创建备份健康检查脚本
create_health_check_script() {
    log "创建备份健康检查脚本..."
    
    local health_check_script="$PROJECT_DIR/scripts/backup-health-check.sh"
    
    cat > "$health_check_script" << 'EOF'
#!/bin/bash

# 备份健康检查脚本

PROJECT_DIR="/opt/projects-manager"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_FILE="$PROJECT_DIR/logs/backup-health.log"
MAX_BACKUP_AGE=26  # 小时

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

# 检查最新备份时间
check_latest_backup() {
    local latest_backup=$(find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -type f -printf '%T@ %p\n' | sort -n | tail -1 | cut -d' ' -f2-)
    
    if [ -z "$latest_backup" ]; then
        log "WARNING: 没有找到数据库备份文件"
        return 1
    fi
    
    local backup_time=$(stat -c %Y "$latest_backup")
    local current_time=$(date +%s)
    local age_hours=$(( (current_time - backup_time) / 3600 ))
    
    if [ "$age_hours" -gt "$MAX_BACKUP_AGE" ]; then
        log "WARNING: 最新备份过期，年龄: ${age_hours}小时"
        return 1
    else
        log "INFO: 最新备份正常，年龄: ${age_hours}小时"
        return 0
    fi
}

# 检查磁盘空间
check_disk_space() {
    local available_gb=$(df "$BACKUP_DIR" | awk 'NR==2 {print int($4/1024/1024)}')
    
    if [ "$available_gb" -lt 5 ]; then
        log "WARNING: 备份目录磁盘空间不足: ${available_gb}GB"
        return 1
    else
        log "INFO: 备份目录磁盘空间充足: ${available_gb}GB"
        return 0
    fi
}

# 主检查函数
main() {
    mkdir -p "$(dirname "$LOG_FILE")"
    
    local status=0
    
    if ! check_latest_backup; then
        status=1
    fi
    
    if ! check_disk_space; then
        status=1
    fi
    
    if [ "$status" -eq 0 ]; then
        log "INFO: 备份健康检查通过"
    else
        log "ERROR: 备份健康检查失败"
    fi
    
    return $status
}

main "$@"
EOF

    chmod +x "$health_check_script"
    log_success "备份健康检查脚本已创建: $health_check_script"
}

# 显示当前 crontab
show_current_cron() {
    log "当前 crontab 配置:"
    echo "----------------------------------------"
    crontab -l 2>/dev/null || echo "(无 crontab 配置)"
    echo "----------------------------------------"
}

# 测试备份脚本
test_backup_script() {
    log "测试备份脚本..."
    
    if "$BACKUP_SCRIPT" --test; then
        log_success "备份脚本测试通过"
    else
        log_error "备份脚本测试失败"
        return 1
    fi
}

# 显示使用说明
show_usage() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  --install    安装备份 cron 任务"
    echo "  --remove     移除备份 cron 任务"
    echo "  --status     显示当前状态"
    echo "  --test       测试备份脚本"
    echo "  --help       显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 --install   # 安装自动备份任务"
    echo "  $0 --remove    # 移除自动备份任务"
    echo "  $0 --status    # 查看当前配置"
}

# 主函数
main() {
    case "${1:-}" in
        --install)
            log "开始安装备份 cron 任务..."
            check_prerequisites
            backup_current_cron
            remove_existing_backup_jobs
            add_backup_jobs
            create_health_check_script
            show_current_cron
            log_success "备份 cron 任务安装完成"
            ;;
        --remove)
            log "开始移除备份 cron 任务..."
            backup_current_cron
            remove_existing_backup_jobs
            show_current_cron
            log_success "备份 cron 任务移除完成"
            ;;
        --status)
            show_current_cron
            ;;
        --test)
            check_prerequisites
            test_backup_script
            ;;
        --help)
            show_usage
            ;;
        "")
            log_error "请指定操作选项"
            show_usage
            exit 1
            ;;
        *)
            log_error "未知选项: $1"
            show_usage
            exit 1
            ;;
    esac
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi