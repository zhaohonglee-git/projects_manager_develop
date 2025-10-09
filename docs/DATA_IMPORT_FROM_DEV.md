# 从开发环境导入数据指南

本指南详细说明如何从基于Docker部署的PostgreSQL开发环境导入数据到当前生产环境。

## 📋 前提条件

- 开发环境运行在Docker中的PostgreSQL数据库
- 当前生产环境已正确配置并运行
- 具备SSH访问开发环境服务器的权限
- 了解开发环境的数据库连接信息

## 🔍 第一步：了解开发环境配置

### 1.1 确认开发环境数据库信息

在开发环境服务器上执行以下命令：

```bash
# 查看运行中的PostgreSQL容器
docker ps | grep postgres

# 查看容器详细信息
docker inspect <postgres_container_name>

# 查看环境变量配置
docker exec <postgres_container_name> env | grep POSTGRES
```

### 1.2 获取数据库连接参数

通常需要确认以下信息：
- 数据库名称 (POSTGRES_DB)
- 用户名 (POSTGRES_USER)
- 密码 (POSTGRES_PASSWORD)
- 容器名称或ID
- 端口映射情况

## 💾 第二步：从开发环境导出数据

### 2.1 创建数据备份

在开发环境服务器上执行：

```bash
# 方法1：直接从容器导出
docker exec <postgres_container_name> pg_dump -U <username> -d <database_name> > dev_data_export_$(date +%Y%m%d_%H%M%S).sql

# 方法2：使用容器内部命令
docker exec -it <postgres_container_name> bash
pg_dump -U <username> -d <database_name> > /tmp/dev_export.sql
exit
docker cp <postgres_container_name>:/tmp/dev_export.sql ./dev_data_export_$(date +%Y%m%d_%H%M%S).sql

# 压缩备份文件（推荐）
gzip dev_data_export_*.sql
```

### 2.2 验证备份文件

```bash
# 检查备份文件大小和内容
ls -lh dev_data_export_*.sql.gz
zcat dev_data_export_*.sql.gz | head -20
```

## 📤 第三步：传输数据到生产环境

### 3.1 使用SCP传输

```bash
# 从开发环境传输到生产环境
scp dev_data_export_*.sql.gz root@172.16.161.250:/opt/projects_manager/backups/

# 或者先传输到本地，再上传到生产环境
scp dev_data_export_*.sql.gz local_machine:/tmp/
scp /tmp/dev_data_export_*.sql.gz root@172.16.161.250:/opt/projects_manager/backups/
```

### 3.2 使用rsync传输（推荐）

```bash
# 更可靠的传输方式
rsync -avz --progress dev_data_export_*.sql.gz root@172.16.161.250:/opt/projects_manager/backups/
```

## 🔄 第四步：在生产环境导入数据

### 4.1 备份当前生产数据（重要！）

```bash
# 进入生产环境项目目录
cd /opt/projects_manager

# 创建当前数据备份
./scripts/backup-db.sh

# 验证备份成功
ls -la backups/local_backup_*.sql.gz
```

### 4.2 停止应用服务

```bash
# 停止应用服务（保持数据库运行）
docker compose -f docker-compose.prod.yml stop app nginx

# 确认只有数据库和Redis在运行
docker ps
```

### 4.3 导入开发环境数据

#### 方法1：使用现有恢复脚本（推荐）

```bash
# 将开发环境备份文件重命名为标准格式
mv backups/dev_data_export_*.sql.gz backups/projects_manager_backup_$(date +%Y%m%d_%H%M%S).sql.gz

# 使用恢复脚本
./scripts/restore-db.sh projects_manager_backup_*.sql.gz
```

#### 方法2：手动导入

```bash
# 进入数据库容器
docker exec -it projects_manager_db bash

# 在容器内执行以下命令：
# 终止现有连接
psql -U postgres -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'projects_manager' AND pid <> pg_backend_pid();"

# 删除现有数据库
psql -U postgres -d postgres -c "DROP DATABASE IF EXISTS projects_manager;"

# 创建新数据库
psql -U postgres -d postgres -c "CREATE DATABASE projects_manager;"

# 退出容器
exit

# 导入数据
zcat backups/dev_data_export_*.sql.gz | docker exec -i projects_manager_db psql -U postgres -d projects_manager
```

### 4.4 验证数据导入

```bash
# 检查数据库连接
docker exec projects_manager_db psql -U postgres -d projects_manager -c "\dt"

# 检查关键表的数据量
docker exec projects_manager_db psql -U postgres -d projects_manager -c "SELECT 'users' as table_name, count(*) as count FROM \"User\" UNION SELECT 'projects', count(*) FROM \"Project\";"

# 检查最新数据的时间戳
docker exec projects_manager_db psql -U postgres -d projects_manager -c "SELECT MAX(\"updatedAt\") as latest_update FROM \"Project\";"
```

## 🚀 第五步：重启服务并验证

### 5.1 重启所有服务

```bash
# 重启所有服务
docker compose -f docker-compose.prod.yml up -d

# 检查服务状态
docker compose -f docker-compose.prod.yml ps

# 查看应用日志
docker compose -f docker-compose.prod.yml logs -f app
```

### 5.2 功能验证

```bash
# 检查API健康状态
curl -f http://localhost:3000/api/health

# 检查Web界面
curl -I http://localhost:8888
```

### 5.3 登录验证

- 访问 http://your-server:8888
- 使用开发环境的用户账号登录
- 验证项目数据是否正确显示
- 检查各项功能是否正常

## ⚠️ 注意事项和最佳实践

### 数据兼容性检查

1. **数据库版本兼容性**
   - 确保开发环境和生产环境使用相同或兼容的PostgreSQL版本
   - 当前生产环境使用：PostgreSQL 15-alpine

2. **应用版本兼容性**
   - 确保应用代码版本与数据结构匹配
   - 检查是否有未应用的数据库迁移

3. **环境差异处理**
   - 检查开发环境特有的测试数据
   - 验证生产环境特定的配置项

### 安全考虑

1. **敏感数据处理**
   ```bash
   # 清理开发环境的测试邮箱和密码
   docker exec projects_manager_db psql -U postgres -d projects_manager -c "
   UPDATE \"User\" SET email = CONCAT('user', id, '@example.com') 
   WHERE email LIKE '%test%' OR email LIKE '%dev%';
   "
   ```

2. **权限重置**
   ```bash
   # 重置管理员密码（如需要）
   docker exec projects_manager_db psql -U postgres -d projects_manager -c "
   UPDATE \"User\" SET password = '\$hashed_password\$' WHERE role = 'ADMIN';
   "
   ```

### 回滚计划

如果导入后发现问题，可以快速回滚：

```bash
# 停止服务
docker compose -f docker-compose.prod.yml stop app nginx

# 恢复之前的备份
./scripts/restore-db.sh local_backup_*.sql.gz

# 重启服务
docker compose -f docker-compose.prod.yml up -d
```

## 🔧 故障排除

### 常见问题

1. **权限错误**
   ```bash
   # 检查文件权限
   ls -la backups/
   chmod 644 backups/*.sql.gz
   ```

2. **容器连接问题**
   ```bash
   # 检查容器网络
   docker network ls
   docker network inspect projects_manager_projects_network
   ```

3. **磁盘空间不足**
   ```bash
   # 检查磁盘空间
   df -h
   # 清理旧备份
   find backups/ -name "*.sql.gz" -mtime +7 -delete
   ```

4. **数据库连接超时**
   ```bash
   # 增加连接超时时间
   docker exec projects_manager_db psql -U postgres -d postgres -c "ALTER SYSTEM SET statement_timeout = '300s';"
   docker exec projects_manager_db psql -U postgres -d postgres -c "SELECT pg_reload_conf();"
   ```

## 📊 数据验证清单

导入完成后，请验证以下项目：

- [ ] 用户数据完整性（用户数量、角色分配）
- [ ] 项目数据完整性（项目数量、状态、关联关系）
- [ ] 时间戳数据正确性
- [ ] 文件上传功能正常
- [ ] 用户登录功能正常
- [ ] 项目管理功能正常
- [ ] 数据统计功能正常

## 📞 技术支持

如果在导入过程中遇到问题，请：

1. 查看详细的错误日志
2. 检查数据库和应用日志
3. 确保备份文件完整性
4. 验证网络连接和权限设置

---

**重要提醒**：在执行任何数据导入操作之前，请务必创建完整的生产环境备份，以确保可以在出现问题时快速恢复。