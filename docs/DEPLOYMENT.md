# 部署指南

本文档提供项目生产环境部署的详细说明，包括服务器配置、数据库设置、安全配置等。

## 🚀 部署概览

### 部署架构
```
[负载均衡器] → [Web服务器] → [应用服务器] → [数据库服务器]
     ↓              ↓              ↓              ↓
   Nginx         静态文件        Node.js      PostgreSQL
                                Express.js
```

### 推荐部署方案
- **小型部署**：单服务器部署（适合小团队）
- **中型部署**：前后端分离部署（适合中等规模）
- **大型部署**：微服务架构 + 容器化部署（适合大型企业）

## 🛠 环境要求

### 服务器要求
- **CPU**：2核心以上
- **内存**：4GB以上（推荐8GB）
- **存储**：20GB以上SSD
- **操作系统**：Ubuntu 20.04 LTS / CentOS 8 / Amazon Linux 2

### 软件要求
- **Node.js**：18.x LTS
- **PostgreSQL**：14.x 或更高版本
- **Nginx**：1.18 或更高版本
- **PM2**：进程管理器
- **SSL证书**：Let's Encrypt 或商业证书

## 📦 部署方式

### 方式一：传统部署

#### 1. 服务器准备
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装必要软件
sudo apt install -y curl wget git nginx postgresql postgresql-contrib

# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 安装PM2
sudo npm install -g pm2
```

#### 2. 数据库配置
```bash
# 启动PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# 创建数据库用户
sudo -u postgres psql
```

```sql
-- 在PostgreSQL中执行
CREATE USER pm_user WITH PASSWORD 'secure_password_here';
CREATE DATABASE projects_manager OWNER pm_user;
GRANT ALL PRIVILEGES ON DATABASE projects_manager TO pm_user;
\q
```

#### 3. 应用部署
```bash
# 创建应用目录
sudo mkdir -p /var/www/projects_manager
sudo chown $USER:$USER /var/www/projects_manager

# 克隆代码
cd /var/www/projects_manager
git clone <repository-url> .

# 安装依赖
npm ci --production

# 构建前端
npm run build
```

#### 4. 环境配置
```bash
# 创建生产环境配置
cp .env.example .env.production
```

编辑 `.env.production`：
```env
# 生产环境配置
NODE_ENV=production
PORT=3001

# 数据库连接
DATABASE_URL="postgresql://pm_user:secure_password_here@localhost:5432/projects_manager"

# JWT密钥（请使用强密钥）
JWT_SECRET="your-super-secure-jwt-secret-key-for-production"

# 前端URL
FRONTEND_URL="https://yourdomain.com"

# 日志级别
LOG_LEVEL=info
```

#### 5. 数据库迁移
```bash
# 运行数据库迁移
npx prisma migrate deploy

# 生成Prisma客户端
npx prisma generate

