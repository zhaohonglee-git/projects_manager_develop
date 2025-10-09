#!/bin/bash

# 项目管理系统数据恢复脚本
# 用途：从备份文件恢复数据库和上传文件
# 作者：项目管理系统
# 版本：1.0

set -e  # 遇到错误立即退出

# 配置变量
PROJECT_DIR="/opt/projects-manager"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_FILE="$PROJECT_DIR/logs/restore.log"
DATE=$(date +%Y%m%d_%H%M%S)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

log_error() {
    echo -e "${RED}[ERROR] $1${NC}" | tee -a "$LOG_FILE"
}

log_success() {
    echo -e "${GREEN}[SUCCESS] $1${NC}" | tee -a "$LOG_FILE"
}

log_warning() {
    echo -e "${YELLOW}[WARNING] $1${NC}" | tee -a "$LOG_FILE"
}

log_info() {
    echo -e "${BLUE}[INFO] $1${NC}" | tee -a "$LOG_FILE"
}

# 显示使用说明
show_usage() {
    cat << EOF
使用说明:
  $0 [选项]

选项:
  -d, --database FILE     恢复指定的数据库备份文件
  -u, --uploads FILE      恢复指定的上传文件备份
  -c, --config FILE       恢复指定的配置文件备份
  -a, --auto [DATE]       自动恢复指定日期的所有备份 (格式: YYYYMMDD_HHMMSS)
  -l, --list              列出所有可用的备份文件
  -f, --force             强制恢复，不进行确认
  -h, --help              显示此帮助信息

示例:
  $0 --list                                    # 列出所有备份
  $0 --auto 20240115_020000                    # 恢复指定时间的所有备份
  $0 --database db_backup_20240115_020000.sql.gz  # 仅恢复数据库
  $0 --uploads uploads_backup_20240115_020000.tar.gz  # 仅恢复上传文件

EOF
}

# 检查必要条件
check_prerequisites() {
    log "检查恢复前置条件..."
    
    # 检查项目目录
    if [ ! -d "$PROJECT_DIR" ]; then
        log_error "项目目录不存在: $PROJECT_DIR"
        exit 1
    fi
    
    # 检查备份目录
    if [ ! -d "$BACKUP_DIR" ]; then
        log_error "备份目录不存在: $BACKUP_DIR"
        exit 1
    fi
    
    # 创建日志目录
    mkdir -p "$(dirname "$LOG_FILE")"
    
    # 检查 Docker 是否运行
    if ! docker ps > /dev/null 2>&1; then
        log_error "Docker 未运行或无权限访问"
        exit 1
    fi
    
    log_success "前置条件检查完成"
}

# 列出可用备份
list_backups() {
    log_info "可用的备份文件:"
    echo ""
    
    echo "数据库备份:"
    find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -type f -exec ls -lh {} \; | sort -k9
    echo ""
    
    echo "上传文件备份:"
    find "$BACKUP_DIR" -name "uploads_backup_*.tar.gz" -type f -exec ls -lh {} \; | sort -k9
    echo ""
    
    echo "配置文件备份:"
    find "$BACKUP_DIR" -name "config_backup_*.tar.gz" -type f -exec ls -lh {} \; | sort -k9
    echo ""
}

# 确认操作
confirm_action() {
    local message="$1"
    
    if [ "$FORCE_MODE" = "true" ]; then
        return 0
    fi
    
    echo -e "${YELLOW}$message${NC}"
    read -p "是否继续? (y/N): " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log "操作已取消"
        exit 0
    fi
}

# 创建当前数据备份
create_current_backup() {
    log "创建当前数据的安全备份..."
    
    local safety_backup_dir="$BACKUP_DIR/safety_backup_$DATE"
    mkdir -p "$safety_backup_dir"
    
    # 备份当前数据库
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -n "$db_container" ]; then
        if docker exec "$db_container" pg_dump -U postgres projects_manager | gzip > "$safety_backup_dir/current_db.sql.gz"; then
            log_success "当前数据库已备份到: $safety_backup_dir/current_db.sql.gz"
        else
            log_warning "当前数据库备份失败"
        fi
    fi
    
    # 备份当前上传文件
    if [ -d "$PROJECT_DIR/uploads" ] && [ "$(ls -A "$PROJECT_DIR/uploads")" ]; then
        if tar -czf "$safety_backup_dir/current_uploads.tar.gz" -C "$PROJECT_DIR" uploads/; then
            log_success "当前上传文件已备份到: $safety_backup_dir/current_uploads.tar.gz"
        else
            log_warning "当前上传文件备份失败"
        fi
    fi
    
    log_info "安全备份已创建在: $safety_backup_dir"
}

