#!/bin/bash

# 项目管理系统数据备份脚本
# 用途：自动备份数据库和上传文件
# 作者：项目管理系统
# 版本：1.0

set -e  # 遇到错误立即退出

# 配置变量
PROJECT_DIR="/opt/projects-manager"
BACKUP_DIR="$PROJECT_DIR/backups"
DATE=$(date +%Y%m%d_%H%M%S)
LOG_FILE="$PROJECT_DIR/logs/backup.log"
RETENTION_DAYS=30
MAX_BACKUPS=50

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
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

# 检查必要条件
check_prerequisites() {
    log "检查备份前置条件..."
    
    # 检查项目目录
    if [ ! -d "$PROJECT_DIR" ]; then
        log_error "项目目录不存在: $PROJECT_DIR"
        exit 1
    fi
    
    # 创建备份目录
    mkdir -p "$BACKUP_DIR"
    mkdir -p "$(dirname "$LOG_FILE")"
    
    # 检查 Docker 是否运行
    if ! docker ps > /dev/null 2>&1; then
        log_error "Docker 未运行或无权限访问"
        exit 1
    fi
    
    # 检查数据库容器是否运行
    if ! docker ps --format "table {{.Names}}" | grep -q "projects_manager_db"; then
        log_error "PostgreSQL 容器未运行"
        exit 1
    fi
    
    # 检查磁盘空间 (至少需要 1GB)
    available_space=$(df "$BACKUP_DIR" | awk 'NR==2 {print $4}')
    if [ "$available_space" -lt 1048576 ]; then  # 1GB in KB
        log_warning "磁盘空间不足，可用空间: $(($available_space / 1024))MB"
    fi
    
    log_success "前置条件检查完成"
}

# 备份数据库
backup_database() {
    log "开始备份数据库..."
    
    local db_backup_file="$BACKUP_DIR/db_backup_$DATE.sql"
    local db_backup_compressed="$BACKUP_DIR/db_backup_$DATE.sql.gz"
    
    # 获取数据库连接信息
    local db_container="projects_manager_db"
    
    if [ -z "$db_container" ]; then
        log_error "找不到 PostgreSQL 容器"
        return 1
    fi
    
    # 执行数据库备份
    if docker exec "$db_container" pg_dump -U username projects_manager > "$db_backup_file"; then
        # 压缩备份文件
        gzip "$db_backup_file"
        
        # 检查备份文件大小
        local backup_size=$(stat -f%z "$db_backup_compressed" 2>/dev/null || stat -c%s "$db_backup_compressed")
        if [ "$backup_size" -gt 0 ]; then
            log_success "数据库备份完成: $db_backup_compressed ($(($backup_size / 1024))KB)"
            return 0
        else
            log_error "数据库备份文件为空"
            rm -f "$db_backup_compressed"
            return 1
        fi
    else
        log_error "数据库备份失败"
        rm -f "$db_backup_file"
        return 1
    fi
}

# 备份上传文件
backup_uploads() {
    log "开始备份上传文件..."
    
    local uploads_dir="$PROJECT_DIR/uploads"
    local uploads_backup="$BACKUP_DIR/uploads_backup_$DATE.tar.gz"
    
    if [ ! -d "$uploads_dir" ]; then
        log_warning "上传目录不存在: $uploads_dir"
        return 0
    fi
    
    # 检查上传目录是否为空
    if [ -z "$(ls -A "$uploads_dir")" ]; then
        log_warning "上传目录为空，跳过备份"
        return 0
    fi
    
    # 创建上传文件备份
    if tar -czf "$uploads_backup" -C "$PROJECT_DIR" uploads/; then
        local backup_size=$(stat -f%z "$uploads_backup" 2>/dev/null || stat -c%s "$uploads_backup")
        log_success "上传文件备份完成: $uploads_backup ($(($backup_size / 1024))KB)"
        return 0
    else
        log_error "上传文件备份失败"
        rm -f "$uploads_backup"
        return 1
    fi
}

