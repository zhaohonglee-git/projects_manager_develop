#!/bin/bash

# 项目管理系统数据恢复脚本
# 用途：从备份文件恢复数据库和文件
# 作者：项目管理系统
# 版本：1.0

set -e

# 配置变量
PROJECT_DIR="/opt/projects-manager"
BACKUP_DIR="$PROJECT_DIR/backups"
LOG_FILE="$PROJECT_DIR/logs/restore.log"
RESTORE_TEMP_DIR="/tmp/restore_$$"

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

# 清理函数
cleanup() {
    log "清理临时文件..."
    rm -rf "$RESTORE_TEMP_DIR"
}

# 设置清理陷阱
trap cleanup EXIT

# 检查前置条件
check_prerequisites() {
    log "检查恢复前置条件..."
    
    # 检查是否为 root 用户
    if [ "$EUID" -ne 0 ]; then
        log_error "请使用 root 用户运行此脚本"
        exit 1
    fi
    
    # 检查备份目录
    if [ ! -d "$BACKUP_DIR" ]; then
        log_error "备份目录不存在: $BACKUP_DIR"
        exit 1
    fi
    
    # 创建日志目录和临时目录
    mkdir -p "$(dirname "$LOG_FILE")"
    mkdir -p "$RESTORE_TEMP_DIR"
    
    # 检查 Docker 是否运行
    if ! docker ps > /dev/null 2>&1; then
        log_error "Docker 未运行或无权限访问"
        exit 1
    fi
    
    log_success "前置条件检查完成"
}

# 列出可用的备份文件
list_backups() {
    local backup_type="$1"
    
    log_info "可用的 $backup_type 备份文件:"
    echo "----------------------------------------"
    
    case "$backup_type" in
        "database")
            find "$BACKUP_DIR" -name "db_backup_*.sql.gz" -type f -printf '%TY-%Tm-%Td %TH:%TM  %f\n' | sort -r
            ;;
        "uploads")
            find "$BACKUP_DIR" -name "uploads_backup_*.tar.gz" -type f -printf '%TY-%Tm-%Td %TH:%TM  %f\n' | sort -r
            ;;
        "config")
            find "$BACKUP_DIR" -name "config_backup_*.tar.gz" -type f -printf '%TY-%Tm-%Td %TH:%TM  %f\n' | sort -r
            ;;
        "all")
            find "$BACKUP_DIR" -name "*backup_*.gz" -type f -printf '%TY-%Tm-%Td %TH:%TM  %f\n' | sort -r
            ;;
    esac
    
    echo "----------------------------------------"
}

# 验证备份文件
validate_backup_file() {
    local backup_file="$1"
    
    if [ ! -f "$backup_file" ]; then
        log_error "备份文件不存在: $backup_file"
        return 1
    fi
    
    # 检查文件大小
    local file_size=$(stat -c%s "$backup_file")
    if [ "$file_size" -eq 0 ]; then
        log_error "备份文件为空: $backup_file"
        return 1
    fi
    
    # 检查文件完整性
    if [[ "$backup_file" == *.gz ]]; then
        if ! gzip -t "$backup_file" 2>/dev/null; then
            log_error "备份文件损坏: $backup_file"
            return 1
        fi
    fi
    
    log_success "备份文件验证通过: $backup_file"
    return 0
}

# 停止应用服务
stop_application() {
    log "停止应用服务..."
    
    # 停止应用容器
    local app_containers=$(docker ps --format "table {{.Names}}" | grep -E "(projects-manager|app)" || true)
    
    if [ -n "$app_containers" ]; then
        echo "$app_containers" | while read -r container; do
            if [ -n "$container" ] && [ "$container" != "NAMES" ]; then
                log_info "停止容器: $container"
                docker stop "$container" || log_warning "无法停止容器: $container"
            fi
        done
    else
        log_info "没有找到运行中的应用容器"
    fi
    
    # 等待容器完全停止
    sleep 5
    
    log_success "应用服务已停止"
}

# 启动应用服务
start_application() {
    log "启动应用服务..."
    
    # 使用 docker compose 启动服务
    if [ -f "$PROJECT_DIR/docker-compose.prod.yml" ]; then
        cd "$PROJECT_DIR"
        docker compose -f docker-compose.prod.yml up -d
        log_success "应用服务已启动"
    else
        log_warning "未找到 docker-compose.prod.yml，请手动启动应用"
    fi
}

