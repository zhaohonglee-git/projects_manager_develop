#!/bin/bash

# 远程备份脚本
# 用于在远程服务器上执行备份操作

set -e

# 配置变量
REMOTE_HOST="172.16.161.250"
REMOTE_USER="root"
REMOTE_PATH="/opt/projects-manager"
LOCAL_BACKUP_DIR="./backups"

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
    echo "远程备份脚本"
    echo
    echo "用法: $0 [选项] [操作]"
    echo
    echo "操作:"
    echo "  backup           执行备份 (默认)"
    echo "  list             列出远程备份文件"
    echo "  download         下载远程备份到本地"
    echo "  cleanup          清理远程旧备份"
    echo "  status           查看备份状态"
    echo
    echo "选项:"
    echo "  -d, --download   备份后下载到本地"
    echo "  -k, --keep N     保留最近 N 个备份 (默认: 7)"
    echo "  -h, --help       显示此帮助信息"
    echo
    echo "示例:"
    echo "  $0                    # 执行远程备份"
    echo "  $0 -d                 # 执行备份并下载到本地"
    echo "  $0 list               # 列出远程备份文件"
    echo "  $0 download           # 下载最新备份到本地"
    echo "  $0 cleanup -k 5       # 清理远程备份，只保留最近5个"
}

# 检查 SSH 连接
check_connection() {
    if ! ssh -o ConnectTimeout=5 -o BatchMode=yes "$REMOTE_USER@$REMOTE_HOST" "echo 'connected'" &> /dev/null; then
        log_error "无法连接到远程服务器 $REMOTE_USER@$REMOTE_HOST"
        exit 1
    fi
}

# 执行远程备份
remote_backup() {
    log_info "在远程服务器执行备份..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        # 检查备份脚本是否存在
        if [[ ! -f scripts/backup.sh ]]; then
            echo "备份脚本不存在，请先部署完整项目"
            exit 1
        fi
        
        # 执行备份
        chmod +x scripts/backup.sh
        ./scripts/backup.sh
EOF
    
    if [[ $? -eq 0 ]]; then
        log_success "远程备份执行完成"
    else
        log_error "远程备份执行失败"
        exit 1
    fi
}

# 列出远程备份文件
list_remote_backups() {
    log_info "列出远程备份文件..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH/backups
        
        if [[ ! -d . ]]; then
            echo "备份目录不存在"
            exit 1
        fi
        
        echo "=== 远程备份文件列表 ==="
        ls -lah *.tar.gz 2>/dev/null | awk '{print \$9, \$5, \$6, \$7, \$8}' | column -t || echo "没有找到备份文件"
EOF
}

# 下载远程备份到本地
download_backup() {
    local backup_file="$1"
    
    log_info "下载远程备份到本地..."
    
    # 创建本地备份目录
    mkdir -p "$LOCAL_BACKUP_DIR"
    
    if [[ -z "$backup_file" ]]; then
        # 获取最新的备份文件
        backup_file=$(ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_PATH/backups && ls -t *.tar.gz 2>/dev/null | head -1" || echo "")
        
        if [[ -z "$backup_file" ]]; then
            log_error "远程服务器上没有找到备份文件"
            exit 1
        fi
        
        log_info "下载最新备份文件: $backup_file"
    fi
    
    # 下载备份文件
    scp "$REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH/backups/$backup_file" "$LOCAL_BACKUP_DIR/"
    
    if [[ $? -eq 0 ]]; then
        log_success "备份文件已下载到: $LOCAL_BACKUP_DIR/$backup_file"
        
        # 显示文件信息
        local file_size=$(ls -lah "$LOCAL_BACKUP_DIR/$backup_file" | awk '{print $5}')
        log_info "文件大小: $file_size"
    else
        log_error "备份文件下载失败"
        exit 1
    fi
}

# 清理远程旧备份
cleanup_remote_backups() {
    local keep_count="$1"
    
    log_info "清理远程旧备份，保留最近 $keep_count 个..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH/backups
        
        # 获取备份文件数量
        backup_count=\$(ls -1 *.tar.gz 2>/dev/null | wc -l)
        
        if [[ \$backup_count -le $keep_count ]]; then
            echo "当前备份数量 (\$backup_count) 不超过保留数量 ($keep_count)，无需清理"
            exit 0
        fi
        
        echo "当前备份数量: \$backup_count，将清理 \$((backup_count - $keep_count)) 个旧备份"
        
        # 删除旧备份（保留最新的 N 个）
        ls -t *.tar.gz 2>/dev/null | tail -n +\$(($keep_count + 1)) | xargs -r rm -f
        
        echo "清理完成，剩余备份:"
        ls -lah *.tar.gz 2>/dev/null | awk '{print \$9, \$5, \$6, \$7, \$8}' | column -t || echo "没有备份文件"
EOF
    
    log_success "远程备份清理完成"
}

# 查看备份状态
show_backup_status() {
    log_info "查看远程备份状态..."
    
    ssh "$REMOTE_USER@$REMOTE_HOST" << EOF
        cd $REMOTE_PATH
        
        echo "=== 备份状态信息 ==="
        
        # 备份目录信息
        if [[ -d backups ]]; then
            backup_count=\$(ls -1 backups/*.tar.gz 2>/dev/null | wc -l)
            backup_size=\$(du -sh backups 2>/dev/null | awk '{print \$1}' || echo "0")
            latest_backup=\$(ls -t backups/*.tar.gz 2>/dev/null | head -1 | xargs basename 2>/dev/null || echo "无")
            
            echo "备份目录: $REMOTE_PATH/backups"
            echo "备份数量: \$backup_count"
            echo "总大小: \$backup_size"
            echo "最新备份: \$latest_backup"
        else
            echo "备份目录不存在"
        fi
        
        echo
        
        # 磁盘空间信息
        echo "=== 磁盘空间信息 ==="
        df -h $REMOTE_PATH | tail -1 | awk '{print "可用空间: " \$4 " / " \$2 " (" \$5 " 已使用)"}'
        
        echo
        
        # 服务状态
        echo "=== 服务状态 ==="
        if command -v docker &> /dev/null && docker compose version &> /dev/null; then
        docker compose -f docker-compose.prod.yml ps 2>/dev/null || echo "Docker Compose 服务未运行"
        else
            echo "Docker Compose 未安装"
        fi
EOF
}

# 主函数
main() {
    local operation="backup"
    local download_after="false"
    local keep_count="7"
    
    # 解析参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            backup|list|download|cleanup|status)
                operation="$1"
                shift
                ;;
            -d|--download)
                download_after="true"
                shift
                ;;
            -k|--keep)
                keep_count="$2"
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
    
    case $operation in
        backup)
            remote_backup
            if [[ "$download_after" == "true" ]]; then
                download_backup
            fi
            ;;
        list)
            list_remote_backups
            ;;
        download)
            download_backup
            ;;
        cleanup)
            cleanup_remote_backups "$keep_count"
            ;;
        status)
            show_backup_status
            ;;
        *)
            log_error "未知操作: $operation"
            show_help
            exit 1
            ;;
    esac
}

# 执行主函数
main "$@"