# 部署配置备份指南

## 最新备份信息

### 备份时间和位置
- 备份时间：2025年10月09日 16:39:27
- 备份目录：`/opt/projects_manager/backups/config_backup_20251009_163927/`

### 已备份的配置文件
1. **环境变量配置**
   - 文件：`.env.production`
   - 用途：生产环境的环境变量配置，包含数据库连接、API密钥等敏感信息

2. **Docker编排配置**
   - 文件：`docker-compose.prod.yml`
   - 用途：生产环境的Docker服务编排配置，定义了应用、数据库、Redis和Nginx服务

3. **Nginx配置**
   - 文件：`nginx.conf`（对应 `/opt/projects_manager/nginx/conf.d/default.conf`）
   - 用途：Nginx站点配置，包含：
     - 前端静态文件服务
     - API请求代理配置
     - WebSocket支持
     - CORS配置
     - 文件上传限制
     - 健康检查路由

4. **Docker构建配置**
   - 文件：`Dockerfile`
   - 用途：定义应用容器的构建过程

## 配置恢复说明

如需恢复配置，请按以下步骤操作：

1. 恢复环境变量配置：
```bash
cp /opt/projects_manager/backups/config_backup_20251009_163927/.env.production /opt/projects_manager/.env.production
```

2. 恢复Docker编排配置：
```bash
cp /opt/projects_manager/backups/config_backup_20251009_163927/docker-compose.prod.yml /opt/projects_manager/docker-compose.prod.yml
```

3. 恢复Nginx配置：
```bash
cp /opt/projects_manager/backups/config_backup_20251009_163927/nginx.conf /opt/projects_manager/nginx/conf.d/default.conf
```

4. 恢复Dockerfile：
```bash
cp /opt/projects_manager/backups/config_backup_20251009_163927/Dockerfile /opt/projects_manager/Dockerfile
```

5. 重新部署服务：
```bash
# 停止现有服务
docker compose -f docker-compose.prod.yml down

# 重新构建并启动服务
docker compose -f docker-compose.prod.yml up --build -d
```

## 配置验证

恢复配置后，请验证以下内容：

1. 所有容器状态是否正常运行：
```bash
docker compose -f docker-compose.prod.yml ps
```

2. 检查应用健康状态：
```bash
curl http://localhost:8888/api/health
```

3. 验证前端访问：
   - 通过浏览器访问 `http://localhost:8888`
   - 确认能够正常登录
   - 测试创建新项目等功能

## 注意事项

1. 在恢复配置前，建议先备份当前配置
2. 确保恢复Nginx配置时使用正确的站点配置文件，而不是主配置文件
3. 配置恢复后，需要重新启动所有服务
4. 验证所有功能正常后才算恢复完成

## 重要提醒

- 定期进行配置备份
- 在修改生产环境配置前先进行备份
- 保持备份文件的安全性，因为其中包含敏感信息
- 建议在恢复配置后进行完整的功能测试