# 项目管理系统部署指南

本指南将帮助您将项目管理系统部署到 CentOS 服务器上。

## 更新日志

### 2025-01-28 - 团队分工功能修复
- **问题**: 团队分工页面出现大量重复div元素
- **原因**: 数据库中团队数据存储为JSON字符串，前端未正确解析
- **修复**: 
  - 在ProjectForm组件中添加JSON字符串解析逻辑
  - 在ProjectDetail组件中修复团队数据显示和编辑
  - 添加类型检查和容错处理
- **影响**: 提升用户体验，消除浏览器异常显示
- **部署建议**: 重新构建前端镜像以应用修复

## 系统要求

### 最低配置
- **操作系统**: CentOS 7/8 或 RHEL 7/8
- **内存**: 2GB RAM (推荐 4GB+)
- **存储**: 20GB 可用空间 (推荐 50GB+)
- **CPU**: 2 核心 (推荐 4 核心+)
- **网络**: 稳定的互联网连接

### 推荐配置
- **内存**: 8GB RAM
- **存储**: 100GB SSD
- **CPU**: 4 核心
- **带宽**: 10Mbps+

## 部署方式

### 方式一：自动部署 (推荐)

#### 本地部署

使用提供的部署脚本可以自动完成大部分部署工作：

```bash
# 给脚本添加执行权限
chmod +x scripts/deploy.sh

# 运行部署脚本
./scripts/deploy.sh
```

#### 远程部署

如果需要部署到远程服务器，使用远程部署脚本：

```bash
# 给脚本添加执行权限
chmod +x scripts/remote-deploy.sh

# 运行远程部署脚本
./scripts/remote-deploy.sh
```

**注意：** 远程部署脚本默认配置为 `root@172.16.161.250`，如需修改服务器地址，请编辑脚本中的 `REMOTE_HOST` 和 `REMOTE_USER` 变量。

脚本将自动：
- 检查本地和远程环境
- 测试 SSH 连接
- 在远程服务器安装依赖
- 同步项目文件
- 配置防火墙
- 生成环境配置
- 部署应用
- 等待服务启动

#### 手动上传方式

如果无法使用远程部署脚本，可以手动上传：

1. **上传项目文件到服务器**
   ```bash
   # 在本地打包项目
   tar -czf projects-manager.tar.gz --exclude=node_modules --exclude=dist --exclude=.git .
   
   # 上传到服务器
   scp projects-manager.tar.gz user@your-server:/tmp/
   ```

2. **在服务器上解压并运行部署脚本**
   ```bash
   # 登录服务器
   ssh user@your-server
   
   # 解压项目
   cd /tmp
   tar -xzf projects-manager.tar.gz
   cd projects-manager
   
   # 运行部署脚本
   chmod +x scripts/deploy.sh
   ./scripts/deploy.sh
   ```

3. **配置环境变量**
   ```bash
   # 编辑环境配置文件
   sudo vi /opt/projects-manager/.env.production
   
   # 修改以下配置项：
   # DOMAIN=your-domain.com
   # SSL_EMAIL=your-email@example.com
   ```

4. **重启服务**
   ```bash
   cd /opt/projects-manager
   docker compose -f docker-compose.prod.yml restart
   ```

### 方式二：手动部署

#### 1. 安装 Docker 和 Docker Compose

```bash
# 更新系统
sudo yum update -y

# 安装必要工具
sudo yum install -y yum-utils device-mapper-persistent-data lvm2 curl

# 添加 Docker 仓库
sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo

# 安装 Docker
sudo yum install -y docker-ce docker-ce-cli containerd.io

# 启动 Docker
sudo systemctl start docker
sudo systemctl enable docker

# 添加用户到 docker 组
sudo usermod -aG docker $USER

# 安装 Docker Compose
# CentOS Stream 9 使用 docker compose plugin
sudo dnf install docker-compose-plugin
# 验证安装
docker compose version
```

#### 2. 配置防火墙

```bash
# 如果使用 firewalld
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload

# 如果使用 iptables
sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT
sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
sudo service iptables save
```

#### 3. 创建项目目录

```bash
# 创建项目目录
sudo mkdir -p /opt/projects-manager
sudo chown $USER:$USER /opt/projects-manager

# 创建子目录
cd /opt/projects-manager
mkdir -p {uploads,logs,backups,ssl,nginx/conf.d}
```

#### 4. 上传项目文件

