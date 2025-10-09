#!/bin/bash

# SSH连接配置和测试脚本
# 用于帮助配置到远程服务器的SSH连接

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 服务器配置
SERVER_HOST="172.16.161.250"
SERVER_USER="root"
SERVER="${SERVER_USER}@${SERVER_HOST}"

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

# 检查SSH客户端
check_ssh_client() {
    log_info "检查SSH客户端..."
    if ! command -v ssh &> /dev/null; then
        log_error "SSH客户端未安装"
        return 1
    fi
    log_success "SSH客户端已安装"
    return 0
}

# 测试网络连通性
test_network() {
    log_info "测试网络连通性到 ${SERVER_HOST}..."
    if ping -c 3 "${SERVER_HOST}" &> /dev/null; then
        log_success "网络连通正常"
        return 0
    else
        log_error "无法ping通服务器 ${SERVER_HOST}"
        log_error "请检查:"
        echo "  1. 服务器IP地址是否正确"
        echo "  2. 网络连接是否正常"
        echo "  3. 服务器是否在线"
        return 1
    fi
}

# 测试SSH端口
test_ssh_port() {
    log_info "测试SSH端口连接..."
    if nc -z "${SERVER_HOST}" 22 2>/dev/null; then
        log_success "SSH端口(22)可访问"
        return 0
    else
        log_error "SSH端口(22)不可访问"
        log_error "请检查:"
        echo "  1. 服务器SSH服务是否启动"
        echo "  2. 防火墙是否开放22端口"
        echo "  3. 是否使用非标准SSH端口"
        return 1
    fi
}

# 检查SSH密钥
check_ssh_key() {
    log_info "检查SSH密钥..."
    
    # 检查是否有SSH密钥
    if [ ! -f ~/.ssh/id_rsa ] && [ ! -f ~/.ssh/id_ed25519 ]; then
        log_warning "未找到SSH密钥"
        echo "建议生成SSH密钥:"
        echo "  ssh-keygen -t ed25519 -C \"your_email@example.com\""
        echo "  或者"
        echo "  ssh-keygen -t rsa -b 4096 -C \"your_email@example.com\""
        return 1
    fi
    
    log_success "找到SSH密钥"
    return 0
}

# 测试SSH连接
test_ssh_connection() {
    log_info "测试SSH连接到 ${SERVER}..."
    
    # 尝试SSH连接（非交互式）
    if ssh -o BatchMode=yes -o ConnectTimeout=10 "${SERVER}" "echo 'SSH连接成功'" 2>/dev/null; then
        log_success "SSH连接成功！"
        return 0
    else
        log_error "SSH连接失败"
        return 1
    fi
}

# 显示SSH配置建议
show_ssh_setup_guide() {
    echo
    log_info "SSH配置指南:"
    echo
    echo "1. 生成SSH密钥（如果还没有）:"
    echo "   ssh-keygen -t ed25519 -C \"your_email@example.com\""
    echo
    echo "2. 复制公钥到服务器:"
    echo "   ssh-copy-id ${SERVER}"
    echo "   或者手动复制:"
    echo "   cat ~/.ssh/id_ed25519.pub | ssh ${SERVER} 'mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'"
    echo
    echo "3. 如果使用密码登录，请确保:"
    echo "   - 知道root用户密码"
    echo "   - 服务器允许密码登录"
    echo
    echo "4. 测试连接:"
    echo "   ssh ${SERVER}"
    echo
    echo "5. 如果仍然无法连接，请检查:"
    echo "   - 服务器SSH配置 (/etc/ssh/sshd_config)"
    echo "   - 防火墙设置"
    echo "   - SELinux设置（如果启用）"
    echo
}

# 尝试密码登录
try_password_login() {
    log_info "尝试密码登录..."
    echo "请输入服务器root用户密码:"
    
    if ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no "${SERVER}" "echo 'SSH密码登录成功'"; then
        log_success "密码登录成功！"
        echo
        log_info "建议设置SSH密钥以提高安全性:"
        echo "1. 生成密钥: ssh-keygen -t ed25519"
        echo "2. 复制到服务器: ssh-copy-id ${SERVER}"
        return 0
    else
        log_error "密码登录失败"
        return 1
    fi
}

# 主函数
main() {
    echo "========================================"
    echo "SSH连接配置和测试工具"
    echo "目标服务器: ${SERVER}"
    echo "========================================"
    echo
    
    # 检查SSH客户端
    if ! check_ssh_client; then
        exit 1
    fi
    
    echo
    
    # 测试网络连通性
    if ! test_network; then
        exit 1
    fi
    
    echo
    
    # 测试SSH端口
    if ! test_ssh_port; then
        exit 1
    fi
    
    echo
    
    # 检查SSH密钥
    check_ssh_key
    
    echo
    
    # 测试SSH连接
    if test_ssh_connection; then
        echo
        log_success "SSH配置完成！可以开始部署了。"
        echo "运行部署脚本: ./scripts/remote-deploy.sh"
    else
        echo
        log_warning "SSH密钥认证失败，尝试密码登录..."
        echo
        
        if try_password_login; then
            echo
            log_info "现在可以设置SSH密钥:"
            echo "ssh-copy-id ${SERVER}"
        else
            echo
            show_ssh_setup_guide
        fi
    fi
}

# 运行主函数
main "$@"