# 手动部署指南

这是一个简化的手动部署指南，帮助你一步一步将项目管理系统部署到远程服务器。

## 最新更新 (2025-01-28)

### 系统配置信息

**远程服务器配置：**
- 系统：CentOS Stream 9
- 地址：root@172.16.161.250
- 密码：123456
- Docker 环境：已安装 docker 和 docker compose
- Docker Compose 命令：`docker compose`（非 docker-compose）

**重要数据备份：**
- 最新备份文件：`projects_manager_backup_20250901_100306.sql`
- 文件大小：60697 字节
- ⚠️ **重要提醒**：此文件包含大量用户数据，严禁修改和删除

**生产环境配置：**
- 前端访问端口：8888
- 访问地址：`http://172.16.161.250:8888/login`
- 跨域设置：允许所有来源（无限制）
- 数据库方案：不使用 Supabase，采用 PostgreSQL + Prisma

### 部署注意事项

1. **端口配置**：确保 Nginx 配置监听 8888 端口
2. **CORS 配置**：生产环境允许所有跨域请求
3. **数据安全**：备份文件为关键数据，需妥善保护
4. **Docker 命令**：使用 `docker compose` 而非 `docker-compose`

**修复内容**: 团队分工页面重复div元素问题
- 修复了团队数据JSON字符串解析逻辑
- 解决了Form.List组件渲染异常导致的重复条目问题
- 改进了团队成员显示和编辑功能的稳定性

**影响**: 此修复提升了用户体验，消除了浏览器开发者工具中显示的异常重复元素。

## 服务器信息

- **服务器地址**: root@172.16.161.250
- **系统**: CentOS Stream 9
- **密码**: 123456
- **Docker**: 已安装
- **Docker Compose**: 已安装（使用 `docker compose` 命令）

## 前提条件

- 你已经有另一个终端SSH连接到远程服务器
- 本地项目文件完整
- 远程服务器已安装 Docker 和 Docker Compose

## 部署步骤

### 第一步：验证服务器环境

在你的SSH终端（连接到 `root@172.16.161.250`）中执行：

```bash
# 验证Docker安装
docker --version

# 验证Docker Compose安装
docker compose version

# 确保Docker服务运行
systemctl status docker

# 如果Docker未启动，执行：
systemctl start docker
systemctl enable docker
```

### 第二步：创建项目目录

```bash
# 创建项目目录
mkdir -p /opt/projects-manager
cd /opt/projects-manager

# 创建必要的子目录
mkdir -p data/postgres data/redis logs backups
```

### 第三步：传输项目文件

在你的**本地终端**（macOS）中执行：

```bash
# 方法1：使用rsync（推荐）
rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' --exclude 'build' . root@172.16.161.250:/opt/projects-manager/

# 方法2：使用scp（如果rsync不可用）
scp -r . root@172.16.161.250:/opt/projects-manager/
```

**注意**: 如果你已经传输过文件但遇到构建错误，请重新传输更新后的文件：

```bash
# 传输更新后的 Dockerfile 和环境配置
rsync -avz Dockerfile root@172.16.161.250:/opt/projects-manager/
rsync -avz .env.production root@172.16.161.250:/opt/projects-manager/
rsync -avz src/ root@172.16.161.250:/opt/projects-manager/src/
```

### 第四步：在远程服务器上配置环境

在**SSH终端**中执行：

```bash
cd /opt/projects-manager

# 检查环境配置文件是否存在
ls -la .env.production

# 如果不存在，复制示例文件
if [ ! -f .env.production ]; then
    cp .env.production.example .env.production
    echo "已创建 .env.production 文件"
else
    echo ".env.production 文件已存在"
fi

# 查看当前配置
cat .env.production
```

**重要**: 如果你从本地传输了 `.env.production` 文件，它已经包含了必要的配置。如果需要修改，可以使用：

```bash
# 编辑环境配置（可选）
nano .env.production
```

### 第五步：构建和启动服务

```bash
# 构建Docker镜像
docker compose -f docker-compose.prod.yml build

# 启动所有服务
docker compose -f docker-compose.prod.yml up -d

# 查看服务状态
docker compose -f docker-compose.prod.yml ps
```

### 第六步：等待服务启动

```bash
# 查看应用日志
docker compose -f docker-compose.prod.yml logs -f app

# 等待看到类似这样的日志：
# "Server running on port 3000"
# "Database connected successfully"
```

### 第七步：配置防火墙（CentOS Stream 9）

```bash
# 检查防火墙状态
systemctl status firewalld

# 开放80端口（HTTP）
firewall-cmd --permanent --add-port=80/tcp
firewall-cmd --reload

# 验证端口开放
firewall-cmd --list-ports
```

### 第八步：验证部署

```bash
# 检查服务状态
docker compose -f docker-compose.prod.yml ps

# 测试应用响应
curl http://localhost

# 查看所有容器
docker ps
```

## 访问应用

部署成功后，你可以通过以下地址访问应用：

- **应用地址**: http://172.16.161.250
- **默认管理员账号**: admin
- **默认密码**: admin123

## 常用管理命令

```bash
# 查看服务状态
docker compose -f docker-compose.prod.yml ps

# 查看日志
docker compose -f docker-compose.prod.yml logs -f

# 重启服务
docker compose -f docker-compose.prod.yml restart

# 停止服务
docker compose -f docker-compose.prod.yml down

# 更新应用（重新部署）
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

## 故障排除

### 1. 构建错误：vite: not found

如果遇到 "sh: vite: not found" 错误，说明 Dockerfile 中使用了 `--only=production` 参数，跳过了开发依赖。

**解决方案**：

1. 在本地更新 Dockerfile（已修复）
2. 重新传输文件到服务器：

```bash
# 在本地终端执行
rsync -avz Dockerfile root@172.16.161.250:/opt/projects-manager/
```

3. 在服务器上重新构建：

```bash
# 在SSH终端执行
cd /opt/projects-manager
docker compose -f docker-compose.prod.yml build --no-cache
```

### 2. 环境变量警告

如果看到 `POSTGRES_PASSWORD` 或 `REDIS_PASSWORD` 未设置的警告：

```bash
# 确保 .env.production 文件存在且包含必要配置
cat .env.production | grep -E "POSTGRES_PASSWORD|REDIS_PASSWORD"
```

### 3. 如果服务启动失败：

```bash
# 查看详细日志
docker compose -f docker-compose.prod.yml logs

# 查看特定服务日志
docker compose -f docker-compose.prod.yml logs app
docker compose -f docker-compose.prod.yml logs postgres
docker compose -f docker-compose.prod.yml logs redis
```

### 如果端口被占用：

```bash
# 查看端口占用
netstat -tlnp | grep :80

# 停止占用端口的服务
systemctl stop httpd  # 如果是Apache
systemctl stop nginx   # 如果是Nginx
```

### 如果Docker命令权限不足：

```bash
# 将用户添加到docker组（然后重新登录）
usermod -aG docker $USER
```

## 下一步

部署成功后，你可以：

1. **配置域名**: 将域名指向服务器IP
2. **设置SSL**: 使用Let's Encrypt配置HTTPS
3. **配置备份**: 设置定期数据备份
4. **监控设置**: 配置系统监控

## 需要帮助？

如果在部署过程中遇到问题，请：

1. 检查错误日志
2. 确认所有前提条件已满足
3. 验证网络连接和防火墙设置
4. 联系技术支持

---

**提示**: 这个指南专门针对 CentOS Stream 9 系统进行了优化，使用 `docker compose` 命令（而非旧版的 `docker-compose`）。