# 备份配置文件
backup_config() {
    log "开始备份配置文件..."
    
    local config_backup="$BACKUP_DIR/config_backup_$DATE.tar.gz"
    local config_files=()
    
    # 收集配置文件
    [ -f "$PROJECT_DIR/.env.production" ] && config_files+=("$PROJECT_DIR/.env.production")
    [ -f "$PROJECT_DIR/docker-compose.prod.yml" ] && config_files+=("$PROJECT_DIR/docker-compose.prod.yml")
    [ -d "$PROJECT_DIR/nginx" ] && config_files+=("$PROJECT_DIR/nginx")
    [ -d "$PROJECT_DIR/ssl" ] && config_files+=("$PROJECT_DIR/ssl")
    
    if [ ${#config_files[@]} -eq 0 ]; then
        log_warning "没有找到配置文件，跳过备份"
        return 0
    fi
    
    # 创建配置文件备份
    if tar -czf "$config_backup" "${config_files[@]}"; then
        local backup_size=$(stat -f%z "$config_backup" 2>/dev/null || stat -c%s "$config_backup")
        log_success "配置文件备份完成: $config_backup ($(($backup_size / 1024))KB)"
        return 0
    else
        log_error "配置文件备份失败"
        rm -f "$config_backup"
        return 1
    fi
}

# 清理旧备份
cleanup_old_backups() {
    log "开始清理旧备份文件..."
    
    # 按时间清理 (保留指定天数)
    local deleted_count=0
    while IFS= read -r -d '' file; do
        rm -f "$file"
        ((deleted_count++))
    done < <(find "$BACKUP_DIR" -name "*backup*" -type f -mtime +$RETENTION_DAYS -print0)
    
    # 按数量清理 (保留最新的指定数量)
    local total_backups=$(find "$BACKUP_DIR" -name "*backup*" -type f | wc -l)
    if [ "$total_backups" -gt "$MAX_BACKUPS" ]; then
        local excess=$((total_backups - MAX_BACKUPS))
        find "$BACKUP_DIR" -name "*backup*" -type f -printf '%T@ %p\n' | sort -n | head -n "$excess" | cut -d' ' -f2- | while read -r file; do
            rm -f "$file"
            ((deleted_count++))
        done
    fi
    
    if [ "$deleted_count" -gt 0 ]; then
        log_success "清理完成，删除了 $deleted_count 个旧备份文件"
    else
        log "没有需要清理的旧备份文件"
    fi
}

# 生成备份报告
generate_report() {
    log "生成备份报告..."
    
    local report_file="$BACKUP_DIR/backup_report_$DATE.txt"
    
    cat > "$report_file" << EOF
项目管理系统备份报告
=====================

备份时间: $(date)
备份目录: $BACKUP_DIR

备份文件列表:
EOF
    
    find "$BACKUP_DIR" -name "*$DATE*" -type f -exec ls -lh {} \; >> "$report_file"
    
    echo "" >> "$report_file"
    echo "磁盘使用情况:" >> "$report_file"
    df -h "$BACKUP_DIR" >> "$report_file"
    
    echo "" >> "$report_file"
    echo "备份目录总大小:" >> "$report_file"
    du -sh "$BACKUP_DIR" >> "$report_file"
    
    log_success "备份报告已生成: $report_file"
}

# 发送通知 (可选)
send_notification() {
    local status=$1
    local message=$2
    
    # 这里可以添加邮件、Slack、钉钉等通知方式
    # 示例：发送邮件通知
    # if command -v mail >/dev/null 2>&1; then
    #     echo "$message" | mail -s "项目管理系统备份通知" admin@example.com
    # fi
    
    log "通知已发送: $message"
}

# 主函数
main() {
    log "========================================"
    log "开始执行备份任务"
    log "========================================"
    
    local backup_success=true
    local error_messages=()
    
    # 检查前置条件
    if ! check_prerequisites; then
        log_error "前置条件检查失败，备份终止"
        exit 1
    fi
    
    # 执行备份任务
    if ! backup_database; then
        backup_success=false
        error_messages+=("数据库备份失败")
    fi
    
    if ! backup_uploads; then
        backup_success=false
        error_messages+=("上传文件备份失败")
    fi
    
    if ! backup_config; then
        backup_success=false
        error_messages+=("配置文件备份失败")
    fi
    
    # 清理旧备份
    cleanup_old_backups
    
    # 生成报告
    generate_report
    
    # 输出结果
    if [ "$backup_success" = true ]; then
        log_success "所有备份任务完成成功"
        send_notification "success" "项目管理系统备份成功完成 - $DATE"
    else
        log_error "部分备份任务失败: ${error_messages[*]}"
        send_notification "error" "项目管理系统备份部分失败 - $DATE: ${error_messages[*]}"
    fi
    
    log "========================================"
    log "备份任务结束"
    log "========================================"
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi