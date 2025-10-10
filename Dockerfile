# 多阶段构建 Dockerfile
# 阶段 1: 构建前端
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# 复制前端依赖文件
COPY package*.json ./
COPY tsconfig*.json ./
COPY vite.config.ts ./
COPY tailwind.config.js ./
COPY postcss.config.js ./

# 安装依赖
RUN npm ci

# 复制前端源码
COPY src/ ./src/
COPY public/ ./public/
COPY index.html ./

# 设置构建参数
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

# 构建前端
RUN npm run build && ls -la dist-frontend/

# 阶段 2: 构建后端
FROM node:20-alpine AS backend-builder

WORKDIR /app

# 复制后端依赖文件
COPY package*.json ./
COPY tsconfig*.json ./

# 安装所有依赖（包括开发依赖，用于构建）
RUN npm ci

# 复制后端源码
COPY api/ ./api/
COPY prisma/ ./prisma/

# 生成 Prisma 客户端
RUN npx prisma generate

# 构建后端 TypeScript
RUN npm run build:server

# 阶段 3: 生产环境
FROM node:20-alpine AS production

# 安装必要的系统依赖
RUN apk add --no-cache \
    curl \
    postgresql-client \
    && rm -rf /var/cache/apk/*

WORKDIR /app

# 创建非 root 用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# 复制依赖文件
COPY package*.json ./

# 只安装生产依赖
RUN npm ci --only=production && npm cache clean --force

# 复制构建后的前端文件到public目录
COPY --from=frontend-builder /app/dist-frontend ./public

# 复制构建后的后端文件到dist目录
COPY --from=backend-builder /app/dist ./dist
COPY --from=backend-builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=backend-builder /app/node_modules/@prisma ./node_modules/@prisma

# 复制 Prisma schema
COPY prisma/ ./prisma/

# 创建必要的目录
RUN mkdir -p /app/uploads /app/logs && \
    chown -R nodejs:nodejs /app

# 切换到非 root 用户
USER nodejs

# 暴露端口
EXPOSE 3000

# 健康检查
HEALTHCHECK --interval=30s --timeout=15s --start-period=120s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# 启动命令
CMD ["npm", "run", "start:prod"]