# 填充初始数据（可选）
npx prisma db seed
```

#### 6. PM2配置
创建 `ecosystem.config.js`：
```javascript
module.exports = {
  apps: [{
    name: 'projects-manager-api',
    script: 'api/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

启动应用：
```bash
# 创建日志目录
mkdir -p logs

# 启动应用
pm2 start ecosystem.config.js

# 保存PM2配置
pm2 save

# 设置开机自启
pm2 startup
sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u $USER --hp $HOME
```

#### 7. Nginx配置
创建 `/etc/nginx/sites-available/projects-manager`：
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL配置
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;

    # 静态文件服务
    location / {
        root /var/www/projects_manager/dist;
        try_files $uri $uri/ /index.html;
        
        # 缓存配置
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }

    # API代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;

    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private must-revalidate auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript;
}
```

启用站点：
```bash
# 启用站点
sudo ln -s /etc/nginx/sites-available/projects-manager /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx
```

#### 8. SSL证书配置
```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx

# 获取SSL证书
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 设置自动续期
sudo crontab -e
# 添加以下行
0 12 * * * /usr/bin/certbot renew --quiet
```

### 方式二：Docker部署

#### 1. Dockerfile
创建 `Dockerfile`：
```dockerfile
# 多阶段构建
FROM node:18-alpine AS builder

WORKDIR /app

# 复制package文件
COPY package*.json ./
RUN npm ci --only=production

# 复制源代码
COPY . .

# 构建前端
RUN npm run build

# 生产镜像
FROM node:18-alpine AS production

WORKDIR /app

# 安装dumb-init
RUN apk add --no-cache dumb-init

# 创建非root用户
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# 复制构建产物
COPY --from=builder --chown=nextjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nextjs:nodejs /app/api ./api
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

# 切换用户
USER nextjs

# 暴露端口
EXPOSE 3001

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# 启动应用
CMD ["dumb-init", "node", "api/server.js"]
```

#### 2. Docker Compose
创建 `docker-compose.yml`：
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://pm_user:password@db:5432/projects_manager
      - JWT_SECRET=${JWT_SECRET}
    depends_on:
      - db
    restart: unless-stopped
    volumes:
      - ./logs:/app/logs

  db:
    image: postgres:14-alpine
    environment:
      - POSTGRES_DB=projects_manager
      - POSTGRES_USER=pm_user
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init.sql:/docker-entrypoint-initdb.d/init.sql
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/ssl/certs
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

#### 3. 部署命令
```bash
# 构建和启动
docker compose up -d

# 查看日志
docker compose logs -f

# 停止服务
docker compose down

# 更新部署
docker compose pull
docker compose up -d
```

### 方式三：云平台部署

#### Vercel部署（前端）
1. 连接GitHub仓库
2. 配置构建命令：`npm run build`
3. 配置输出目录：`dist`
4. 设置环境变量

#### Railway部署（后端）
1. 连接GitHub仓库
2. 配置启动命令：`npm run server:start`
3. 添加PostgreSQL服务
4. 设置环境变量

#### AWS部署
使用AWS Elastic Beanstalk或ECS进行部署。

## 🔧 配置管理

### 环境变量管理
```bash
# 生产环境变量示例
NODE_ENV=production
PORT=3001
DATABASE_URL="postgresql://user:pass@host:5432/db"
JWT_SECRET="your-jwt-secret"
FRONTEND_URL="https://yourdomain.com"
LOG_LEVEL=info
SENTRY_DSN="your-sentry-dsn"
REDIS_URL="redis://localhost:6379"
```

### 日志配置
创建 `api/lib/logger.js`：
```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'projects-manager' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

## 🔒 安全配置

### 防火墙配置
```bash
# UFW防火墙配置
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw deny 3001  # 只允许内部访问
```

### 数据库安全
```bash
# PostgreSQL安全配置
sudo nano /etc/postgresql/14/main/postgresql.conf
```

```conf
# 只监听本地连接
listen_addresses = 'localhost'

# 启用SSL
ssl = on
ssl_cert_file = '/etc/ssl/certs/server.crt'
ssl_key_file = '/etc/ssl/private/server.key'
```

### 应用安全
- 使用强JWT密钥
- 启用HTTPS
- 配置CORS
- 输入验证
- SQL注入防护
- XSS防护

## 📊 监控和维护

### 应用监控
```bash
# PM2监控
pm2 monit

# 查看日志
pm2 logs

# 重启应用
pm2 restart all

# 查看状态
pm2 status
```

### 系统监控
```bash
# 系统资源监控
htop
iotop
netstat -tulpn

# 磁盘使用
df -h
du -sh /var/www/projects_manager

# 数据库状态
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"
```

### 备份策略
```bash
# 数据库备份脚本
#!/bin/bash
BACKUP_DIR="/var/backups/postgres"
DATE=$(date +"%Y%m%d_%H%M%S")

mkdir -p $BACKUP_DIR
pg_dump -U pm_user -h localhost projects_manager > $BACKUP_DIR/backup_$DATE.sql

# 保留最近7天的备份
find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
```

设置定时备份：
```bash
# 添加到crontab
0 2 * * * /path/to/backup_script.sh
```

### 更新部署
```bash
# 更新脚本
#!/bin/bash
cd /var/www/projects_manager

# 拉取最新代码
git pull origin main

# 安装依赖
npm ci --production

# 构建前端
npm run build

# 运行数据库迁移
npx prisma migrate deploy

# 重启应用
pm2 restart all

# 重启Nginx
sudo systemctl reload nginx
```

## 🚨 故障排除

### 常见问题

#### 应用无法启动
```bash
# 检查日志
pm2 logs
tail -f /var/log/nginx/error.log

# 检查端口占用
sudo netstat -tulpn | grep :3001

# 检查进程
ps aux | grep node
```

#### 数据库连接失败
```bash
# 检查PostgreSQL状态
sudo systemctl status postgresql

# 测试连接
psql -U pm_user -h localhost -d projects_manager

# 检查配置
sudo nano /etc/postgresql/14/main/pg_hba.conf
```

#### SSL证书问题
```bash
# 检查证书状态
sudo certbot certificates

# 手动续期
sudo certbot renew

# 测试SSL配置
ssl-cert-check -c /etc/letsencrypt/live/yourdomain.com/fullchain.pem
```

### 性能优化

#### 数据库优化
```sql
-- 创建索引
CREATE INDEX idx_projects_manager_id ON projects(manager_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_created_at ON projects(created_at);

-- 分析查询性能
EXPLAIN ANALYZE SELECT * FROM projects WHERE manager_id = 1;
```

#### 应用优化
- 启用Gzip压缩
- 配置缓存策略
- 使用CDN加速静态资源
- 数据库连接池优化

## 📋 部署检查清单

### 部署前检查
- [ ] 代码已通过所有测试
- [ ] 环境变量已正确配置
- [ ] 数据库迁移已准备
- [ ] SSL证书已配置
- [ ] 备份策略已设置
- [ ] 监控已配置

### 部署后验证
- [ ] 应用正常启动
- [ ] 数据库连接正常
- [ ] API接口响应正常
- [ ] 前端页面加载正常
- [ ] SSL证书有效
- [ ] 日志记录正常
- [ ] 监控数据正常

## 📞 技术支持

如果在部署过程中遇到问题，请：
1. 查看相关日志文件
2. 检查配置文件
3. 参考故障排除指南
4. 联系技术支持团队

---

**注意**：生产环境部署涉及安全敏感信息，请确保：
- 使用强密码和密钥
- 定期更新系统和依赖
- 监控安全漏洞
- 备份重要数据