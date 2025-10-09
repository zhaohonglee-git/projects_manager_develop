# 项目管理台账系统

一个基于 React + TypeScript + Express 的企业级项目管理平台，用于统一管理和跟踪公司内部各类项目的进展情况。

## 🚀 功能特性

### 核心功能
- **项目全生命周期管理**：项目创建、编辑、状态跟踪
- **权限管理**：基于角色的访问控制（管理员/普通用户）
- **团队协作**：项目成员分工、工作简报管理
- **数据统计**：项目概览、合同金额统计、进度分析
- **用户管理**：用户账号管理（仅管理员）

### 页面模块
- 🏠 **仪表板**：项目概览和统计信息
- 📋 **项目列表**：项目筛选、搜索、批量操作
- 📝 **项目详情**：完整项目信息展示和编辑
- 👥 **用户管理**：用户账号管理（管理员专用）
- 👤 **个人资料**：用户信息管理

## 🛠 技术栈

### 前端
- **React 18** - 用户界面框架
- **TypeScript** - 类型安全的JavaScript
- **Ant Design** - 企业级UI组件库
- **React Router** - 前端路由管理
- **Axios** - HTTP客户端
- **Vite** - 构建工具

### 后端
- **Express.js** - Node.js Web框架
- **TypeScript** - 类型安全的JavaScript
- **Prisma** - 数据库ORM
- **PostgreSQL** - 关系型数据库
- **JWT** - 身份认证
- **Zod** - 数据验证

### 开发工具
- **ESLint** - 代码质量检查
- **Jest** - 单元测试框架
- **Playwright** - 端到端测试
- **Nodemon** - 开发服务器热重载
- **Concurrently** - 并行运行多个命令

## 📦 快速开始

### 环境要求
- Node.js >= 18.0.0
- npm >= 8.0.0
- PostgreSQL >= 14.0

### 安装依赖
```bash
npm install
```

### 环境配置
1. 复制环境变量文件：
```bash
cp .env.example .env
```

2. 配置数据库连接和其他环境变量：
```env
DATABASE_URL="postgresql://username:password@localhost:5432/projects_manager"
JWT_SECRET="your-jwt-secret-key"
PORT=3001
```

### 数据库设置
```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev

# 填充初始数据（可选）
npx prisma db seed
```

### 启动开发服务器
```bash
# 同时启动前端和后端开发服务器
npm run dev

# 或者分别启动
npm run client:dev  # 前端开发服务器 (http://localhost:5173)
npm run server:dev  # 后端开发服务器 (http://localhost:3001)
```

## 📚 项目结构

```
projects_manager/
├── src/                    # 前端源码
│   ├── components/         # 可复用组件
│   ├── pages/             # 页面组件
│   ├── hooks/             # 自定义Hooks
│   ├── types/             # TypeScript类型定义
│   └── utils/             # 工具函数
├── api/                   # 后端源码
│   ├── routes/            # API路由
│   ├── middleware/        # 中间件
│   ├── lib/              # 工具库
│   └── types/            # 类型定义
├── prisma/               # 数据库相关
│   ├── schema.prisma     # 数据库模式
│   ├── migrations/       # 数据库迁移
│   └── seed.cjs         # 初始数据
├── tests/                # 测试文件
└── docs/                 # 项目文档
```

## 🔧 可用脚本

```bash
npm run dev          # 启动开发环境（前端+后端）
npm run client:dev   # 启动前端开发服务器
npm run server:dev   # 启动后端开发服务器
npm run build        # 构建生产版本
npm run preview      # 预览生产构建
npm run test         # 运行测试
npm run test:e2e     # 运行端到端测试
npm run lint         # 代码质量检查
npm run type-check   # TypeScript类型检查
```

## 👥 用户角色

### 系统管理员 (Admin)
- 查看和管理所有项目
- 创建、编辑、删除任何项目
- 管理用户账号
- 查看全局统计数据

### 普通用户 (User)
- 查看参与的项目
- 创建新项目（自动成为项目经理）
- 编辑自己管理的项目
- 更新参与项目的工作简报

## 🔐 默认账号

开发环境默认账号：
- **管理员**：admin / admin123
- **普通用户**：user1 / user123

## 📖 相关文档

- [开发指南](./docs/DEVELOPMENT.md)
- [部署指南](./docs/DEPLOYMENT.md)
- [用户手册](./docs/USER_MANUAL.md)
- [API文档](./docs/API.md)

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。
