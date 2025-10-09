#!/bin/bash

# 从开发环境导入数据的自动化脚本
# 用途：简化从Docker PostgreSQL开发环境导入数据的流程
# 作者：项目管理系统
# 版本：1.0

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 日志函数
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] ✓${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] ⚠${NC} $1"
}

log_error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ✗${NC} $1"
}

# 配置变量
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_DIR/backups"
DATE=$(date +"%Y%m%d_%H%M%S")

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 显示帮助信息
show_help() {
    echo "从开发环境导入数据脚本"
    echo ""
    echo "用法:"
    echo "  $0 [选项] <备份文件路径>"
    echo ""
    echo "选项:"
    echo "  -h, --help           显示此帮助信息"
    echo "  -f, --file FILE      指定要导入的备份文件"
    echo "  -s, --skip-backup    跳过当前数据备份（不推荐）"
    echo "  -y, --yes            自动确认所有操作"
    echo "  --dev-host HOST      开发环境服务器地址"
    echo "  --dev-container NAME 开发环境PostgreSQL容器名称"
    echo "  --dev-user USER      开发环境数据库用户名"
    echo "  --dev-db DATABASE    开发环境数据库名称"
    echo ""
    echo "示例:"
    echo "  $0 -f /path/to/dev_backup.sql.gz"
    echo "  $0 --dev-host 192.168.1.100 --dev-container dev_postgres --dev-user postgres --dev-db projects_dev"
    echo ""
}

# 检查Docker环境
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker 未安装或不在PATH中"
        exit 1
    fi
    
    if ! docker ps &> /dev/null; then
        log_error "无法连接到Docker守护进程"
        exit 1
    fi
    
    log_success "Docker 环境检查通过"
}

# 检查生产环境容器
check_production_containers() {
    local db_container=$(docker ps --format "table {{.Names}}" | grep postgres | head -1)
    if [ -z "$db_container" ]; then
        log_error "找不到生产环境PostgreSQL容器"
        log "请确保生产环境已启动: docker compose -f docker-compose.prod.yml up -d"
        exit 1
    fi
    
    PROD_DB_CONTAINER="$db_container"
    log_success "找到生产环境数据库容器: $PROD_DB_CONTAINER"
}

# 从开发环境导出数据
export_from_dev() {
    local dev_host="$1"
    local dev_container="$2"
    local dev_user="$3"
    local dev_db="$4"
    
    log "开始从开发环境导出数据..."
    log "开发环境: $dev_host"
    log "容器: $dev_container"
    log "数据库: $dev_db"
    
    local export_file="dev_export_${DATE}.sql"
    local export_path="$BACKUP_DIR/$export_file"
    
    # 通过SSH连接到开发环境并导出数据
    if ssh "$dev_host" "docker exec $dev_container pg_dump -U $dev_user -d $dev_db" > "$export_path"; then
        log_success "数据导出完成: $export_file"
        
        # 压缩备份文件
        gzip "$export_path"
        IMPORT_FILE="$export_path.gz"
        log_success "备份文件已压缩: ${export_file}.gz"
    else
        log_error "数据导出失败"
        exit 1
    fi
}

# 备份当前生产数据
backup_current_data() {
    if [ "$SKIP_BACKUP" = "true" ]; then
        log_warning "跳过当前数据备份（根据用户选择）"
        return 0
    fi
    
    log "备份当前生产数据..."
    
    local backup_file="production_backup_before_import_${DATE}.sql"
    local backup_path="$BACKUP_DIR/$backup_file"
    
    if docker exec "$PROD_DB_CONTAINER" pg_dump -U postgres projects_manager > "$backup_path"; then
        gzip "$backup_path"
        log_success "当前数据已备份: ${backup_file}.gz"
        SAFETY_BACKUP="$backup_path.gz"
    else
        log_error "当前数据备份失败"
        exit 1
    fi
}

# 导入数据到生产环境
import_to_production() {
    local import_file="$1"
    
    if [ ! -f "$import_file" ]; then
        log_error "导入文件不存在: $import_file"
        exit 1
    fi
    
    log "开始导入数据到生产环境..."
    log "导入文件: $(basename "$import_file")"
    
    # 停止应用服务
    log "停止应用服务..."
    docker compose -f "$PROJECT_DIR/docker-compose.prod.yml" stop app nginx || true
    
    # 终止数据库连接
    log "终止现有数据库连接..."
    docker exec "$PROD_DB_CONTAINER" psql -U postgres -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'projects_manager' AND pid <> pg_backend_pid();" || true
    
    # 删除现有数据库
    log "删除现有数据库..."
    docker exec "$PROD_DB_CONTAINER" psql -U postgres -d postgres -c "DROP DATABASE IF EXISTS projects_manager;"
    
    # 创建新数据库
    log "创建新数据库..."
    docker exec "$PROD_DB_CONTAINER" psql -U postgres -d postgres -c "CREATE DATABASE projects_manager;"
    
    # 导入数据
    log "导入数据..."
    if [[ "$import_file" == *.gz ]]; then
        if zcat "$import_file" | docker exec -i "$PROD_DB_CONTAINER" psql -U postgres -d projects_manager; then
            log_success "数据导入完成"
        else
            log_error "数据导入失败"
            return 1
        fi
    else
        if docker exec -i "$PROD_DB_CONTAINER" psql -U postgres -d projects_manager < "$import_file"; then
            log_success "数据导入完成"
        else
            log_error "数据导入失败"
            return 1
        fi
    fi
    
    # 重启服务
    log "重启所有服务..."
    docker compose -f "$PROJECT_DIR/docker-compose.prod.yml" up -d
    
    # 等待服务启动
    log "等待服务启动..."
    sleep 10
    
    # 验证服务状态
    if docker compose -f "$PROJECT_DIR/docker-compose.prod.yml" ps | grep -q "Up"; then
        log_success "服务重启完成"
    else
        log_warning "部分服务可能未正常启动，请检查服务状态"
    fi
}