# 备份当前数据
backup_current_data() {
    log "备份当前数据..."
    
    local current_backup_dir="$BACKUP_DIR/restore_backup_$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$current_backup_dir"
    
    # 备份当前数据库
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -n "$db_container" ]; then
        local current_db_backup="$current_backup_dir/current_db_backup.sql"
        if docker exec "$db_container" pg_dump -U postgres projects_manager > "$current_db_backup"; then
            gzip "$current_db_backup"
            log_success "当前数据库已备份到: $current_db_backup.gz"
        else
            log_warning "当前数据库备份失败"
        fi
    fi
    
    # 备份当前上传文件
    if [ -d "$PROJECT_DIR/uploads" ]; then
        local current_uploads_backup="$current_backup_dir/current_uploads_backup.tar.gz"
        if tar -czf "$current_uploads_backup" -C "$PROJECT_DIR" uploads/; then
            log_success "当前上传文件已备份到: $current_uploads_backup"
        else
            log_warning "当前上传文件备份失败"
        fi
    fi
    
    echo "$current_backup_dir" > "$RESTORE_TEMP_DIR/current_backup_path"
}

# 恢复数据库
restore_database() {
    local backup_file="$1"
    
    log "开始恢复数据库: $backup_file"
    
    # 验证备份文件
    if ! validate_backup_file "$backup_file"; then
        return 1
    fi
    
    # 解压备份文件
    local sql_file="$RESTORE_TEMP_DIR/restore_db.sql"
    if [[ "$backup_file" == *.gz ]]; then
        gunzip -c "$backup_file" > "$sql_file"
    else
        cp "$backup_file" "$sql_file"
    fi
    
    # 获取数据库容器
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -z "$db_container" ]; then
        log_error "找不到 PostgreSQL 容器"
        return 1
    fi
    
    # 删除现有数据库并重新创建
    log_info "重新创建数据库..."
    docker exec "$db_container" psql -U postgres -c "DROP DATABASE IF EXISTS projects_manager;"
    docker exec "$db_container" psql -U postgres -c "CREATE DATABASE projects_manager;"
    
    # 恢复数据库
    if docker exec -i "$db_container" psql -U postgres projects_manager < "$sql_file"; then
        log_success "数据库恢复完成"
        return 0
    else
        log_error "数据库恢复失败"
        return 1
    fi
}

# 恢复上传文件
restore_uploads() {
    local backup_file="$1"
    
    log "开始恢复上传文件: $backup_file"
    
    # 验证备份文件
    if ! validate_backup_file "$backup_file"; then
        return 1
    fi
    
    # 备份当前上传目录
    if [ -d "$PROJECT_DIR/uploads" ]; then
        local backup_current="$PROJECT_DIR/uploads_backup_$(date +%Y%m%d_%H%M%S)"
        mv "$PROJECT_DIR/uploads" "$backup_current"
        log_info "当前上传目录已备份到: $backup_current"
    fi
    
    # 解压恢复文件
    if tar -xzf "$backup_file" -C "$PROJECT_DIR"; then
        # 设置正确的权限
        chown -R 1000:1000 "$PROJECT_DIR/uploads" 2>/dev/null || true
        chmod -R 755 "$PROJECT_DIR/uploads"
        
        log_success "上传文件恢复完成"
        return 0
    else
        log_error "上传文件恢复失败"
        return 1
    fi
}

