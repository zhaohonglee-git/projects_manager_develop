#!/bin/bash
set -e

# 配置
BACKUP_DIR="/backups"
DATE=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="projects_manager_backup_${DATE}.sql"
RETENTION_DAYS=${BACKUP_RETENTION_DAYS:-30}

# 创建备份目录
mkdir -p $BACKUP_DIR

echo "Starting database backup..."

# 执行备份
pg_dump -h postgres -U $POSTGRES_USER -d $POSTGRES_DB > "$BACKUP_DIR/$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo "Backup completed successfully: $BACKUP_FILE"
    
    # 压缩备份文件
    gzip "$BACKUP_DIR/$BACKUP_FILE"
    echo "Backup compressed: ${BACKUP_FILE}.gz"
    
    # 清理旧备份文件
    echo "Cleaning up old backups (older than $RETENTION_DAYS days)..."
    find $BACKUP_DIR -name "projects_manager_backup_*.sql.gz" -mtime +$RETENTION_DAYS -delete
    
    echo "Backup process completed successfully!"
else
    echo "Backup failed!"
    exit 1
fi

# 显示备份文件列表
echo "Available backups:"
ls -la $BACKUP_DIR/projects_manager_backup_*.sql.gz 2>/dev/null || echo "No backup files found."