# 快速数据导入指南

从Docker PostgreSQL开发环境导入数据到生产环境的快速指南。

## 🚀 快速开始

### 方法一：使用自动化脚本（推荐）

```bash
# 进入项目目录
cd /opt/projects_manager

# 从开发环境直接导入（需要SSH访问）
./scripts/import-from-dev.sh --dev-host 192.168.1.100 --dev-container dev_postgres_container --dev-user postgres --dev-db projects_manager

# 或使用已有的备份文件
./scripts/import-from-dev.sh -f /path/to/backup.sql.gz
```

### 方法二：手动导入

#### 1. 从开发环境导出数据

在开发环境服务器上：

```bash
# 查看PostgreSQL容器
docker ps | grep postgres

# 导出数据
docker exec <postgres_container> pg_dump -U <username> -d <database> > dev_export.sql

# 压缩备份
gzip dev_export.sql
```

#### 2. 传输到生产环境

```bash
# 传输文件
scp dev_export.sql.gz root@172.16.161.250:/opt/projects_manager/backups/
```

#### 3. 在生产环境导入

```bash
# 备份当前数据
./scripts/backup-db.sh

# 导入新数据
./scripts/restore-db.sh dev_export.sql.gz
```

## 📋 重要检查清单

### 导入前检查
- [ ] 确认开发环境数据库版本与生产环境兼容
- [ ] 备份当前生产环境数据
- [ ] 确保有足够的磁盘空间
- [ ] 验证网络连接和权限

### 导入后验证
- [ ] 检查数据库连接正常
- [ ] 验证用户和项目数据完整
- [ ] 测试登录功能
- [ ] 检查API服务状态
- [ ] 验证Web界面访问

## 🔧 常用命令

```bash
# 查看脚本帮助
./scripts/import-from-dev.sh --help

# 检查生产环境服务状态
docker compose -f docker-compose.prod.yml ps

# 查看数据库数据统计
docker exec projects_manager_db psql -U postgres -d projects_manager -c "SELECT 'users' as table_name, count(*) FROM \"User\" UNION SELECT 'projects', count(*) FROM \"Project\";"

# 检查API健康状态
curl -f http://localhost:3000/api/health

# 查看应用日志
docker compose -f docker-compose.prod.yml logs -f app
```

## ⚠️ 注意事项

1. **数据备份**：导入前务必备份当前生产数据
2. **服务停机**：导入过程中应用服务会短暂停止
3. **数据兼容性**：确保开发环境和生产环境使用相同的数据库版本
4. **权限处理**：可能需要清理开发环境的测试数据
5. **回滚准备**：保留备份文件以便必要时回滚

## 🆘 故障排除

### 常见问题

**问题：容器连接失败**
```bash
# 检查容器状态
docker ps
# 重启服务
docker compose -f docker-compose.prod.yml restart
```

**问题：权限错误**
```bash
# 检查文件权限
ls -la backups/
# 修复权限
chmod 644 backups/*.sql.gz
```

**问题：磁盘空间不足**
```bash
# 检查磁盘空间
df -h
# 清理旧备份
find backups/ -name "*.sql.gz" -mtime +7 -delete
```

### 回滚操作

如果导入后出现问题：

```bash
# 使用安全备份回滚
./scripts/restore-db.sh production_backup_before_import_*.sql.gz

# 重启服务
docker compose -f docker-compose.prod.yml restart
```

## 📞 获取帮助

- 查看详细文档：`docs/DATA_IMPORT_FROM_DEV.md`
- 脚本帮助：`./scripts/import-from-dev.sh --help`
- 检查日志：`docker compose -f docker-compose.prod.yml logs`

---

**提示**：首次使用建议先在测试环境验证整个流程，确保熟悉操作步骤后再在生产环境执行。