#!/bin/bash
set -e

# 检查参数
if [ $# -eq 0 ]; then
    echo "Usage: $0 <backup_file>"
    echo "Example: $0 projects_manager_backup_20240128_120000.sql.gz"
    echo ""
    echo "Available backups:"
    ls -la /backups/projects_manager_backup_*.sql.gz 2>/dev/null || echo "No backup files found."
    exit 1
fi

BACKUP_FILE="$1"
BACKUP_PATH="/backups/$BACKUP_FILE"

# 检查备份文件是否存在
if [ ! -f "$BACKUP_PATH" ]; then
    echo "Error: Backup file not found: $BACKUP_PATH"
    echo ""
    echo "Available backups:"
    ls -la /backups/projects_manager_backup_*.sql.gz 2>/dev/null || echo "No backup files found."
    exit 1
fi

echo "Starting database restore from: $BACKUP_FILE"
echo "WARNING: This will overwrite the current database!"
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

# 停止应用连接
echo "Terminating active connections..."
psql -h postgres -U $POSTGRES_USER -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$POSTGRES_DB' AND pid <> pg_backend_pid();"

# 删除现有数据库
echo "Dropping existing database..."
psql -h postgres -U $POSTGRES_USER -d postgres -c "DROP DATABASE IF EXISTS $POSTGRES_DB;"

# 创建新数据库
echo "Creating new database..."
psql -h postgres -U $POSTGRES_USER -d postgres -c "CREATE DATABASE $POSTGRES_DB;"

# 恢复数据
echo "Restoring data from backup..."
if [[ "$BACKUP_FILE" == *.gz ]]; then
    # 解压并恢复
    gunzip -c "$BACKUP_PATH" | psql -h postgres -U $POSTGRES_USER -d $POSTGRES_DB
else
    # 直接恢复
    psql -h postgres -U $POSTGRES_USER -d $POSTGRES_DB < "$BACKUP_PATH"
fi

if [ $? -eq 0 ]; then
    echo "Database restore completed successfully!"
    echo "Please restart the application to ensure proper functionality."
else
    echo "Database restore failed!"
    exit 1
fi