# 恢复配置文件
restore_config() {
    local backup_file="$1"
    
    log "开始恢复配置文件: $backup_file"
    
    # 验证备份文件
    if ! validate_backup_file "$backup_file"; then
        return 1
    fi
    
    # 解压到临时目录查看内容
    local temp_extract="$RESTORE_TEMP_DIR/config_extract"
    mkdir -p "$temp_extract"
    
    if tar -xzf "$backup_file" -C "$temp_extract"; then
        log_info "配置文件内容:"
        find "$temp_extract" -type f | while read -r file; do
            echo "  $(basename "$file")"
        done
        
        # 询问是否继续
        echo -n "是否继续恢复配置文件? [y/N]: "
        read -r confirm
        if [[ "$confirm" =~ ^[Yy]$ ]]; then
            # 备份当前配置
            local config_backup_dir="$PROJECT_DIR/config_backup_$(date +%Y%m%d_%H%M%S)"
            mkdir -p "$config_backup_dir"
            
            find "$temp_extract" -type f | while read -r file; do
                local relative_path="${file#$temp_extract/}"
                local target_file="$PROJECT_DIR/$relative_path"
                
                if [ -f "$target_file" ]; then
                    cp "$target_file" "$config_backup_dir/$(basename "$target_file")"
                fi
            done
            
            # 恢复配置文件
            cp -r "$temp_extract"/* "$PROJECT_DIR/"
            
            log_success "配置文件恢复完成"
            return 0
        else
            log_info "配置文件恢复已取消"
            return 0
        fi
    else
        log_error "配置文件恢复失败"
        return 1
    fi
}

# 交互式恢复
interactive_restore() {
    echo "======================================"
    echo "项目管理系统数据恢复向导"
    echo "======================================"
    
    # 选择恢复类型
    echo ""
    echo "请选择恢复类型:"
    echo "1) 数据库恢复"
    echo "2) 上传文件恢复"
    echo "3) 配置文件恢复"
    echo "4) 完整恢复 (数据库 + 上传文件)"
    echo "5) 退出"
    echo -n "请输入选择 [1-5]: "
    read -r choice
    
    case "$choice" in
        1)
            list_backups "database"
            echo -n "请输入数据库备份文件名: "
            read -r db_file
            if [ -n "$db_file" ]; then
                backup_current_data
                stop_application
                restore_database "$BACKUP_DIR/$db_file"
                start_application
            fi
            ;;
        2)
            list_backups "uploads"
            echo -n "请输入上传文件备份文件名: "
            read -r uploads_file
            if [ -n "$uploads_file" ]; then
                restore_uploads "$BACKUP_DIR/$uploads_file"
            fi
            ;;
        3)
            list_backups "config"
            echo -n "请输入配置文件备份文件名: "
            read -r config_file
            if [ -n "$config_file" ]; then
                restore_config "$BACKUP_DIR/$config_file"
            fi
            ;;
        4)
            list_backups "all"
            echo -n "请输入数据库备份文件名: "
            read -r db_file
            echo -n "请输入上传文件备份文件名: "
            read -r uploads_file
            
            if [ -n "$db_file" ] && [ -n "$uploads_file" ]; then
                backup_current_data
                stop_application
                restore_database "$BACKUP_DIR/$db_file"
                restore_uploads "$BACKUP_DIR/$uploads_file"
                start_application
            fi
            ;;
        5)
            log_info "退出恢复向导"
            exit 0
            ;;
        *)
            log_error "无效选择"
            exit 1
            ;;
    esac
}

# 显示使用说明
show_usage() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  --interactive              交互式恢复向导"
    echo "  --database <backup_file>   恢复数据库"
    echo "  --uploads <backup_file>    恢复上传文件"
    echo "  --config <backup_file>     恢复配置文件"
    echo "  --list [type]              列出备份文件 (database|uploads|config|all)"
    echo "  --help                     显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 --interactive"
    echo "  $0 --database db_backup_20240101_120000.sql.gz"
    echo "  $0 --uploads uploads_backup_20240101_120000.tar.gz"
    echo "  $0 --list database"
}

# 主函数
main() {
    case "${1:-}" in
        --interactive)
            check_prerequisites
            interactive_restore
            ;;
        --database)
            if [ -z "$2" ]; then
                log_error "请指定数据库备份文件"
                exit 1
            fi
            check_prerequisites
            backup_current_data
            stop_application
            restore_database "$BACKUP_DIR/$2"
            start_application
            ;;
        --uploads)
            if [ -z "$2" ]; then
                log_error "请指定上传文件备份文件"
                exit 1
            fi
            check_prerequisites
            restore_uploads "$BACKUP_DIR/$2"
            ;;
        --config)
            if [ -z "$2" ]; then
                log_error "请指定配置文件备份文件"
                exit 1
            fi
            check_prerequisites
            restore_config "$BACKUP_DIR/$2"
            ;;
        --list)
            list_backups "${2:-all}"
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