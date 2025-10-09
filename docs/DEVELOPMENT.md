# 开发指南

本文档提供项目开发环境搭建、代码规范、开发流程等详细说明。

## 🛠 环境搭建

### 系统要求
- **操作系统**：Windows 10+、macOS 10.15+、Ubuntu 18.04+
- **Node.js**：>= 18.0.0 (推荐使用 LTS 版本)
- **npm**：>= 8.0.0
- **数据库**：PostgreSQL >= 14.0
- **Git**：>= 2.20.0

### 开发工具推荐
- **IDE**：Visual Studio Code、WebStorm
- **数据库管理**：pgAdmin、DBeaver
- **API测试**：Postman、Insomnia
- **版本控制**：Git

### 环境配置步骤

#### 1. 克隆项目
```bash
git clone <repository-url>
cd projects_manager
```

#### 2. 安装依赖
```bash
npm install
```

#### 3. 数据库配置

**安装PostgreSQL**
```bash
# macOS (使用Homebrew)
brew install postgresql
brew services start postgresql

# Ubuntu
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Windows
# 下载并安装PostgreSQL官方安装包
```

**创建数据库**
```bash
# 连接到PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE projects_manager;

# 创建用户（可选）
CREATE USER pm_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE projects_manager TO pm_user;
```

#### 4. 环境变量配置

复制环境变量模板：
```bash
cp .env.example .env
```

编辑 `.env` 文件：
```env
# 数据库连接
DATABASE_URL="postgresql://username:password@localhost:5432/projects_manager"

# JWT密钥（生产环境请使用强密钥）
JWT_SECRET="your-super-secret-jwt-key-here"

# 服务器端口
PORT=3001

# 开发环境标识
NODE_ENV=development

# 前端URL（用于CORS配置）
FRONTEND_URL="http://localhost:5173"
```

#### 5. 数据库初始化
```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev --name init

# 填充初始数据
npx prisma db seed
```

#### 6. 启动开发服务器
```bash
# 同时启动前端和后端
npm run dev

# 或分别启动
npm run client:dev  # 前端：http://localhost:5173
npm run server:dev  # 后端：http://localhost:3001
```

## 📝 代码规范

### TypeScript规范
- 使用严格的TypeScript配置
- 所有函数和变量必须有明确的类型定义
- 避免使用 `any` 类型，优先使用具体类型或泛型
- 使用接口定义对象结构

```typescript
// ✅ 好的示例
interface User {
  id: number;
  username: string;
  role: 'Admin' | 'User';
}

const createUser = (userData: Omit<User, 'id'>): Promise<User> => {
  // 实现逻辑
};

// ❌ 避免的示例
const createUser = (userData: any): any => {
  // 实现逻辑
};
```

### React组件规范
- 使用函数组件和Hooks
- 组件名使用PascalCase
- Props接口以组件名 + Props命名
- 使用TypeScript定义Props类型

```typescript
// ✅ 好的示例
interface ProjectCardProps {
  project: Project;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onEdit, onDelete }) => {
  return (
    <div className="project-card">
      {/* 组件内容 */}
    </div>
  );
};
```

### 文件命名规范
- 组件文件：PascalCase（如 `ProjectList.tsx`）
- 工具函数：camelCase（如 `apiUtils.ts`）
- 常量文件：UPPER_SNAKE_CASE（如 `API_CONSTANTS.ts`）
- 页面组件：PascalCase（如 `Dashboard.tsx`）

### 目录结构规范
```
src/
├── components/          # 可复用组件
│   ├── common/         # 通用组件
│   ├── forms/          # 表单组件
│   └── layout/         # 布局组件
├── pages/              # 页面组件
├── hooks/              # 自定义Hooks
├── types/              # TypeScript类型定义
├── utils/              # 工具函数
├── constants/          # 常量定义
└── styles/             # 样式文件
```

### Git提交规范
使用约定式提交（Conventional Commits）：

```bash
# 功能开发
git commit -m "feat: 添加用户管理页面"

# 问题修复
git commit -m "fix: 修复项目列表分页问题"

# 文档更新
git commit -m "docs: 更新API文档"

# 样式调整
git commit -m "style: 调整项目卡片样式"

# 重构代码
git commit -m "refactor: 重构用户认证逻辑"

# 性能优化
git commit -m "perf: 优化项目列表查询性能"

# 测试相关
git commit -m "test: 添加用户管理单元测试"
```

## 🔧 开发工作流

