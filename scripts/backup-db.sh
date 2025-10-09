#!/bin/bash
set -e

# 配置
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="$PROJECT_DIR/backups"
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="local_backup_${DATE}.sql"
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-30}

# 创建备份目录
mkdir -p $BACKUP_DIR

echo "Starting local database backup..."

# 执行备份（使用Docker容器）
docker exec projects_manager_db pg_dump -U username -d projects_manager > "$BACKUP_DIR/$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "Backup completed successfully: $BACKUP_FILE"
    
    # 压缩备份文件
    gzip "$BACKUP_DIR/$BACKUP_FILE"
    echo "Backup compressed: ${BACKUP_FILE}.gz"
    
    # 清理旧备份文件
    echo "Cleaning up old backups (older than $RETENTION_DAYS days)..."
    find $BACKUP_DIR -name "local_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    
    echo "Backup process completed successfully!"
else
    echo "Backup failed!"
    exit 1
fi

# 显示备份文件列表
echo "Available backups:"
ls -la $BACKUP_DIR/local_backup_*.sql.gz 2>/dev/null || echo "No backup files found."