```bash
# 在本地构建项目
npm run build

# 上传必要文件到服务器
scp -r dist/ user@your-server:/opt/projects-manager/
scp -r api/ user@your-server:/opt/projects-manager/
scp -r prisma/ user@your-server:/opt/projects-manager/
scp package*.json user@your-server:/opt/projects-manager/
scp Dockerfile user@your-server:/opt/projects-manager/
scp docker-compose.prod.yml user@your-server:/opt/projects-manager/
scp -r scripts/ user@your-server:/opt/projects-manager/
scp -r nginx/ user@your-server:/opt/projects-manager/
```

#### 5. 配置环境变量

```bash
# 复制环境配置模板
cp .env.production.example .env.production

# 编辑配置文件
vi .env.production
```

配置示例：
```env
NODE_ENV=production
PORT=3000

# 数据库配置
POSTGRES_DB=projects_manager
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password
DATABASE_URL=postgresql://postgres:your_secure_password@postgres:5432/projects_manager

# Redis 配置
REDIS_PASSWORD=your_redis_password
REDIS_URL=redis://:your_redis_password@redis:6379

# JWT 密钥
JWT_SECRET=your_very_secure_jwt_secret_key_at_least_32_characters

# 域名配置
DOMAIN=your-domain.com
SSL_EMAIL=your-email@example.com
```

#### 6. 启动服务

```bash
# 构建并启动服务
docker compose -f docker-compose.prod.yml up -d --build

# 查看服务状态
docker compose -f docker-compose.prod.yml ps

# 查看日志
docker compose -f docker-compose.prod.yml logs -f
```

## SSL 证书配置

### 使用 Let's Encrypt (推荐)

1. **安装 Certbot**
   ```bash
   sudo yum install -y epel-release
   sudo yum install -y certbot
   ```

2. **获取证书**
   ```bash
   # 停止 Nginx
   docker compose -f docker-compose.prod.yml stop nginx
   
   # 获取证书
   sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com
   
   # 复制证书到项目目录
   sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem /opt/projects-manager/ssl/
   sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem /opt/projects-manager/ssl/
   sudo chown $USER:$USER /opt/projects-manager/ssl/*
   ```

3. **更新 Nginx 配置**
   ```bash
   # 编辑 Nginx 配置
   vi nginx/conf.d/default.conf
   
   # 将 your-domain.com 替换为实际域名
   sed -i 's/your-domain.com/actual-domain.com/g' nginx/conf.d/default.conf
   ```

4. **重启服务**
   ```bash
   docker compose -f docker-compose.prod.yml restart nginx
   ```

5. **设置自动续期**
   ```bash
   # 添加到 crontab
   echo "0 12 * * * /usr/bin/certbot renew --quiet && docker compose -f /opt/projects-manager/docker-compose.prod.yml restart nginx" | sudo crontab -
   ```

## 域名配置

1. **DNS 设置**
   - 将域名的 A 记录指向服务器 IP
   - 可选：添加 www 子域名的 CNAME 记录

2. **验证域名解析**
   ```bash
   nslookup your-domain.com
   ```

## 数据备份

### 自动备份脚本

创建备份脚本：
```bash
vi /opt/projects-manager/scripts/backup.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/opt/projects-manager/backups"
DATE=$(date +%Y%m%d_%H%M%S)

# 备份数据库
docker exec projects_manager_db pg_dump -U postgres projects_manager > "$BACKUP_DIR/db_backup_$DATE.sql"

# 备份上传文件
tar -czf "$BACKUP_DIR/uploads_backup_$DATE.tar.gz" -C /opt/projects-manager uploads/

# 清理旧备份 (保留30天)
find $BACKUP_DIR -name "*backup*" -mtime +30 -delete

echo "备份完成: $DATE"
```

设置定时备份：
```bash
# 添加到 crontab (每天凌晨2点备份)
echo "0 2 * * * /opt/projects-manager/scripts/backup.sh" | crontab -
```

## 常用管理命令

### 本地服务器管理

#### 查看服务状态
```bash
docker compose -f docker-compose.prod.yml ps
```

#### 查看日志
```bash
# 查看所有服务日志
docker compose -f docker-compose.prod.yml logs -f

# 查看特定服务日志
docker compose -f docker-compose.prod.yml logs -f app
```

#### 重启服务
```bash
# 重启所有服务
docker compose -f docker-compose.prod.yml restart

# 重启特定服务
docker compose -f docker-compose.prod.yml restart app
```

#### 停止服务
```bash
docker compose -f docker-compose.prod.yml down
```

#### 启动服务
```bash
docker compose -f docker-compose.prod.yml up -d
```

#### 更新应用
```bash
# 拉取最新代码
git pull

# 重新构建并启动
docker compose -f docker-compose.prod.yml up -d --build
```

