# 项目部署指南

本指南详细说明如何从本地开发环境快速部署到生产服务器，以及相关的运维操作。

## 🚀 快速开始

### 一键部署

```bash
# 快速部署到生产环境（推荐）
./scripts/quick-deploy.sh
```

这个命令会自动执行以下步骤：
1. 创建部署前备份
2. 检查本地环境
3. 构建前端应用
4. 同步文件到服务器
5. 重新部署服务
6. 验证部署结果

## 📋 脚本说明

### 1. 快速部署脚本

**文件**: `scripts/quick-deploy.sh`

**功能**: 一键部署到生产环境

**使用方法**:
```bash
./scripts/quick-deploy.sh
```

**执行流程**:
- ✅ 自动创建部署前备份
- ✅ 检查本地环境和依赖
- ✅ 构建前端应用 (`npm run build`)
- ✅ 同步所有必要文件到服务器
- ✅ 重新构建和启动 Docker 容器
- ✅ 验证服务可用性

### 2. 备份管理脚本

**文件**: `scripts/create-backup.sh`

**功能**: 创建生产环境备份

**使用方法**:
```bash
# 创建备份（自动命名）
./scripts/create-backup.sh

# 创建备份（自定义描述）
./scripts/create-backup.sh "feature-update"
```

**备份内容**:
- 应用代码 (`api/`, `dist/`)
- 配置文件 (`.env.production`, `docker-compose.prod.yml`)
- Nginx 配置 (`nginx/`)
- 数据库配置 (`prisma/`)
- 依赖文件 (`package.json`, `package-lock.json`)

### 3. 回滚脚本

**文件**: `scripts/rollback.sh`

**功能**: 快速回滚到之前的版本

**使用方法**:
```bash
./scripts/rollback.sh
```

**执行流程**:
1. 显示可用的备份版本
2. 选择要回滚的版本
3. 备份当前版本
4. 恢复到指定版本
5. 重新启动服务
6. 验证回滚结果

### 4. 日志查看脚本

**文件**: `scripts/remote-logs.sh`

**功能**: 查看远程服务器日志

**使用方法**:
```bash
# 查看所有服务状态和最近日志
./scripts/remote-logs.sh

# 实时查看应用服务日志
./scripts/remote-logs.sh app

# 实时查看所有服务日志
./scripts/remote-logs.sh all
```

**可用服务**:
- `app` - 应用服务
- `nginx` - Web 服务器
- `db` - 数据库服务
- `redis` - Redis 缓存
- `all` - 所有服务

### 5. 服务监控脚本

**文件**: `scripts/remote-monitor.sh`

**功能**: 监控远程服务器状态

**使用方法**:
```bash
# 单次监控检查
./scripts/remote-monitor.sh

# 持续监控模式（每30秒刷新）
./scripts/remote-monitor.sh -w
```

**监控内容**:
- Docker 容器状态
- 系统资源使用情况
- 网络连接状态
- 应用健康检查
- 最近的错误日志

## 🔧 部署流程详解

### 标准部署流程

1. **开发完成**
   ```bash
   # 在本地测试
   npm run dev
   ```

2. **创建备份**（可选，快速部署会自动创建）
   ```bash
   ./scripts/create-backup.sh "before-feature-x"
   ```

3. **执行部署**
   ```bash
   ./scripts/quick-deploy.sh
   ```

4. **验证部署**
   ```bash
   # 检查服务状态
   ./scripts/remote-monitor.sh
   
   # 查看日志
   ./scripts/remote-logs.sh
   ```

5. **如有问题，快速回滚**
   ```bash
   ./scripts/rollback.sh
   ```

### 紧急回滚流程

如果部署后发现问题，可以快速回滚：

```bash
# 1. 执行回滚
./scripts/rollback.sh

# 2. 选择要回滚的版本
# 脚本会显示可用的备份版本列表

# 3. 确认回滚操作
# 输入 'y' 确认

# 4. 验证回滚结果
./scripts/remote-monitor.sh
```

## 📊 监控和运维

### 日常监控

```bash
# 检查服务状态
./scripts/remote-monitor.sh

# 查看实时日志
./scripts/remote-logs.sh all

# 持续监控（推荐在问题排查时使用）
./scripts/remote-monitor.sh -w
```

### 问题排查

1. **服务无响应**
   ```bash
   # 检查容器状态
   ./scripts/remote-monitor.sh
   
   # 查看错误日志
   ./scripts/remote-logs.sh app
   ```

2. **性能问题**
   ```bash
   # 监控系统资源
   ./scripts/remote-monitor.sh -w
   ```

3. **部署失败**
   ```bash
   # 查看部署日志
   ./scripts/remote-logs.sh
   
   # 如需回滚
   ./scripts/rollback.sh
   ```

## ⚙️ 配置说明

### 服务器配置

所有脚本中的服务器配置：
- **服务器地址**: `172.16.161.250`
- **用户**: `root`
- **部署路径**: `/home/projects_manager`
- **服务端口**: `8888` (HTTP), `8443` (HTTPS)

### 修改服务器配置

如需修改服务器地址或用户，请编辑以下文件中的配置变量：
- `scripts/quick-deploy.sh`
- `scripts/create-backup.sh`
- `scripts/rollback.sh`
- `scripts/remote-logs.sh`
- `scripts/remote-monitor.sh`

```bash
# 在每个脚本中修改这些变量
REMOTE_HOST="你的服务器地址"
REMOTE_USER="你的用户名"
REMOTE_PATH="你的部署路径"
```

## 🔒 安全注意事项

1. **SSH 密钥认证**
   - 确保已配置 SSH 密钥认证
   - 避免在脚本中硬编码密码

2. **环境变量**
   - 敏感信息存储在 `.env.production` 中
   - 不要将 `.env.production` 提交到版本控制

3. **备份管理**
   - 定期清理旧备份（脚本自动保留最新10个）
   - 重要版本建议手动备份并妥善保存

## 🚨 故障处理

### 常见问题

1. **SSH 连接失败**
   ```bash
   # 检查网络连接
   ping 172.16.161.250
   
   # 检查 SSH 服务
   ssh root@172.16.161.250
   ```

2. **Docker 服务异常**
   ```bash
   # 远程重启 Docker 服务
   ssh root@172.16.161.250 'systemctl restart docker'
   ```

3. **磁盘空间不足**
   ```bash
   # 检查磁盘使用情况
   ./scripts/remote-monitor.sh
   
   # 清理 Docker 镜像和容器
   ssh root@172.16.161.250 'docker system prune -f'
   ```

### 紧急联系

如遇到无法解决的问题：
1. 立即执行回滚操作
2. 保存错误日志
3. 联系系统管理员

## 📝 最佳实践

1. **部署前检查**
   - 确保本地代码已提交
   - 运行本地测试
   - 检查 `.env.production` 配置

2. **部署时机**
   - 选择业务低峰期部署
   - 避免在重要时间节点部署

3. **部署后验证**
   - 检查关键功能
   - 监控系统指标
   - 查看错误日志

4. **备份策略**
   - 重要功能发布前必须备份
   - 定期清理旧备份
   - 重要版本离线备份

---

**快速参考**:
- 🚀 部署: `./scripts/quick-deploy.sh`
- 📦 备份: `./scripts/create-backup.sh`
- 🔄 回滚: `./scripts/rollback.sh`
- 📋 日志: `./scripts/remote-logs.sh`
- 📊 监控: `./scripts/remote-monitor.sh`