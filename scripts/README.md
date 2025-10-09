# 部署脚本使用指南

本目录包含了完整的生产环境部署和运维脚本集合。

## 🚀 快速开始

### 1. 测试部署环境

在首次使用前，建议先运行测试脚本验证环境：

```bash
./scripts/test-deployment.sh
```

### 2. 一键部署

```bash
./scripts/quick-deploy.sh
```

### 3. 监控服务状态

```bash
# 单次检查
./scripts/remote-monitor.sh

# 持续监控
./scripts/remote-monitor.sh -w
```

## 📁 脚本文件说明

| 脚本文件 | 功能描述 | 使用场景 |
|---------|---------|----------|
| `quick-deploy.sh` | 一键部署到生产环境 | 日常部署更新 |
| `create-backup.sh` | 创建生产环境备份 | 重要更新前备份 |
| `rollback.sh` | 快速回滚到指定版本 | 部署出现问题时 |
| `remote-logs.sh` | 查看远程服务日志 | 问题排查和监控 |
| `remote-monitor.sh` | 监控服务器状态 | 系统运维监控 |
| `deploy-config.sh` | 部署配置文件 | 自定义部署参数 |
| `test-deployment.sh` | 测试部署环境 | 环境验证和问题诊断 |

## 🔧 配置自定义

编辑 `scripts/deploy-config.sh` 文件来自定义部署参数：

```bash
# 修改服务器地址
export REMOTE_HOST="你的服务器IP"

# 修改用户名
export REMOTE_USER="你的用户名"

# 修改部署路径
export REMOTE_PATH="你的部署路径"

# 查看当前配置
./scripts/deploy-config.sh
```

## 📋 常用操作流程

### 日常部署流程

```bash
# 1. 测试环境（可选）
./scripts/test-deployment.sh

# 2. 执行部署
./scripts/quick-deploy.sh

# 3. 验证部署
./scripts/remote-monitor.sh
```

### 问题排查流程

```bash
# 1. 检查服务状态
./scripts/remote-monitor.sh

# 2. 查看错误日志
./scripts/remote-logs.sh app

# 3. 如需回滚
./scripts/rollback.sh
```

### 备份管理流程

```bash
# 1. 创建备份
./scripts/create-backup.sh "重要更新前备份"

# 2. 查看备份列表
ssh root@172.16.161.250 'ls -la /home/projects_manager/backups/'

# 3. 回滚到指定版本
./scripts/rollback.sh
```

## 🛠️ 故障处理

### 常见问题

1. **SSH 连接失败**
   ```bash
   # 测试连接
   ssh root@172.16.161.250
   
   # 检查配置
   ./scripts/deploy-config.sh
   ```

2. **构建失败**
   ```bash
   # 清理依赖重新安装
   rm -rf node_modules package-lock.json
   npm install
   npm run build
   ```

3. **服务启动失败**
   ```bash
   # 查看详细日志
   ./scripts/remote-logs.sh app
   
   # 检查容器状态
   ./scripts/remote-monitor.sh
   ```

4. **部署卡住**
   ```bash
   # 手动重启服务
   ssh root@172.16.161.250 'cd /home/projects_manager && docker compose -f docker-compose.prod.yml restart'
   ```

### 紧急恢复

如果部署出现严重问题：

```bash
# 1. 立即回滚
./scripts/rollback.sh

# 2. 检查服务状态
./scripts/remote-monitor.sh

# 3. 如仍有问题，联系系统管理员
```

## 📊 监控和维护

### 定期检查

建议定期执行以下检查：

```bash
# 每日检查
./scripts/remote-monitor.sh

# 每周测试
./scripts/test-deployment.sh

# 每月备份清理
ssh root@172.16.161.250 'cd /home/projects_manager/backups && ls -la'
```

### 性能监控

```bash
# 持续监控系统资源
./scripts/remote-monitor.sh -w

# 查看应用日志
./scripts/remote-logs.sh app

# 查看所有服务日志
./scripts/remote-logs.sh all
```

## 🔒 安全注意事项

1. **SSH 密钥**：确保使用 SSH 密钥认证，避免密码认证
2. **权限控制**：定期检查服务器访问权限
3. **备份安全**：重要备份应离线存储
4. **日志审计**：定期检查部署和访问日志

## 📞 支持和帮助

- 查看详细文档：`../DEPLOYMENT_GUIDE.md`
- 测试环境：`./scripts/test-deployment.sh`
- 配置检查：`./scripts/deploy-config.sh`

---

**快速参考命令**：

```bash
# 部署
./scripts/quick-deploy.sh

# 监控
./scripts/remote-monitor.sh

# 日志
./scripts/remote-logs.sh

# 备份
./scripts/create-backup.sh

# 回滚
./scripts/rollback.sh

# 测试
./scripts/test-deployment.sh
```