#!/bin/bash

# 项目管理系统部署测试脚本
# 用途：验证生产环境配置和部署流程
# 作者：项目管理系统
# 版本：1.0

set -e

# 配置变量
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="$PROJECT_DIR/logs/deployment-test.log"
TEST_RESULTS_DIR="$PROJECT_DIR/test-results"
DATE=$(date +%Y%m%d_%H%M%S)

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 测试结果统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_TEST_NAMES=()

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

# 测试函数
run_test() {
    local test_name="$1"
    local test_command="$2"
    
    ((TOTAL_TESTS++))
    log_info "运行测试: $test_name"
    
    if eval "$test_command"; then
        ((PASSED_TESTS++))
        log_success "✓ $test_name"
        return 0
    else
        ((FAILED_TESTS++))
        FAILED_TEST_NAMES+=("$test_name")
        log_error "✗ $test_name"
        return 1
    fi
}

# 初始化测试环境
init_test_environment() {
    log "初始化测试环境..."
    
    # 创建必要目录
    mkdir -p "$(dirname "$LOG_FILE")"
    mkdir -p "$TEST_RESULTS_DIR"
    
    # 清理旧的测试结果
    rm -rf "$TEST_RESULTS_DIR"/*
    
    log_success "测试环境初始化完成"
}

# 测试1: 检查必要文件存在
test_required_files() {
    local required_files=(
        ".env.production"
        "docker-compose.prod.yml"
        "Dockerfile"
        "nginx/nginx.conf"
        "scripts/backup.sh"
        "scripts/deploy.sh"
        "monitoring/start-monitoring.sh"
        "backup/setup-cron.sh"
        "backup/restore.sh"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$PROJECT_DIR/$file" ]; then
            log_error "必要文件不存在: $file"
            return 1
        fi
    done
    
    return 0
}

# 测试2: 检查环境变量配置
test_environment_variables() {
    local env_file="$PROJECT_DIR/.env.production"
    
    if [ ! -f "$env_file" ]; then
        log_error "环境变量文件不存在: $env_file"
        return 1
    fi
    
    local required_vars=(
        "NODE_ENV"
        "PORT"
        "DATABASE_URL"
        "JWT_SECRET"
        "REDIS_URL"
    )
    
    for var in "${required_vars[@]}"; do
        if ! grep -q "^$var=" "$env_file"; then
            log_error "环境变量未配置: $var"
            return 1
        fi
    done
    
    return 0
}

# 测试3: 检查Docker配置
test_docker_configuration() {
    # 检查 Dockerfile
    if ! docker build -t projects-manager:test-build . > /dev/null 2>&1; then
        log_error "Docker 镜像构建失败"
        return 1
    fi
    
    # 检查 docker compose 配置
    if ! docker compose -f docker-compose.prod.yml config > /dev/null 2>&1; then
        log_error "docker compose 配置验证失败"
        return 1
    fi
    
    return 0
}

# 测试4: 检查Nginx配置
test_nginx_configuration() {
    local nginx_conf="$PROJECT_DIR/nginx/nginx.conf"
    
    if [ ! -f "$nginx_conf" ]; then
        log_error "Nginx 配置文件不存在"
        return 1
    fi
    
    # 使用 nginx 容器测试配置
    if ! docker run --rm -v "$nginx_conf:/etc/nginx/nginx.conf:ro" nginx:alpine nginx -t > /dev/null 2>&1; then
        log_error "Nginx 配置验证失败"
        return 1
    fi
    
    return 0
}

# 测试5: 检查SSL证书
test_ssl_certificates() {
    local ssl_dir="$PROJECT_DIR/ssl"
    
    if [ ! -d "$ssl_dir" ]; then
        log_warning "SSL 目录不存在，跳过证书检查"
        return 0
    fi
    
    local cert_file="$ssl_dir/cert.pem"
    local key_file="$ssl_dir/key.pem"
    
    if [ -f "$cert_file" ] && [ -f "$key_file" ]; then
        # 检查证书有效期
        local expiry_date=$(openssl x509 -in "$cert_file" -noout -enddate 2>/dev/null | cut -d= -f2)
        if [ -n "$expiry_date" ]; then
            local expiry_timestamp=$(date -d "$expiry_date" +%s 2>/dev/null || date -j -f "%b %d %H:%M:%S %Y %Z" "$expiry_date" +%s 2>/dev/null)
            local current_timestamp=$(date +%s)
            local days_until_expiry=$(( (expiry_timestamp - current_timestamp) / 86400 ))
            
            if [ "$days_until_expiry" -lt 30 ]; then
                log_warning "SSL 证书将在 $days_until_expiry 天后过期"
            fi
        fi
    fi
    
    return 0
}

# 测试6: 检查数据库迁移脚本
test_database_migration() {
    local migration_script="$PROJECT_DIR/scripts/migrate.sh"
    
    if [ ! -f "$migration_script" ]; then
        log_error "数据库迁移脚本不存在"
        return 1
    fi
    
    if [ ! -x "$migration_script" ]; then
        log_error "数据库迁移脚本不可执行"
        return 1
    fi
    
    return 0
}

# 测试7: 检查备份脚本
test_backup_scripts() {
    local backup_script="$PROJECT_DIR/scripts/backup.sh"
    
    if [ ! -f "$backup_script" ]; then
        log_error "备份脚本不存在"
        return 1
    fi
    
    if [ ! -x "$backup_script" ]; then
        log_error "备份脚本不可执行"
        return 1
    fi
    
    # 测试备份脚本语法
    if ! bash -n "$backup_script"; then
        log_error "备份脚本语法错误"
        return 1
    fi
    
    return 0
}

# 测试8: 检查监控配置
test_monitoring_configuration() {
    local monitoring_dir="$PROJECT_DIR/monitoring"
    
    if [ ! -d "$monitoring_dir" ]; then
        log_error "监控配置目录不存在"
        return 1
    fi
    
    local required_files=(
        "docker-compose.monitoring.yml"
        "prometheus.yml"
        "alert_rules.yml"
        "alertmanager.yml"
        "start-monitoring.sh"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$monitoring_dir/$file" ]; then
            log_error "监控配置文件不存在: $file"
            return 1
        fi
    done
    
    return 0
}

# 测试9: 检查部署脚本
test_deployment_scripts() {
    local deploy_script="$PROJECT_DIR/scripts/deploy.sh"
    
    if [ ! -f "$deploy_script" ]; then
        log_error "部署脚本不存在"
        return 1
    fi
    
    if [ ! -x "$deploy_script" ]; then
        log_error "部署脚本不可执行"
        return 1
    fi
    
    # 测试部署脚本语法
    if ! bash -n "$deploy_script"; then
        log_error "部署脚本语法错误"
        return 1
    fi
    
    return 0
}

# 测试10: 检查日志目录权限
test_log_permissions() {
    local logs_dir="$PROJECT_DIR/logs"
    
    mkdir -p "$logs_dir"
    
    # 检查目录是否可写
    if [ ! -w "$logs_dir" ]; then
        log_error "日志目录不可写: $logs_dir"
        return 1
    fi
    
    # 测试创建日志文件
    local test_log="$logs_dir/test_$(date +%s).log"
    if ! echo "test" > "$test_log" 2>/dev/null; then
        log_error "无法在日志目录创建文件"
        return 1
    fi
    
    rm -f "$test_log"
    return 0
}

# 测试11: 检查磁盘空间
test_disk_space() {
    local required_space_gb=10
    local available_space_kb=$(df "$PROJECT_DIR" | awk 'NR==2 {print $4}')
    local available_space_gb=$((available_space_kb / 1024 / 1024))
    
    if [ "$available_space_gb" -lt "$required_space_gb" ]; then
        log_error "磁盘空间不足，需要至少 ${required_space_gb}GB，当前可用 ${available_space_gb}GB"
        return 1
    fi
    
    return 0
}

# 测试12: 检查网络端口
test_network_ports() {
    local required_ports=(80 443 3000 5432 6379)
    
    for port in "${required_ports[@]}"; do
        if netstat -tuln 2>/dev/null | grep -q ":$port "; then
            log_warning "端口 $port 已被占用"
        fi
    done
    
    return 0
}

# 生成测试报告
generate_test_report() {
    local report_file="$TEST_RESULTS_DIR/deployment_test_report_$DATE.txt"
    
    cat > "$report_file" << EOF
项目管理系统部署测试报告
==============================

测试时间: $(date)
测试环境: 生产环境配置验证

测试结果统计:
- 总测试数: $TOTAL_TESTS
- 通过测试: $PASSED_TESTS
- 失败测试: $FAILED_TESTS
- 成功率: $(( PASSED_TESTS * 100 / TOTAL_TESTS ))%

EOF

    if [ "$FAILED_TESTS" -gt 0 ]; then
        echo "失败的测试:" >> "$report_file"
        for test_name in "${FAILED_TEST_NAMES[@]}"; do
            echo "- $test_name" >> "$report_file"
        done
        echo "" >> "$report_file"
    fi
    
    echo "详细日志: $LOG_FILE" >> "$report_file"
    
    log_success "测试报告已生成: $report_file"
}

# 显示测试结果
show_test_results() {
    echo ""
    echo "======================================"
    echo "部署测试结果"
    echo "======================================"
    echo "总测试数: $TOTAL_TESTS"
    echo "通过测试: $PASSED_TESTS"
    echo "失败测试: $FAILED_TESTS"
    echo "成功率: $(( PASSED_TESTS * 100 / TOTAL_TESTS ))%"
    
    if [ "$FAILED_TESTS" -gt 0 ]; then
        echo ""
        echo "失败的测试:"
        for test_name in "${FAILED_TEST_NAMES[@]}"; do
            echo "- $test_name"
        done
    fi
    
    echo ""
    if [ "$FAILED_TESTS" -eq 0 ]; then
        log_success "所有测试通过！生产环境配置验证成功。"
    else
        log_error "部分测试失败，请检查配置后重新测试。"
    fi
}

# 显示使用说明
show_usage() {
    echo "用法: $0 [选项]"
    echo ""
    echo "选项:"
    echo "  --full       运行完整测试套件"
    echo "  --quick      运行快速测试"
    echo "  --config     仅测试配置文件"
    echo "  --docker     仅测试 Docker 配置"
    echo "  --help       显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 --full     # 运行所有测试"
    echo "  $0 --quick    # 运行基础测试"
    echo "  $0 --config   # 仅测试配置"
}

# 运行完整测试套件
run_full_tests() {
    log "开始运行完整部署测试套件..."
    
    run_test "检查必要文件" "test_required_files"
    run_test "检查环境变量配置" "test_environment_variables"
    run_test "检查Docker配置" "test_docker_configuration"
    run_test "检查Nginx配置" "test_nginx_configuration"
    run_test "检查SSL证书" "test_ssl_certificates"
    run_test "检查数据库迁移脚本" "test_database_migration"
    run_test "检查备份脚本" "test_backup_scripts"
    run_test "检查监控配置" "test_monitoring_configuration"
    run_test "检查部署脚本" "test_deployment_scripts"
    run_test "检查日志目录权限" "test_log_permissions"
    run_test "检查磁盘空间" "test_disk_space"
    run_test "检查网络端口" "test_network_ports"
}

# 运行快速测试
run_quick_tests() {
    log "开始运行快速部署测试..."
    
    run_test "检查必要文件" "test_required_files"
    run_test "检查环境变量配置" "test_environment_variables"
    run_test "检查Docker配置" "test_docker_configuration"
    run_test "检查日志目录权限" "test_log_permissions"
    run_test "检查磁盘空间" "test_disk_space"
}

# 运行配置测试
run_config_tests() {
    log "开始运行配置测试..."
    
    run_test "检查环境变量配置" "test_environment_variables"
    run_test "检查Nginx配置" "test_nginx_configuration"
    run_test "检查SSL证书" "test_ssl_certificates"
    run_test "检查监控配置" "test_monitoring_configuration"
}

# 运行Docker测试
run_docker_tests() {
    log "开始运行Docker测试..."
    
    run_test "检查Docker配置" "test_docker_configuration"
}

# 主函数
main() {
    case "${1:-}" in
        --full)
            init_test_environment
            run_full_tests
            generate_test_report
            show_test_results
            ;;
        --quick)
            init_test_environment
            run_quick_tests
            generate_test_report
            show_test_results
            ;;
        --config)
            init_test_environment
            run_config_tests
            generate_test_report
            show_test_results
            ;;
        --docker)
            init_test_environment
            run_docker_tests
            generate_test_report
            show_test_results
            ;;
        --help)
            show_usage
            ;;
        "")
            log_error "请指定测试选项"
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