# 远程部署快速指南

本指南将帮助您快速将项目管理系统部署到远程服务器 `root@172.16.161.250`。

## 前提条件

### 1. SSH 密钥配置

确保您可以通过 SSH 密钥无密码登录到远程服务器：

```bash
# 测试 SSH 连接
ssh root@172.16.161.250 "echo 'SSH连接成功'"
```

如果需要配置 SSH 密钥：

```bash
# 生成 SSH 密钥（如果还没有）
ssh-keygen -t rsa -b 4096 -C "your_email@example.com"

# 复制公钥到远程服务器
ssh-copy-id root@172.16.161.250
```

### 2. 本地环境要求

- SSH 客户端
- rsync 工具
- curl 工具

在 macOS 上安装 rsync（如果需要）：
```bash
brew install rsync
```

## 快速部署

### 步骤 1：准备部署脚本

```bash
# 确保脚本有执行权限
chmod +x scripts/remote-deploy.sh
chmod +x scripts/remote-logs.sh
chmod +x scripts/remote-backup.sh
chmod +x scripts/remote-monitor.sh
```

### 步骤 2：执行远程部署

```bash
# 运行远程部署脚本
./scripts/remote-deploy.sh
```

部署脚本将自动完成以下操作：

1. ✅ 检查本地环境
2. ✅ 测试 SSH 连接
3. ✅ 检查远程服务器环境
4. ✅ 安装远程依赖（Docker、Docker Compose）
5. ✅ 配置防火墙
6. ✅ 创建项目目录
7. ✅ 同步项目文件
8. ✅ 生成环境配置
9. ✅ 部署应用
10. ✅ 等待服务启动

### 步骤 3：验证部署

部署完成后，您将看到类似以下的输出：

```
=== 部署信息 ===
服务器地址: root@172.16.161.250
应用地址: http://172.16.161.250:3000
项目目录: /opt/projects-manager
日志目录: /opt/projects-manager/logs
备份目录: /opt/projects-manager/backups
```

访问应用地址验证部署是否成功。

## 远程管理

### 查看应用状态

```bash
# 生成完整监控报告
./scripts/remote-monitor.sh

# 查看应用健康状态
./scripts/remote-monitor.sh health

# 持续监控系统资源
./scripts/remote-monitor.sh -w system
```

### 查看日志

```bash
# 查看所有服务日志
./scripts/remote-logs.sh

# 实时跟踪应用日志
./scripts/remote-logs.sh -f app

# 查看最近100行日志
./scripts/remote-logs.sh -t 100
```

### 备份管理

```bash
# 执行远程备份
./scripts/remote-backup.sh

# 执行备份并下载到本地
./scripts/remote-backup.sh -d

# 列出远程备份文件
./scripts/remote-backup.sh list

# 查看备份状态
./scripts/remote-backup.sh status
```

## 常见问题

### 1. SSH 连接失败

**问题：** `无法连接到远程服务器`

**解决方案：**
- 检查服务器地址是否正确
- 确认 SSH 密钥已正确配置
- 检查网络连接
- 确认服务器防火墙开放 SSH 端口（22）

### 2. 权限问题

**问题：** `Permission denied`

**解决方案：**
```bash
# 确保脚本有执行权限
chmod +x scripts/*.sh

# 检查 SSH 密钥权限
chmod 600 ~/.ssh/id_rsa
chmod 644 ~/.ssh/id_rsa.pub
```

### 3. 磁盘空间不足

**问题：** `磁盘空间不足 10GB`

**解决方案：**
- 清理服务器磁盘空间
- 删除不必要的文件
- 扩展磁盘容量

### 4. 端口被占用

**问题：** 应用无法启动，端口被占用

**解决方案：**
```bash
# 检查端口占用
ssh root@172.16.161.250 "netstat -tlnp | grep :3000"

# 停止占用端口的进程
ssh root@172.16.161.250 "pkill -f 'process_name'"
```

### 5. Docker 服务问题

**问题：** Docker 相关错误

**解决方案：**
```bash
# 重启 Docker 服务
ssh root@172.16.161.250 "systemctl restart docker"

# 检查 Docker 状态
ssh root@172.16.161.250 "systemctl status docker"
```

## 自定义配置

### 修改服务器地址

如果需要部署到不同的服务器，编辑脚本文件：

```bash
# 编辑远程部署脚本
vim scripts/remote-deploy.sh

# 修改以下变量
REMOTE_HOST="your_server_ip"
REMOTE_USER="your_username"
```

同样需要修改其他管理脚本中的相同变量。

### 修改部署路径

```bash
# 编辑脚本中的部署路径
REMOTE_PATH="/your/custom/path"
```

## 安全建议

1. **使用非 root 用户**：建议创建专用用户而不是使用 root
2. **配置防火墙**：只开放必要的端口
3. **定期备份**：设置自动备份计划
4. **监控日志**：定期检查应用和系统日志
5. **更新系统**：保持系统和依赖包的更新

## 下一步

部署完成后，您可以：

1. 配置域名和 SSL 证书
2. 设置定期备份计划
3. 配置监控和告警
4. 优化应用性能
5. 设置负载均衡（如果需要）

## 获取帮助

如果遇到问题，可以：

1. 查看详细的部署文档：`DEPLOYMENT.md`
2. 检查脚本帮助信息：`./scripts/remote-deploy.sh -h`
3. 查看远程日志：`./scripts/remote-logs.sh`
4. 生成监控报告：`./scripts/remote-monitor.sh`

---

**注意：** 本指南假设您有基本的 Linux 系统管理经验。如果您是初学者，建议先阅读完整的 `DEPLOYMENT.md` 文档。