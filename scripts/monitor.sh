#!/bin/bash

# 项目管理系统监控脚本
# 用途：监控系统资源、服务状态和应用健康状况
# 作者：项目管理系统
# 版本：1.0

set -e

# 配置变量
PROJECT_DIR="/opt/projects-manager"
LOG_DIR="$PROJECT_DIR/logs"
MONITOR_LOG="$LOG_DIR/monitor.log"
ALERT_LOG="$LOG_DIR/alerts.log"
DATE=$(date +%Y%m%d_%H%M%S)

# 阈值配置
CPU_THRESHOLD=80          # CPU使用率阈值 (%)
MEMORY_THRESHOLD=85       # 内存使用率阈值 (%)
DISK_THRESHOLD=90         # 磁盘使用率阈值 (%)
LOAD_THRESHOLD=4.0        # 系统负载阈值
RESPONSE_TIME_THRESHOLD=5 # 响应时间阈值 (秒)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$MONITOR_LOG"
}

log_alert() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] ALERT: $1" | tee -a "$ALERT_LOG" "$MONITOR_LOG"
    echo -e "${RED}[ALERT] $1${NC}"
}

log_warning() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] WARNING: $1" | tee -a "$MONITOR_LOG"
    echo -e "${YELLOW}[WARNING] $1${NC}"
}

log_info() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] INFO: $1" | tee -a "$MONITOR_LOG"
    echo -e "${BLUE}[INFO] $1${NC}"
}

log_success() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] SUCCESS: $1" | tee -a "$MONITOR_LOG"
    echo -e "${GREEN}[SUCCESS] $1${NC}"
}

# 初始化
init_monitor() {
    mkdir -p "$LOG_DIR"
    
    if [ ! -f "$MONITOR_LOG" ]; then
        touch "$MONITOR_LOG"
    fi
    
    if [ ! -f "$ALERT_LOG" ]; then
        touch "$ALERT_LOG"
    fi
}

# 检查系统资源
check_system_resources() {
    log_info "检查系统资源使用情况..."
    
    # CPU 使用率
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | awk -F'%' '{print $1}' | head -1)
    if [ -z "$cpu_usage" ]; then
        # macOS 兼容
        cpu_usage=$(top -l 1 | grep "CPU usage" | awk '{print $3}' | awk -F'%' '{print $1}')
    fi
    
    if [ -n "$cpu_usage" ]; then
        cpu_usage=${cpu_usage%.*}  # 去除小数部分
        if [ "$cpu_usage" -gt "$CPU_THRESHOLD" ]; then
            log_alert "CPU使用率过高: ${cpu_usage}% (阈值: ${CPU_THRESHOLD}%)"
        else
            log_info "CPU使用率: ${cpu_usage}%"
        fi
    fi
    
    # 内存使用率
    if command -v free >/dev/null 2>&1; then
        # Linux
        local memory_info=$(free | grep Mem)
        local total_mem=$(echo $memory_info | awk '{print $2}')
        local used_mem=$(echo $memory_info | awk '{print $3}')
        local memory_usage=$((used_mem * 100 / total_mem))
    else
        # macOS
        local memory_pressure=$(memory_pressure | grep "System-wide memory free percentage" | awk '{print $5}' | tr -d '%')
        local memory_usage=$((100 - memory_pressure))
    fi
    
    if [ -n "$memory_usage" ]; then
        if [ "$memory_usage" -gt "$MEMORY_THRESHOLD" ]; then
            log_alert "内存使用率过高: ${memory_usage}% (阈值: ${MEMORY_THRESHOLD}%)"
        else
            log_info "内存使用率: ${memory_usage}%"
        fi
    fi
    
    # 磁盘使用率
    local disk_usage=$(df "$PROJECT_DIR" | awk 'NR==2 {print $5}' | tr -d '%')
    if [ -n "$disk_usage" ]; then
        if [ "$disk_usage" -gt "$DISK_THRESHOLD" ]; then
            log_alert "磁盘使用率过高: ${disk_usage}% (阈值: ${DISK_THRESHOLD}%)"
        else
            log_info "磁盘使用率: ${disk_usage}%"
        fi
    fi
    
    # 系统负载
    local load_avg=$(uptime | awk -F'load average:' '{print $2}' | awk '{print $1}' | tr -d ',')
    if [ -n "$load_avg" ]; then
        if (( $(echo "$load_avg > $LOAD_THRESHOLD" | bc -l) )); then
            log_alert "系统负载过高: $load_avg (阈值: $LOAD_THRESHOLD)"
        else
            log_info "系统负载: $load_avg"
        fi
    fi
}

# 检查 Docker 服务
check_docker_services() {
    log_info "检查 Docker 服务状态..."
    
    if ! docker ps >/dev/null 2>&1; then
        log_alert "Docker 服务未运行"
        return 1
    fi
    
    # 检查项目容器
    local containers=("postgres" "redis" "app" "nginx")
    local failed_containers=()
    
    for container in "${containers[@]}"; do
        if docker ps --format "table {{.Names}}" | grep -q "$container"; then
            local status=$(docker ps --format "table {{.Names}}\t{{.Status}}" | grep "$container" | awk '{print $2}')
            log_info "容器 $container: $status"
            
            # 检查容器健康状态
            local health=$(docker inspect --format='{{.State.Health.Status}}' $(docker ps -q --filter name="$container") 2>/dev/null || echo "unknown")
            if [ "$health" = "unhealthy" ]; then
                log_alert "容器 $container 健康检查失败"
                failed_containers+=("$container")
            fi
        else
            log_alert "容器 $container 未运行"
            failed_containers+=("$container")
        fi
    done
    
    if [ ${#failed_containers[@]} -eq 0 ]; then
        log_success "所有 Docker 容器运行正常"
    else
        log_alert "以下容器存在问题: ${failed_containers[*]}"
    fi
}

# 检查应用健康状态
check_application_health() {
    log_info "检查应用健康状态..."
    
    # 检查应用端口
    local app_port=3000
    if netstat -tlnp 2>/dev/null | grep -q ":$app_port " || lsof -i :$app_port >/dev/null 2>&1; then
        log_info "应用端口 $app_port 正在监听"
    else
        log_alert "应用端口 $app_port 未监听"
        return 1
    fi
    
    # 检查应用响应
    local start_time=$(date +%s)
    local response_code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:$app_port/api/health 2>/dev/null || echo "000")
    local end_time=$(date +%s)
    local response_time=$((end_time - start_time))
    
    if [ "$response_code" = "200" ]; then
        if [ "$response_time" -gt "$RESPONSE_TIME_THRESHOLD" ]; then
            log_warning "应用响应时间过长: ${response_time}s (阈值: ${RESPONSE_TIME_THRESHOLD}s)"
        else
            log_success "应用健康检查通过 (响应时间: ${response_time}s)"
        fi
    else
        log_alert "应用健康检查失败 (HTTP状态码: $response_code)"
    fi
}

# 检查数据库连接
check_database_connection() {
    log_info "检查数据库连接..."
    
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -z "$db_container" ]; then
        log_alert "PostgreSQL 容器未找到"
        return 1
    fi
    
    if docker exec "$db_container" pg_isready -U postgres >/dev/null 2>&1; then
        log_success "数据库连接正常"
        
        # 检查数据库大小
        local db_size=$(docker exec "$db_container" psql -U postgres -d projects_manager -t -c "SELECT pg_size_pretty(pg_database_size('projects_manager'));" 2>/dev/null | xargs)
        if [ -n "$db_size" ]; then
            log_info "数据库大小: $db_size"
        fi
        
        # 检查活跃连接数
        local active_connections=$(docker exec "$db_container" psql -U postgres -t -c "SELECT count(*) FROM pg_stat_activity WHERE state = 'active';" 2>/dev/null | xargs)
        if [ -n "$active_connections" ]; then
            log_info "活跃数据库连接数: $active_connections"
        fi
    else
        log_alert "数据库连接失败"
    fi
}

# 检查 Redis 连接
check_redis_connection() {
    log_info "检查 Redis 连接..."
    
    local redis_container=$(docker ps --format "table {{.Names}}" | grep redis | head -1)
    if [ -z "$redis_container" ]; then
        log_alert "Redis 容器未找到"
        return 1
    fi
    
    if docker exec "$redis_container" redis-cli ping >/dev/null 2>&1; then
        log_success "Redis 连接正常"
        
        # 检查 Redis 内存使用
        local redis_memory=$(docker exec "$redis_container" redis-cli info memory | grep used_memory_human | cut -d: -f2 | tr -d '\r')
        if [ -n "$redis_memory" ]; then
            log_info "Redis 内存使用: $redis_memory"
        fi
        
        # 检查 Redis 连接数
        local redis_connections=$(docker exec "$redis_container" redis-cli info clients | grep connected_clients | cut -d: -f2 | tr -d '\r')
        if [ -n "$redis_connections" ]; then
            log_info "Redis 连接数: $redis_connections"
        fi
    else
        log_alert "Redis 连接失败"
    fi
}

# 检查日志文件大小
check_log_sizes() {
    log_info "检查日志文件大小..."
    
    local log_size_threshold=100  # MB
    
    find "$LOG_DIR" -name "*.log" -type f | while read -r log_file; do
        if [ -f "$log_file" ]; then
            local size_mb=$(du -m "$log_file" | cut -f1)
            if [ "$size_mb" -gt "$log_size_threshold" ]; then
                log_warning "日志文件过大: $log_file (${size_mb}MB)"
            else
                log_info "日志文件: $log_file (${size_mb}MB)"
            fi
        fi
    done
}

# 检查备份状态
check_backup_status() {
    log_info "检查备份状态..."
    
    local backup_dir="$PROJECT_DIR/backups"
    if [ ! -d "$backup_dir" ]; then
        log_warning "备份目录不存在: $backup_dir"
        return 1
    fi
    
    # 检查最近的备份
    local latest_db_backup=$(find "$backup_dir" -name "db_backup_*.sql.gz" -type f -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
    local latest_uploads_backup=$(find "$backup_dir" -name "uploads_backup_*.tar.gz" -type f -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
    
    if [ -n "$latest_db_backup" ]; then
        local backup_age=$(( ($(date +%s) - $(stat -c %Y "$latest_db_backup" 2>/dev/null || stat -f %m "$latest_db_backup")) / 86400 ))
        if [ "$backup_age" -gt 1 ]; then
            log_warning "数据库备份已过期 ${backup_age} 天: $latest_db_backup"
        else
            log_success "数据库备份正常: $latest_db_backup"
        fi
    else
        log_alert "未找到数据库备份文件"
    fi
    
    if [ -n "$latest_uploads_backup" ]; then
        local backup_age=$(( ($(date +%s) - $(stat -c %Y "$latest_uploads_backup" 2>/dev/null || stat -f %m "$latest_uploads_backup")) / 86400 ))
        if [ "$backup_age" -gt 1 ]; then
            log_warning "上传文件备份已过期 ${backup_age} 天: $latest_uploads_backup"
        else
            log_success "上传文件备份正常: $latest_uploads_backup"
        fi
    else
        log_warning "未找到上传文件备份"
    fi
}

# 检查 SSL 证书
check_ssl_certificate() {
    log_info "检查 SSL 证书状态..."
    
    local ssl_cert="$PROJECT_DIR/ssl/fullchain.pem"
    if [ ! -f "$ssl_cert" ]; then
        log_warning "SSL 证书文件不存在: $ssl_cert"
        return 1
    fi
    
    # 检查证书有效期
    local cert_end_date=$(openssl x509 -enddate -noout -in "$ssl_cert" | cut -d= -f2)
    local cert_end_timestamp=$(date -d "$cert_end_date" +%s 2>/dev/null || date -j -f "%b %d %H:%M:%S %Y %Z" "$cert_end_date" +%s 2>/dev/null)
    local current_timestamp=$(date +%s)
    local days_until_expiry=$(( (cert_end_timestamp - current_timestamp) / 86400 ))
    
    if [ "$days_until_expiry" -lt 30 ]; then
        log_alert "SSL 证书即将过期: $days_until_expiry 天后过期"
    elif [ "$days_until_expiry" -lt 60 ]; then
        log_warning "SSL 证书将在 $days_until_expiry 天后过期"
    else
        log_success "SSL 证书有效: $days_until_expiry 天后过期"
    fi
}

# 生成监控报告
generate_report() {
    local report_file="$LOG_DIR/monitor_report_$DATE.txt"
    
    cat > "$report_file" << EOF
项目管理系统监控报告
====================

生成时间: $(date)
服务器: $(hostname)

系统信息:
---------
操作系统: $(uname -s)
内核版本: $(uname -r)
系统架构: $(uname -m)
运行时间: $(uptime)

Docker 信息:
-----------
EOF
    
    docker --version >> "$report_file" 2>/dev/null || echo "Docker 未安装" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "容器状态:" >> "$report_file"
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" >> "$report_file" 2>/dev/null || echo "无法获取容器信息" >> "$report_file"
    echo "" >> "$report_file"
    
    echo "磁盘使用情况:" >> "$report_file"
    df -h >> "$report_file"
    echo "" >> "$report_file"
    
    echo "最近的告警 (最近24小时):" >> "$report_file"
    if [ -f "$ALERT_LOG" ]; then
        tail -n 50 "$ALERT_LOG" | grep "$(date -d '1 day ago' '+%Y-%m-%d' 2>/dev/null || date -v-1d '+%Y-%m-%d' 2>/dev/null || date '+%Y-%m-%d')" >> "$report_file" || echo "无告警记录" >> "$report_file"
    else
        echo "无告警日志文件" >> "$report_file"
    fi
    
    log_info "监控报告已生成: $report_file"
}

# 发送告警通知
send_alert_notification() {
    local alert_message="$1"
    
    # 这里可以添加各种通知方式
    # 例如：邮件、Slack、钉钉、短信等
    
    # 示例：发送邮件 (需要配置 mail 命令)
    # if command -v mail >/dev/null 2>&1; then
    #     echo "$alert_message" | mail -s "项目管理系统告警" admin@example.com
    # fi
    
    # 示例：写入系统日志
    logger "项目管理系统告警: $alert_message"
    
    log_info "告警通知已发送: $alert_message"
}

# 显示使用说明
show_usage() {
    cat << EOF
使用说明:
  $0 [选项]

选项:
  -c, --continuous [间隔]  持续监控模式 (默认间隔: 60秒)
  -r, --report            生成监控报告
  -q, --quiet             静默模式，只输出告警
  -h, --help              显示此帮助信息

示例:
  $0                      # 执行一次完整检查
  $0 --continuous 30      # 每30秒执行一次检查
  $0 --report             # 生成监控报告
  $0 --quiet              # 静默模式

EOF
}

# 主监控函数
run_monitoring() {
    local quiet_mode="$1"
    
    if [ "$quiet_mode" != "true" ]; then
        log "========================================"
        log "开始系统监控检查"
        log "========================================"
    fi
    
    # 执行各项检查
    check_system_resources
    check_docker_services
    check_application_health
    check_database_connection
    check_redis_connection
    check_log_sizes
    check_backup_status
    check_ssl_certificate
    
    if [ "$quiet_mode" != "true" ]; then
        log "========================================"
        log "监控检查完成"
        log "========================================"
    fi
}

# 主函数
main() {
    local continuous_mode=false
    local interval=60
    local report_mode=false
    local quiet_mode=false
    
    # 解析命令行参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            -c|--continuous)
                continuous_mode=true
                if [[ $2 =~ ^[0-9]+$ ]]; then
                    interval="$2"
                    shift 2
                else
                    shift
                fi
                ;;
            -r|--report)
                report_mode=true
                shift
                ;;
            -q|--quiet)
                quiet_mode=true
                shift
                ;;
            -h|--help)
                show_usage
                exit 0
                ;;
            *)
                log_alert "未知选项: $1"
                show_usage
                exit 1
                ;;
        esac
    done
    
    # 初始化
    init_monitor
    
    # 报告模式
    if [ "$report_mode" = true ]; then
        generate_report
        exit 0
    fi
    
    # 持续监控模式
    if [ "$continuous_mode" = true ]; then
        log_info "开始持续监控模式 (间隔: ${interval}秒)"
        log_info "按 Ctrl+C 停止监控"
        
        while true; do
            run_monitoring "$quiet_mode"
            sleep "$interval"
        done
    else
        # 单次检查模式
        run_monitoring "$quiet_mode"
    fi
}

# 脚本入口
if [ "${BASH_SOURCE[0]}" = "${0}" ]; then
    main "$@"
fi