#### 系统维护
```bash
# 查看资源使用情况
docker stats

# 清理未使用的镜像
docker system prune -a
```

### 远程服务器管理

项目提供了便捷的远程管理脚本：

#### 查看远程日志
```bash
# 查看所有服务日志
./scripts/remote-logs.sh

# 实时跟踪应用日志
./scripts/remote-logs.sh -f app

# 查看最近50行数据库日志
./scripts/remote-logs.sh -t 50 postgres

# 查看最近1小时的日志
./scripts/remote-logs.sh -s 1h
```

#### 远程备份管理
```bash
# 执行远程备份
./scripts/remote-backup.sh

# 执行备份并下载到本地
./scripts/remote-backup.sh -d

# 列出远程备份文件
./scripts/remote-backup.sh list

# 下载最新备份到本地
./scripts/remote-backup.sh download

# 清理远程旧备份，保留最近5个
./scripts/remote-backup.sh cleanup -k 5
```

#### 远程监控
```bash
# 生成完整监控报告
./scripts/remote-monitor.sh

# 持续监控系统资源
./scripts/remote-monitor.sh -w system

# 应用健康检查
./scripts/remote-monitor.sh health

# 监控并保存报告到文件
./scripts/remote-monitor.sh -o monitor-report.txt
```

#### 直接SSH管理
```bash
# 连接到远程服务器
ssh root@172.16.161.250

# 查看远程服务状态
ssh root@172.16.161.250 'cd /opt/projects-manager && docker compose -f docker-compose.prod.yml ps'

# 查看远程日志
ssh root@172.16.161.250 'cd /opt/projects-manager && docker compose -f docker-compose.prod.yml logs -f'
```

## 监控和维护

### 系统监控

1. **资源监控**
   ```bash
   # 查看系统资源
   htop
   df -h
   free -h
   
   # 查看 Docker 资源使用
   docker stats
   ```

2. **日志监控**
   ```bash
   # 应用日志
   tail -f /opt/projects-manager/logs/app.log
   
   # Nginx 日志
   tail -f /opt/projects-manager/logs/nginx/access.log
   tail -f /opt/projects-manager/logs/nginx/error.log
   ```

### 性能优化

1. **数据库优化**
   - 定期执行 `VACUUM` 和 `ANALYZE`
   - 监控慢查询
   - 适当调整 PostgreSQL 配置

2. **缓存优化**
   - 启用 Redis 缓存
   - 配置 Nginx 静态文件缓存
   - 使用 CDN 加速静态资源

## 故障排除

### 常见问题

1. **服务无法启动**
   ```bash
   # 检查日志
   docker compose -f docker-compose.prod.yml logs
   
   # 检查端口占用
   netstat -tlnp | grep :3000
   
   # 检查磁盘空间
   df -h
   ```

2. **数据库连接失败**
   ```bash
   # 检查数据库状态
   docker compose -f docker-compose.prod.yml exec postgres pg_isready
   
   # 检查环境变量
   docker compose -f docker-compose.prod.yml config
   ```

3. **SSL 证书问题**
   ```bash
   # 检查证书有效期
   openssl x509 -in /opt/projects-manager/ssl/fullchain.pem -text -noout
   
   # 测试 SSL 配置
   openssl s_client -connect your-domain.com:443
   ```

### 应急恢复

1. **从备份恢复数据库**
   ```bash
   # 停止应用
   docker compose -f docker-compose.prod.yml stop app
   
   # 恢复数据库
   docker exec -i projects_manager_db psql -U postgres projects_manager < backup_file.sql
   
   # 重启应用
   docker compose -f docker-compose.prod.yml start app
   ```

2. **回滚到上一个版本**
   ```bash
   # 拉取上一个镜像版本
   docker pull your-registry/projects-manager:previous-tag
   
   # 更新 docker-compose.yml 中的镜像标签
# 然后重新部署
docker compose -f docker-compose.prod.yml up -d
   ```

## 安全建议

1. **系统安全**
   - 定期更新系统和软件包
   - 配置防火墙规则
   - 禁用不必要的服务
   - 使用强密码和密钥认证

2. **应用安全**
   - 定期更新依赖包
   - 配置 HTTPS
   - 设置安全头
   - 限制文件上传大小和类型

3. **数据安全**
   - 定期备份数据
   - 加密敏感数据
   - 限制数据库访问权限
   - 监控异常访问

## 联系支持

如果在部署过程中遇到问题，请：

1. 检查本文档的故障排除部分
2. 查看应用日志获取详细错误信息
3. 确保系统满足最低要求
4. 联系技术支持团队

---

**注意**: 请在生产环境部署前，先在测试环境验证所有配置和功能。