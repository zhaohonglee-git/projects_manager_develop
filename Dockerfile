# 多阶段构建 Dockerfile
# 第一阶段：构建前端
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# 复制前端相关文件
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY index.html ./
COPY public/ ./public/
COPY src/ ./src/

# 安装依赖并构建前端
RUN npm config set registry https://registry.npmjs.org
RUN npm config set fetch-timeout 300000
RUN npm config set fetch-retry-mintimeout 20000
RUN npm config set fetch-retry-maxtimeout 120000
RUN timeout 600 npm install --production=false || (echo "Frontend npm install timeout" && exit 1)
RUN timeout 300 npm run build || (echo "Frontend build timeout" && exit 1)

# 第二阶段：构建后端
FROM node:20-alpine AS backend-builder

WORKDIR /app

# 复制后端相关文件
COPY package*.json ./
COPY tsconfig*.json ./
COPY api/ ./api/
COPY prisma/ ./prisma/

# 安装依赖
RUN npm config set registry https://registry.npmmirror.com
RUN npm config set fetch-timeout 300000
RUN npm config set fetch-retry-mintimeout 20000
RUN npm config set fetch-retry-maxtimeout 120000
RUN timeout 600 npm ci --prefer-offline --no-audit || (echo "Backend npm install timeout" && exit 1)

# 生成 Prisma 客户端
RUN timeout 180 npx prisma generate || (echo "Prisma generate timeout" && exit 1)

# 编译 TypeScript
RUN timeout 180 npx tsc -p tsconfig.server.json || (echo "TypeScript compile timeout" && exit 1)

# 第三阶段：生产环境
FROM node:20-alpine AS production

# 安装必要的系统依赖
RUN apk add --no-cache \
    dumb-init \
    curl

WORKDIR /app

# 创建非root用户
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# 复制package.json和依赖
COPY package*.json ./
RUN npm config set registry https://registry.npmmirror.com && \
    npm config set fetch-timeout 300000 && \
    npm config set fetch-retry-mintimeout 20000 && \
    npm config set fetch-retry-maxtimeout 120000 && \
    timeout 600 npm ci --omit=dev --prefer-offline --no-audit && \
    npm cache clean --force

# 复制构建好的前端文件
COPY --from=frontend-builder /app/dist ./dist

# 复制后端文件
COPY --from=backend-builder /app/dist ./dist
COPY --from=backend-builder /app/prisma ./prisma
COPY --from=backend-builder /app/node_modules/.prisma ./node_modules/.prisma

# 复制启动脚本
COPY scripts/ ./scripts/
RUN chmod +x ./scripts/*.sh

# 设置文件权限
RUN chown -R nextjs:nodejs /app
USER nextjs

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

# 使用dumb-init作为PID 1
ENTRYPOINT ["dumb-init", "--"]

# 启动应用
CMD ["/app/scripts/start.sh"]