# 恢复数据库
restore_database() {
    local backup_file="$1"
    
    if [ ! -f "$backup_file" ]; then
        log_error "数据库备份文件不存在: $backup_file"
        return 1
    fi
    
    log "开始恢复数据库: $backup_file"
    
    # 获取数据库容器
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -z "$db_container" ]; then
        log_error "找不到 PostgreSQL 容器"
        return 1
    fi
    
    # 停止应用服务
    log "停止应用服务..."
    cd "$PROJECT_DIR"
    docker compose -f docker-compose.prod.yml stop app || true
    
    # 等待连接关闭
    sleep 5
    
    # 删除现有数据库并重新创建
    log "重新创建数据库..."
    docker exec "$db_container" psql -U postgres -c "DROP DATABASE IF EXISTS projects_manager;"
    docker exec "$db_container" psql -U postgres -c "CREATE DATABASE projects_manager;"
    
    # 恢复数据库
    if [[ "$backup_file" == *.gz ]]; then
        # 压缩文件
        if gunzip -c "$backup_file" | docker exec -i "$db_container" psql -U postgres projects_manager; then
            log_success "数据库恢复完成"
        else
            log_error "数据库恢复失败"
            return 1
        fi
    else
        # 未压缩文件
        if docker exec -i "$db_container" psql -U postgres projects_manager < "$backup_file"; then
            log_success "数据库恢复完成"
        else
            log_error "数据库恢复失败"
            return 1
        fi
    fi
    
    # 重启应用服务
    log "重启应用服务..."
    docker compose -f docker-compose.prod.yml start app
    
    return 0
}

# 恢复上传文件
restore_uploads() {
    local backup_file="$1"
    
    if [ ! -f "$backup_file" ]; then
        log_error "上传文件备份不存在: $backup_file"
        return 1
    fi
    
    log "开始恢复上传文件: $backup_file"
    
    # 备份现有上传文件
    if [ -d "$PROJECT_DIR/uploads" ] && [ "$(ls -A "$PROJECT_DIR/uploads")" ]; then
        local old_uploads_backup="$PROJECT_DIR/uploads_old_$DATE"
        mv "$PROJECT_DIR/uploads" "$old_uploads_backup"
        log_info "现有上传文件已移动到: $old_uploads_backup"
    fi
    
    # 恢复上传文件
    if tar -xzf "$backup_file" -C "$PROJECT_DIR"; then
        log_success "上传文件恢复完成"
        
        # 设置正确的权限
        chown -R 1000:1000 "$PROJECT_DIR/uploads" 2>/dev/null || true
        chmod -R 755 "$PROJECT_DIR/uploads"
        
        return 0
    else
        log_error "上传文件恢复失败"
        
        # 恢复原有文件
        if [ -d "$old_uploads_backup" ]; then
            mv "$old_uploads_backup" "$PROJECT_DIR/uploads"
            log_info "已恢复原有上传文件"
        fi
        
        return 1
    fi
}

# 恢复配置文件
restore_config() {
    local backup_file="$1"
    
    if [ ! -f "$backup_file" ]; then
        log_error "配置文件备份不存在: $backup_file"
        return 1
    fi
    
    log "开始恢复配置文件: $backup_file"
    
    # 创建配置文件备份
    local config_backup_dir="$PROJECT_DIR/config_old_$DATE"
    mkdir -p "$config_backup_dir"
    
    # 备份现有配置文件
    [ -f "$PROJECT_DIR/.env.production" ] && cp "$PROJECT_DIR/.env.production" "$config_backup_dir/"
    [ -f "$PROJECT_DIR/docker-compose.prod.yml" ] && cp "$PROJECT_DIR/docker-compose.prod.yml" "$config_backup_dir/"
    [ -d "$PROJECT_DIR/nginx" ] && cp -r "$PROJECT_DIR/nginx" "$config_backup_dir/"
    [ -d "$PROJECT_DIR/ssl" ] && cp -r "$PROJECT_DIR/ssl" "$config_backup_dir/"
    
    log_info "现有配置文件已备份到: $config_backup_dir"
    
    # 恢复配置文件
    if tar -xzf "$backup_file" -C "/"; then
        log_success "配置文件恢复完成"
        log_warning "请检查配置文件并根据需要重启服务"
        return 0
    else
        log_error "配置文件恢复失败"
        return 1
    fi
}

