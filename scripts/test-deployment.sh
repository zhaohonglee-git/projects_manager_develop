#!/bin/bash

# 部署脚本测试工具
# 使用方法: ./scripts/test-deployment.sh

set -e

# 获取脚本目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 加载配置文件
source "${SCRIPT_DIR}/deploy-config.sh"

echo -e "${BLUE}🧪 部署脚本测试工具${NC}"
echo "═══════════════════════════════════════"
echo ""

# 测试计数器
TEST_COUNT=0
PASS_COUNT=0
FAIL_COUNT=0

# 测试函数
run_test() {
    local test_name="$1"
    local test_command="$2"
    
    ((TEST_COUNT++))
    echo -e "${BLUE}测试 ${TEST_COUNT}: ${test_name}${NC}"
    
    if eval "$test_command" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ 通过${NC}"
        ((PASS_COUNT++))
    else
        echo -e "${RED}❌ 失败${NC}"
        ((FAIL_COUNT++))
    fi
    echo ""
}

# 1. 测试配置文件
echo -e "${YELLOW}📋 配置文件测试${NC}"
echo "───────────────────────────────────────"

run_test "配置文件加载" "validate_config"
run_test "SSH 连接测试" "check_ssh_connection"
run_test "本地环境检查" "check_local_environment"

# 2. 测试脚本文件存在性
echo -e "${YELLOW}📁 脚本文件测试${NC}"
echo "───────────────────────────────────────"

SCRIPTS=(
    "quick-deploy.sh"
    "create-backup.sh"
    "rollback.sh"
    "remote-logs.sh"
    "remote-monitor.sh"
    "deploy-config.sh"
)

for script in "${SCRIPTS[@]}"; do
    run_test "脚本文件: ${script}" "test -f '${SCRIPT_DIR}/${script}'"
done

# 3. 测试脚本执行权限
echo -e "${YELLOW}🔐 执行权限测试${NC}"
echo "───────────────────────────────────────"

for script in "${SCRIPTS[@]}"; do
    run_test "执行权限: ${script}" "test -x '${SCRIPT_DIR}/${script}'"
done

# 4. 测试远程服务器
echo -e "${YELLOW}🌐 远程服务器测试${NC}"
echo "───────────────────────────────────────"

run_test "远程目录存在" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'test -d ${REMOTE_PATH}'"
run_test "Docker 服务运行" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'docker --version'"
run_test "Docker Compose 可用" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'docker compose version'"

# 5. 测试本地环境
echo -e "${YELLOW}💻 本地环境测试${NC}"
echo "───────────────────────────────────────"

run_test "Node.js 可用" "node --version"
run_test "npm 可用" "npm --version"
run_test "rsync 可用" "rsync --version"
run_test "package.json 存在" "test -f package.json"
run_test ".env.production 存在" "test -f .env.production"
run_test "docker-compose.prod.yml 存在" "test -f docker-compose.prod.yml"

# 6. 测试构建过程
echo -e "${YELLOW}🔨 构建测试${NC}"
echo "───────────────────────────────────────"

run_test "依赖安装" "npm ci --silent"
run_test "前端构建" "${BUILD_COMMAND}"
run_test "构建产物存在" "test -d dist"

# 7. 测试远程服务状态
echo -e "${YELLOW}🏥 服务状态测试${NC}"
echo "───────────────────────────────────────"

run_test "应用容器运行" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} ps app | grep -q Up'"
run_test "Nginx 容器运行" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} ps nginx | grep -q Up'"
run_test "数据库容器运行" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} ps db | grep -q Up'"
run_test "Redis 容器运行" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} ps redis | grep -q Up'"

# 8. 测试应用健康状态
echo -e "${YELLOW}🩺 健康检查测试${NC}"
echo "───────────────────────────────────────"

run_test "API 健康检查" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'curl -f -s http://localhost:${APP_HTTP_PORT}/api/health'"
run_test "前端页面访问" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'curl -f -s http://localhost:${APP_HTTP_PORT}/'"
run_test "数据库连接" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} exec -T db pg_isready -U projects_manager'"
run_test "Redis 连接" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'cd ${REMOTE_PATH} && docker compose -f ${DOCKER_COMPOSE_FILE} exec -T redis redis-cli ping'"

# 9. 测试备份功能
echo -e "${YELLOW}💾 备份功能测试${NC}"
echo "───────────────────────────────────────"

run_test "备份目录存在" "ssh ${REMOTE_USER}@${REMOTE_HOST} 'test -d ${REMOTE_PATH}/backups'"
run_test "备份脚本语法" "bash -n '${SCRIPT_DIR}/create-backup.sh'"
run_test "回滚脚本语法" "bash -n '${SCRIPT_DIR}/rollback.sh'"

# 10. 测试监控功能
echo -e "${YELLOW}📊 监控功能测试${NC}"
echo "───────────────────────────────────────"

run_test "日志脚本语法" "bash -n '${SCRIPT_DIR}/remote-logs.sh'"
run_test "监控脚本语法" "bash -n '${SCRIPT_DIR}/remote-monitor.sh'"
run_test "部署脚本语法" "bash -n '${SCRIPT_DIR}/quick-deploy.sh'"

# 显示测试结果
echo "═══════════════════════════════════════"
echo -e "${BLUE}📊 测试结果统计${NC}"
echo "───────────────────────────────────────"
echo -e "总测试数: ${TEST_COUNT}"
echo -e "${GREEN}通过: ${PASS_COUNT}${NC}"
echo -e "${RED}失败: ${FAIL_COUNT}${NC}"

if [ $FAIL_COUNT -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 所有测试通过！部署环境就绪。${NC}"
    echo ""
    echo -e "${BLUE}💡 下一步操作:${NC}"
    echo "  1. 运行 ./scripts/quick-deploy.sh 进行部署"
    echo "  2. 使用 ./scripts/remote-monitor.sh 监控服务"
    echo "  3. 查看 DEPLOYMENT_GUIDE.md 了解更多信息"
    exit 0
else
    echo ""
    echo -e "${RED}❌ 发现 ${FAIL_COUNT} 个问题，请修复后重试。${NC}"
    echo ""
    echo -e "${YELLOW}💡 常见问题解决方案:${NC}"
    echo "  1. 检查网络连接和 SSH 配置"
    echo "  2. 确保远程服务器 Docker 服务正常"
    echo "  3. 验证本地环境和依赖安装"
    echo "  4. 检查配置文件 scripts/deploy-config.sh"
    exit 1
fi