# 验证导入结果
verify_import() {
    log "验证导入结果..."
    
    # 检查数据库连接
    if docker exec "$PROD_DB_CONTAINER" psql -U postgres -d projects_manager -c "\\dt" &> /dev/null; then
        log_success "数据库连接正常"
    else
        log_error "数据库连接失败"
        return 1
    fi
    
    # 检查关键表数据
    local user_count=$(docker exec "$PROD_DB_CONTAINER" psql -U postgres -d projects_manager -t -c "SELECT COUNT(*) FROM \"User\";" | tr -d ' ')
    local project_count=$(docker exec "$PROD_DB_CONTAINER" psql -U postgres -d projects_manager -t -c "SELECT COUNT(*) FROM \"Project\";" | tr -d ' ')
    
    log "数据统计:"
    log "  用户数量: $user_count"
    log "  项目数量: $project_count"
    
    if [ "$user_count" -gt 0 ] && [ "$project_count" -gt 0 ]; then
        log_success "数据验证通过"
    else
        log_warning "数据可能不完整，请手动检查"
    fi
    
    # 检查API健康状态
    sleep 5
    if curl -f http://localhost:3000/api/health &> /dev/null; then
        log_success "API服务正常"
    else
        log_warning "API服务可能未就绪，请稍后检查"
    fi
}

# 显示完成信息
show_completion() {
    echo ""
    log_success "=== 数据导入完成 ==="
    echo ""
    log "导入摘要:"
    log "  导入文件: $(basename "$IMPORT_FILE")"
    if [ -n "$SAFETY_BACKUP" ]; then
        log "  安全备份: $(basename "$SAFETY_BACKUP")"
    fi
    log "  完成时间: $(date)"
    echo ""
    log "后续步骤:"
    log "  1. 访问 http://your-server:8888 验证Web界面"
    log "  2. 使用开发环境的账号登录测试"
    log "  3. 检查项目数据是否正确显示"
    log "  4. 验证各项功能是否正常"
    echo ""
    if [ -n "$SAFETY_BACKUP" ]; then
        log "如需回滚，请执行:"
        log "  ./scripts/restore-db.sh $(basename "$SAFETY_BACKUP")"
        echo ""
    fi
}

# 主函数
main() {
    local import_file=""
    local dev_host=""
    local dev_container=""
    local dev_user="postgres"
    local dev_db="projects_manager"
    local auto_confirm="false"
    SKIP_BACKUP="false"
    
    # 解析命令行参数
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -f|--file)
                import_file="$2"
                shift 2
                ;;
            -s|--skip-backup)
                SKIP_BACKUP="true"
                shift
                ;;
            -y|--yes)
                auto_confirm="true"
                shift
                ;;
            --dev-host)
                dev_host="$2"
                shift 2
                ;;
            --dev-container)
                dev_container="$2"
                shift 2
                ;;
            --dev-user)
                dev_user="$2"
                shift 2
                ;;
            --dev-db)
                dev_db="$2"
                shift 2
                ;;
            *)
                if [ -z "$import_file" ] && [ -f "$1" ]; then
                    import_file="$1"
                else
                    log_error "未知参数: $1"
                    show_help
                    exit 1
                fi
                shift
                ;;
        esac
    done
    
    # 显示脚本信息
    echo "=== 从开发环境导入数据脚本 ==="
    echo ""
    
    # 检查环境
    check_docker
    check_production_containers
    
    # 确定导入方式
    if [ -n "$import_file" ]; then
        # 使用指定的备份文件
        if [ ! -f "$import_file" ]; then
            log_error "指定的备份文件不存在: $import_file"
            exit 1
        fi
        IMPORT_FILE="$import_file"
        log "使用指定的备份文件: $(basename "$IMPORT_FILE")"
    elif [ -n "$dev_host" ] && [ -n "$dev_container" ]; then
        # 从开发环境导出数据
        export_from_dev "$dev_host" "$dev_container" "$dev_user" "$dev_db"
    else
        log_error "请指定备份文件或开发环境信息"
        show_help
        exit 1
    fi
    
    # 确认操作
    if [ "$auto_confirm" != "true" ]; then
        echo ""
        log_warning "警告: 此操作将覆盖当前生产环境的所有数据！"
        log "导入文件: $(basename "$IMPORT_FILE")"
        if [ "$SKIP_BACKUP" != "true" ]; then
            log "将创建当前数据的安全备份"
        fi
        echo ""
        read -p "确定要继续吗？(yes/no): " confirm
        if [ "$confirm" != "yes" ]; then
            log "操作已取消"
            exit 0
        fi
    fi
    
    # 执行导入流程
    backup_current_data
    import_to_production "$IMPORT_FILE"
    verify_import
    show_completion
}

# 错误处理
trap 'log_error "脚本执行过程中发生错误，请检查日志"' ERR

# 执行主函数
main "$@"