### 分支管理
- `main`：主分支，用于生产环境
- `develop`：开发分支，用于集成测试
- `feature/*`：功能分支，用于新功能开发
- `bugfix/*`：修复分支，用于问题修复
- `hotfix/*`：热修复分支，用于紧急修复

### 开发流程
1. **创建功能分支**
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/user-management
   ```

2. **开发和测试**
   ```bash
   # 开发过程中定期提交
   git add .
   git commit -m "feat: 实现用户列表组件"
   
   # 运行测试
   npm run test
   npm run lint
   ```

3. **合并到开发分支**
   ```bash
   git checkout develop
   git pull origin develop
   git merge feature/user-management
   git push origin develop
   ```

### 代码审查
- 所有功能分支合并前必须经过代码审查
- 审查重点：代码质量、性能、安全性、可维护性
- 使用Pull Request进行代码审查

## 🧪 测试指南

### 单元测试
使用Jest和React Testing Library：

```typescript
// 组件测试示例
import { render, screen, fireEvent } from '@testing-library/react';
import { ProjectCard } from '../ProjectCard';

describe('ProjectCard', () => {
  const mockProject = {
    id: 1,
    project_name: '测试项目',
    amount: 100000,
    status: 'ACTIVE'
  };

  it('应该正确显示项目信息', () => {
    render(<ProjectCard project={mockProject} onEdit={jest.fn()} onDelete={jest.fn()} />);
    
    expect(screen.getByText('测试项目')).toBeInTheDocument();
    expect(screen.getByText('100000')).toBeInTheDocument();
  });
});
```

### API测试
使用Supertest测试Express API：

```typescript
// API测试示例
import request from 'supertest';
import app from '../app';

describe('Projects API', () => {
  it('GET /api/projects 应该返回项目列表', async () => {
    const response = await request(app)
      .get('/api/projects')
      .set('Authorization', 'Bearer valid-token')
      .expect(200);

    expect(response.body).toHaveProperty('projects');
    expect(Array.isArray(response.body.projects)).toBe(true);
  });
});
```

### 运行测试
```bash
# 运行所有测试
npm run test

# 运行测试并生成覆盖率报告
npm run test:coverage

# 运行端到端测试
npm run test:e2e

# 监听模式运行测试
npm run test:watch
```

## 🐛 调试指南

### 前端调试
- 使用浏览器开发者工具
- React Developer Tools扩展
- Redux DevTools（如果使用Redux）

### 后端调试
- 使用VS Code调试器
- 添加断点和日志
- 使用Postman测试API

### 数据库调试
```bash
# 查看数据库状态
npx prisma studio

# 重置数据库
npx prisma migrate reset

# 查看生成的SQL
npx prisma migrate diff
```

## 📊 性能优化

### 前端优化
- 使用React.memo优化组件渲染
- 实现虚拟滚动处理大列表
- 使用懒加载优化首屏加载
- 优化图片和静态资源

### 后端优化
- 数据库查询优化
- 实现缓存机制
- API响应压缩
- 分页和过滤优化

## 🔒 安全最佳实践

### 前端安全
- 输入验证和清理
- XSS防护
- CSRF防护
- 敏感信息不存储在客户端

### 后端安全
- JWT令牌安全
- 密码加密存储
- SQL注入防护
- 权限验证
- HTTPS强制使用

## 📚 学习资源

### 官方文档
- [React官方文档](https://react.dev/)
- [TypeScript官方文档](https://www.typescriptlang.org/docs/)
- [Express.js官方文档](https://expressjs.com/)
- [Prisma官方文档](https://www.prisma.io/docs/)
- [Ant Design官方文档](https://ant.design/docs/react/introduce)

### 推荐阅读
- [React最佳实践](https://react.dev/learn/thinking-in-react)
- [TypeScript最佳实践](https://typescript-eslint.io/rules/)
- [Node.js最佳实践](https://github.com/goldbergyoni/nodebestpractices)

## ❓ 常见问题

### Q: 数据库连接失败
A: 检查PostgreSQL服务是否启动，数据库连接字符串是否正确。

### Q: 前端无法连接后端API
A: 确认后端服务器已启动，检查CORS配置和端口设置。

### Q: TypeScript编译错误
A: 检查类型定义是否正确，运行 `npm run type-check` 查看详细错误。

### Q: 测试失败
A: 确保测试环境配置正确，检查模拟数据和依赖项。

## 🆘 获取帮助

如果遇到问题，可以通过以下方式获取帮助：
1. 查看项目文档和FAQ
2. 搜索已知问题和解决方案
3. 提交Issue描述问题
4. 联系项目维护者