# 自动恢复指定日期的备份
auto_restore() {
    local backup_date="$1"
    
    if [ -z "$backup_date" ]; then
        log_error "请指定备份日期 (格式: YYYYMMDD_HHMMSS)"
        return 1
    fi
    
    log "开始自动恢复 $backup_date 的备份..."
    
    # 查找对应日期的备份文件
    local db_backup=$(find "$BACKUP_DIR" -name "db_backup_${backup_date}.sql.gz" -type f | head -1)
    local uploads_backup=$(find "$BACKUP_DIR" -name "uploads_backup_${backup_date}.tar.gz" -type f | head -1)
    local config_backup=$(find "$BACKUP_DIR" -name "config_backup_${backup_date}.tar.gz" -type f | head -1)
    
    if [ -z "$db_backup" ] && [ -z "$uploads_backup" ] && [ -z "$config_backup" ]; then
        log_error "找不到日期 $backup_date 的任何备份文件"
        return 1
    fi
    
    # 显示找到的备份文件
    log_info "找到以下备份文件:"
    [ -n "$db_backup" ] && log_info "  数据库: $db_backup"
    [ -n "$uploads_backup" ] && log_info "  上传文件: $uploads_backup"
    [ -n "$config_backup" ] && log_info "  配置文件: $config_backup"
    
    confirm_action "这将恢复上述备份文件，当前数据将被覆盖！"
    
    # 创建安全备份
    create_current_backup
    
    local restore_success=true
    
    # 恢复数据库
    if [ -n "$db_backup" ]; then
        if ! restore_database "$db_backup"; then
            restore_success=false
        fi
    fi
    
    # 恢复上传文件
    if [ -n "$uploads_backup" ]; then
        if ! restore_uploads "$uploads_backup"; then
            restore_success=false
        fi
    fi
    
    # 恢复配置文件
    if [ -n "$config_backup" ]; then
        if ! restore_config "$config_backup"; then
            restore_success=false
        fi
    fi
    
    if [ "$restore_success" = true ]; then
        log_success "自动恢复完成"
    else
        log_error "部分恢复失败，请检查日志"
    fi
    
    return 0
}

# 主函数
main() {
    local database_file=""
    local uploads_file=""
    local config_file=""
    local auto_date=""
    local list_mode=false
    FORCE_MODE=false
    
    # 解析命令行参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            -d|--database)
                database_file="$2"
                shift 2
                ;;
            -u|--uploads)
                uploads_file="$2"
                shift 2
                ;;
            -c|--config)
                config_file="$2"
                shift 2
                ;;
            -a|--auto)
                auto_date="$2"
                shift 2
                ;;
            -l|--list)
                list_mode=true
                shift
                ;;
            -f|--force)
                FORCE_MODE=true
                shift
                ;;
            -h|--help)
                show_usage
                exit 0
                ;;
            *)
                log_error "未知选项: $1"
                show_usage
                exit 1
                ;;
        esac
    done
    
    log "========================================"
    log "开始执行恢复任务"
    log "========================================"
    
    # 检查前置条件
    check_prerequisites
    
    # 列出备份模式
    if [ "$list_mode" = true ]; then
        list_backups
        exit 0
    fi
    
    # 自动恢复模式
    if [ -n "$auto_date" ]; then
        auto_restore "$auto_date"
        exit $?
    fi
    
    # 手动恢复模式
    local restore_success=true
    
    if [ -n "$database_file" ] || [ -n "$uploads_file" ] || [ -n "$config_file" ]; then
        # 创建安全备份
        create_current_backup
        
        # 恢复数据库
        if [ -n "$database_file" ]; then
            # 处理相对路径
            if [[ "$database_file" != /* ]]; then
                database_file="$BACKUP_DIR/$database_file"
            fi
            
            confirm_action "这将恢复数据库备份: $database_file"
            
            if ! restore_database "$database_file"; then
                restore_success=false
            fi
        fi
        
        # 恢复上传文件
        if [ -n "$uploads_file" ]; then
            # 处理相对路径
            if [[ "$uploads_file" != /* ]]; then
                uploads_file="$BACKUP_DIR/$uploads_file"
            fi
            
            confirm_action "这将恢复上传文件备份: $uploads_file"
            
            if ! restore_uploads "$uploads_file"; then
                restore_success=false
            fi
        fi
        
        # 恢复配置文件
        if [ -n "$config_file" ]; then
            # 处理相对路径
            if [[ "$config_file" != /* ]]; then
                config_file="$BACKUP_DIR/$config_file"
            fi
            
            confirm_action "这将恢复配置文件备份: $config_file"
            
            if ! restore_config "$config_file"; then
                restore_success=false
            fi
        fi
        
        if [ "$restore_success" = true ]; then
            log_success "所有恢复任务完成"
        else
            log_error "部分恢复任务失败"
        fi
    else
        log_error "请指定要恢复的备份文件或使用 --auto 选项"
        show_usage
        exit 1
    fi
    
    log "========================================"
    log "恢复任务结束"
    log "========================================"
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi