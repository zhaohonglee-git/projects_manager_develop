#!/bin/bash

# 远程监控脚本
# 用于监控远程服务器上的应用状态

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
    echo "远程监控脚本"
    echo
    echo "用法: $0 [选项] [监控类型]"
    echo
    echo "监控类型:"
    echo "  all              完整监控报告 (默认)"
    echo "  system           系统资源监控"
    echo "  services         服务状态监控"
    echo "  health           应用健康检查"
    echo "  logs             日志文件监控"
    echo "  backup           备份状态监控"
    echo "  ssl              SSL证书监控"
    echo
    echo "选项:"
    echo "  -w, --watch      持续监控模式 (每30秒刷新)"
    echo "  -i, --interval N 监控间隔秒数 (默认: 30)"
    echo "  -o, --output FILE 输出报告到文件"
    echo "  -h, --help       显示此帮助信息"
    echo
    echo "示例:"
    echo "  $0                    # 生成完整监控报告"
    echo "  $0 -w system          # 持续监控系统资源"
    echo "  $0 health -o report.txt # 健康检查并保存到文件"
    echo "  $0 -w -i 60           # 每60秒刷新一次完整监控"
}

# 检查 SSH 连接
check_connection() {
    if ! ssh -o ConnectTimeout=5 -o BatchMode=yes "$REMOTE_USER@$REMOTE_HOST" "echo 'connected'" &> /dev/null; then
        log_error "无法连接到远程服务器 $REMOTE_USER@$REMOTE_HOST"
        exit 1
    fi
}

# 系统资源监控
monitor_system() {
    echo "=== 系统资源监控 ==="
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << 'EOF'
        # 系统信息
        echo "服务器时间: $(date)"
        echo "运行时间: $(uptime | awk -F'up ' '{print $2}' | awk -F',' '{print $1}')"
        echo "系统负载: $(uptime | awk -F'load average:' '{print $2}')"
        echo
        
        # CPU 使用率
        echo "=== CPU 使用率 ==="
        top -bn1 | grep "Cpu(s)" | awk '{print "CPU使用率: " 100-$8"%"}'  || echo "无法获取CPU信息"
        echo
        
        # 内存使用情况
        echo "=== 内存使用情况 ==="
        free -h | awk 'NR==1{print "类型\t\t总计\t已用\t可用\t使用率"} NR==2{printf "内存\t\t%s\t%s\t%s\t%.1f%%\n", $2, $3, $7, ($3/$2)*100}'
        echo
        
        # 磁盘使用情况
        echo "=== 磁盘使用情况 ==="
        df -h | awk 'NR==1{print "文件系统\t\t大小\t已用\t可用\t使用率\t挂载点"} NR>1 && $5!="0%"{printf "%-20s\t%s\t%s\t%s\t%s\t%s\n", $1, $2, $3, $4, $5, $6}'
        echo
        
        # 网络连接
        echo "=== 网络连接统计 ==="
        netstat -an | awk '/^tcp/ {state[$6]++} END {for (i in state) print i, state[i]}' | sort
        echo
EOF
}

# 服务状态监控
monitor_services() {
    echo "=== 服务状态监控 ==="
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        # Docker 服务状态
        echo "=== Docker 服务状态 ==="
        if systemctl is-active --quiet docker; then
            echo "✓ Docker 服务运行正常"
            echo "Docker 版本: \$(docker --version)"
        else
            echo "✗ Docker 服务未运行"
        fi
        echo
        
        # Docker Compose 服务状态
        echo "=== 应用服务状态 ==="
        if [[ -f docker-compose.prod.yml ]]; then
            docker compose -f docker-compose.prod.yml ps
        else
            echo "Docker Compose 配置文件不存在"
        fi
        echo
        
        # 容器资源使用情况
        echo "=== 容器资源使用 ==="
        if command -v docker &> /dev/null; then
            docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"
        else
            echo "Docker 未安装"
        fi
        echo
EOF
}

# 应用健康检查
monitor_health() {
    echo "=== 应用健康检查 ==="
    
    # 获取服务器IP
    SERVER_IP=$(ssh "$REMOTE_USER@$REMOTE_HOST" "hostname -I | awk '{print \$1}'")
    
    # 检查应用端口
    echo "检查应用端口连通性..."
    if nc -z "$SERVER_IP" 3000 2>/dev/null; then
        echo "✓ 应用端口 3000 可访问"
    else
        echo "✗ 应用端口 3000 不可访问"
    fi
    
    # 检查健康检查端点
    echo "检查应用健康状态..."
    if curl -f "http://$SERVER_IP:3000/api/health" &> /dev/null; then
        echo "✓ 应用健康检查通过"
        
        # 获取详细健康信息
        health_info=$(curl -s "http://$SERVER_IP:3000/api/health" 2>/dev/null || echo "{}")
        echo "健康信息: $health_info"
    else
        echo "✗ 应用健康检查失败"
    fi
    
    # 检查数据库连接
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        echo
        echo "=== 数据库连接检查 ==="
        if docker compose -f docker-compose.prod.yml exec -T postgres pg_isready -U postgres &> /dev/null; then
            echo "✓ PostgreSQL 数据库连接正常"
        else
            echo "✗ PostgreSQL 数据库连接失败"
        fi
        
        echo
        echo "=== Redis 连接检查 ==="
        if docker compose -f docker-compose.prod.yml exec -T redis redis-cli ping &> /dev/null; then
            echo "✓ Redis 连接正常"
        else
            echo "✗ Redis 连接失败"
        fi
EOF
    
    echo
}

# 日志文件监控
monitor_logs() {
    echo "=== 日志文件监控 ==="
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        # 检查日志目录
        if [[ -d logs ]]; then
            echo "=== 日志文件大小 ==="
            find logs -name "*.log" -type f -exec ls -lah {} \; 2>/dev/null | awk '{print \$9, \$5}' | column -t
            echo
            
            # 检查错误日志
            echo "=== 最近错误日志 (最后10条) ==="
            find logs -name "*error*.log" -type f -exec tail -10 {} \; 2>/dev/null | grep -i error | tail -10 || echo "没有发现错误日志"
            echo
        else
            echo "日志目录不存在"
        fi
        
        # Docker 容器日志大小
        echo "=== 容器日志大小 ==="
        if command -v docker &> /dev/null; then
            docker ps --format "table {{.Names}}\t{{.Size}}" 2>/dev/null || echo "无法获取容器信息"
        fi
        echo
EOF
}

# 备份状态监控
monitor_backup() {
    echo "=== 备份状态监控 ==="
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        if [[ -d backups ]]; then
            backup_count=\$(ls -1 backups/*.tar.gz 2>/dev/null | wc -l)
            
            if [[ \$backup_count -gt 0 ]]; then
                echo "备份文件数量: \$backup_count"
                
                # 最新备份信息
                latest_backup=\$(ls -t backups/*.tar.gz 2>/dev/null | head -1)
                if [[ -n "\$latest_backup" ]]; then
                    backup_date=\$(stat -c %y "\$latest_backup" 2>/dev/null | cut -d' ' -f1)
                    backup_size=\$(ls -lah "\$latest_backup" | awk '{print \$5}')
                    backup_name=\$(basename "\$latest_backup")
                    
                    echo "最新备份: \$backup_name"
                    echo "备份日期: \$backup_date"
                    echo "备份大小: \$backup_size"
                    
                    # 检查备份是否过期（超过24小时）
                    backup_age=\$(( (\$(date +%s) - \$(stat -c %Y "\$latest_backup")) / 3600 ))
                    if [[ \$backup_age -gt 24 ]]; then
                        echo "⚠️  警告: 最新备份已超过 \$backup_age 小时"
                    else
                        echo "✓ 备份状态正常"
                    fi
                else
                    echo "✗ 没有找到备份文件"
                fi
            else
                echo "✗ 没有备份文件"
            fi
        else
            echo "✗ 备份目录不存在"
        fi
        echo
EOF
}

# SSL证书监控
monitor_ssl() {
    echo "=== SSL证书监控 ==="
    
    # 获取服务器IP
    SERVER_IP=$(ssh "$REMOTE_USER@$REMOTE_HOST" "hostname -I | awk '{print \$1}'")
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        # 检查SSL证书文件
        if [[ -d ssl ]]; then
            echo "=== SSL证书文件 ==="
            ls -lah ssl/ 2>/dev/null || echo "SSL目录为空"
            echo
            
            # 检查证书有效期
            if [[ -f ssl/cert.pem ]]; then
                echo "=== 证书有效期检查 ==="
                cert_info=\$(openssl x509 -in ssl/cert.pem -text -noout 2>/dev/null || echo "无法读取证书")
                if [[ "\$cert_info" != "无法读取证书" ]]; then
                    expiry_date=\$(echo "\$cert_info" | grep "Not After" | cut -d: -f2- | xargs)
                    echo "证书到期时间: \$expiry_date"
                    
                    # 计算剩余天数
                    expiry_timestamp=\$(date -d "\$expiry_date" +%s 2>/dev/null || echo "0")
                    current_timestamp=\$(date +%s)
                    days_left=\$(( (expiry_timestamp - current_timestamp) / 86400 ))
                    
                    if [[ \$days_left -lt 0 ]]; then
                        echo "🔴 证书已过期 \${days_left#-} 天"
                    elif [[ \$days_left -lt 30 ]]; then
                        echo "🟡 证书将在 \$days_left 天后过期"
                    else
                        echo "✓ 证书有效，还有 \$days_left 天过期"
                    fi
                else
                    echo "✗ 无法读取证书信息"
                fi
            else
                echo "✗ 证书文件不存在"
            fi
        else
            echo "✗ SSL目录不存在"
        fi
        echo
EOF
    
    # 检查HTTPS端口
    echo "=== HTTPS端口检查 ==="
    if nc -z "$SERVER_IP" 443 2>/dev/null; then
        echo "✓ HTTPS端口 443 可访问"
    else
        echo "✗ HTTPS端口 443 不可访问"
    fi
    echo
}

# 生成完整监控报告
generate_full_report() {
    echo "==========================================="
    echo "项目管理系统监控报告"
    echo "服务器: $REMOTE_USER@$REMOTE_HOST"
    echo "生成时间: $(date)"
    echo "==========================================="
    echo
    
    monitor_system
    echo
    monitor_services
    echo
    monitor_health
    echo
    monitor_logs
    echo
    monitor_backup
    echo
    monitor_ssl
    
    echo "==========================================="
    echo "监控报告生成完成"
    echo "==========================================="
}

# 主函数
main() {
    local monitor_type="all"
    local watch_mode="false"
    local interval="30"
    local output_file=""
    
    # 解析参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            all|system|services|health|logs|backup|ssl)
                monitor_type="$1"
                shift
                ;;
            -w|--watch)
                watch_mode="true"
                shift
                ;;
            -i|--interval)
                interval="$2"
                shift 2
                ;;
            -o|--output)
                output_file="$2"
                shift 2
                ;;
            -h|--help)
                show_help
                exit 0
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
    
    # 监控函数
    run_monitor() {
        case $monitor_type in
            all)
                generate_full_report
                ;;
            system)
                monitor_system
                ;;
            services)
                monitor_services
                ;;
            health)
                monitor_health
                ;;
            logs)
                monitor_logs
                ;;
            backup)
                monitor_backup
                ;;
            ssl)
                monitor_ssl
                ;;
        esac
    }
    
    # 执行监控
    if [[ "$watch_mode" == "true" ]]; then
        log_info "启动持续监控模式，间隔 $interval 秒..."
        log_info "按 Ctrl+C 退出监控"
        echo
        
        while true; do
            clear
            if [[ -n "$output_file" ]]; then
                run_monitor | tee "$output_file"
            else
                run_monitor
            fi
            sleep "$interval"
        done
    else
        if [[ -n "$output_file" ]]; then
            log_info "生成监控报告并保存到: $output_file"
            run_monitor | tee "$output_file"
            log_success "监控报告已保存到: $output_file"
        else
            run_monitor
        fi
    fi
}

# 执行主函数
main "$@"