# 项目管理台账系统 - 部署检查清单

## 最新更新验证 (2025-01-28)

### ✅ 团队分工功能修复验证
- [ ] 项目详情页面团队分工标签页正常显示
- [ ] 编辑项目时团队成员选择功能正常
- [ ] 浏览器开发者工具中无异常重复div元素
- [ ] 团队成员数据正确保存和加载
- [ ] Form.List组件渲染正常，无多余空白字段

## 环境一致性检查

### ✅ 数据库配置
- [x] 本地开发环境已从 SQLite 迁移到 PostgreSQL
- [x] Prisma schema 配置为 PostgreSQL 提供商
- [x] 环境变量 DATABASE_URL 正确配置
- [x] 数据库迁移文件已更新为 PostgreSQL 兼容

### ✅ 环境变量配置

#### 本地开发环境 (.env)
```bash
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/projects_manager?schema=public"

# JWT Secret
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV=development
```

#### 生产环境 (.env.production)
```bash
# Database
DATABASE_URL="postgresql://projects_manager:your_secure_password@localhost:5432/projects_manager?schema=public"

# JWT Secret
JWT_SECRET="your-production-jwt-secret-key"
JWT_EXPIRES_IN="7d"

# Server
PORT=3001
NODE_ENV=production
```

### ✅ Docker 配置

#### 本地开发 (docker-compose.yml)
- [x] PostgreSQL 14 镜像
- [x] 端口映射: 5432:5432
- [x] 环境变量配置正确
- [x] 数据卷持久化

#### 生产环境 (docker-compose.prod.yml)
- [x] 与开发环境使用相同的 PostgreSQL 版本
- [x] 生产级别的环境变量配置
- [x] 数据卷和网络配置

## 部署前检查清单

### 1. 代码准备
- [ ] 确保所有代码已提交到版本控制
- [ ] 运行本地测试确保功能正常
- [ ] 检查依赖包版本兼容性

### 2. 环境变量
- [ ] 创建生产环境 .env.production 文件
- [ ] 设置安全的 JWT_SECRET
- [ ] 配置正确的数据库连接字符串
- [ ] 确认所有必需的环境变量都已设置

### 3. 数据库准备
- [ ] 确保生产服务器上 PostgreSQL 服务正常运行
- [ ] 验证数据库连接权限
- [ ] 运行数据库迁移: `npx prisma migrate deploy`
- [ ] 如需要，运行种子数据: `npx prisma db seed`

### 4. Docker 环境
- [ ] 确保生产服务器上 Docker 已安装并运行
- [ ] 验证 Docker Compose 配置文件
- [ ] 检查端口占用情况

### 5. 文件传输
- [ ] 将项目文件传输到生产服务器
- [ ] 确保文件权限正确
- [ ] 验证 .env.production 文件存在且配置正确

## 部署步骤

### 1. 启动数据库服务
```bash
# 在生产服务器上
cd /opt/projects-manager
docker compose -f docker-compose.prod.yml up -d
```

### 2. 安装依赖
```bash
npm install --production
```

### 3. 运行数据库迁移
```bash
npx prisma migrate deploy
```

### 4. 构建应用
```bash
npm run build
```

### 5. 启动应用
```bash
# 使用 PM2 或其他进程管理器
pm2 start ecosystem.config.js

# 或直接启动
NODE_ENV=production npm start
```

## 部署后验证

### 1. 服务状态检查
- [ ] 验证 PostgreSQL 容器运行状态
- [ ] 检查应用进程状态
- [ ] 确认端口监听正常

### 2. 数据库连接测试
```bash
# 运行数据库连接测试
node check-db.cjs
```

### 3. API 功能测试
- [ ] 测试用户登录功能
- [ ] 测试项目 CRUD 操作
- [ ] 验证权限控制

### 4. 前端功能测试
- [ ] 访问应用首页
- [ ] 测试用户登录流程
- [ ] 验证项目管理功能

## 常见问题排查

### 数据库连接问题
1. 检查 PostgreSQL 容器状态: `docker ps`
2. 查看容器日志: `docker logs projects_manager_db`
3. 验证环境变量: `echo $DATABASE_URL`
4. 测试数据库连接: `node check-db.cjs`

### 应用启动问题
1. 检查环境变量配置
2. 验证依赖包安装: `npm list`
3. 查看应用日志
4. 确认端口未被占用: `lsof -i :3001`

### 权限问题
1. 检查文件权限: `ls -la`
2. 确认用户权限
3. 验证数据库用户权限

## 回滚计划

如果部署失败，按以下步骤回滚：

1. 停止新版本应用
2. 恢复数据库备份（如有）
3. 启动之前的稳定版本
4. 验证服务恢复正常

## 监控和维护

### 日志监控
- 应用日志位置
- 数据库日志监控
- 错误日志告警

### 性能监控
- 数据库性能指标
- 应用响应时间
- 资源使用情况

### 备份策略
- 数据库定期备份
- 代码版本管理
- 配置文件备份

---

**注意**: 在生产环境部署前，建议先在测试环境完整验证所有功能。