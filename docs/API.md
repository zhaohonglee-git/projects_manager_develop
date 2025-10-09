# API 文档

本文档详细描述了项目管理台账系统的所有API接口，包括请求参数、响应格式和使用示例。

## 📋 目录

1. [API概述](#api概述)
2. [认证机制](#认证机制)
3. [用户认证API](#用户认证api)
4. [项目管理API](#项目管理api)
5. [用户管理API](#用户管理api)
6. [数据模型](#数据模型)
7. [错误处理](#错误处理)
8. [使用示例](#使用示例)

## 🎯 API概述

### 基础信息
- **Base URL**: `http://localhost:3001/api`（开发环境）
- **协议**: HTTP/HTTPS
- **数据格式**: JSON
- **字符编码**: UTF-8
- **认证方式**: JWT Bearer Token

### 通用响应格式
```json
{
  "success": true,
  "data": {},
  "message": "操作成功",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### HTTP状态码
- `200` - 请求成功
- `201` - 创建成功
- `400` - 请求参数错误
- `401` - 未授权
- `403` - 权限不足
- `404` - 资源不存在
- `500` - 服务器内部错误

## 🔐 认证机制

### JWT Token认证
系统使用JWT（JSON Web Token）进行用户认证。

#### 获取Token
通过登录接口获取访问令牌：
```http
POST /api/auth/login
```

#### 使用Token
在请求头中添加Authorization字段：
```http
Authorization: Bearer <your-jwt-token>
```

#### Token过期
- Token有效期：24小时
- 过期后需要重新登录获取新Token
- 系统会在Token即将过期时提醒用户

## 👤 用户认证API

### 用户登录

**接口地址**: `POST /api/auth/login`

**描述**: 用户登录获取访问令牌

**请求参数**:
```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| email | string | 是 | 用户邮箱 |
| password | string | 是 | 用户密码 |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "1",
      "username": "admin",
      "email": "admin@example.com",
      "fullName": "系统管理员",
      "role": "ADMIN",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  },
  "message": "登录成功"
}
```

### 用户注册

**接口地址**: `POST /api/auth/register`

**描述**: 注册新用户账号

**请求参数**:
```json
{
  "email": "user@example.com",
  "username": "newuser",
  "password": "password123",
  "name": "新用户"
}
```

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| email | string | 是 | 用户邮箱 |
| username | string | 是 | 用户名（至少3个字符） |
| password | string | 是 | 密码（至少6个字符） |
| name | string | 否 | 真实姓名 |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "2",
      "username": "newuser",
      "email": "user@example.com",
      "fullName": "新用户",
      "role": "USER",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  },
  "message": "注册成功"
}
```

### 获取当前用户信息

**接口地址**: `GET /api/auth/me`

**描述**: 获取当前登录用户的详细信息

**请求头**:
```http
Authorization: Bearer <token>
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "1",
      "username": "admin",
      "email": "admin@example.com",
      "fullName": "系统管理员",
      "role": "ADMIN",
      "createdAt": "2024-01-01T00:00:00Z",
      "lastLoginAt": "2024-01-15T10:00:00Z"
    }
  }
}
```

### 用户登出

**接口地址**: `POST /api/auth/logout`

**描述**: 用户登出，使当前Token失效

**请求头**:
```http
Authorization: Bearer <token>
```

**响应示例**:
```json
{
  "success": true,
  "message": "登出成功"
}
```

## 📋 项目管理API

### 获取项目列表

**接口地址**: `GET /api/projects`

**描述**: 获取用户可访问的项目列表

**请求头**:
```http
Authorization: Bearer <token>
```

**查询参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| page | number | 否 | 页码（默认1） |
| limit | number | 否 | 每页数量（默认10） |
| status | string | 否 | 项目状态筛选 |
| priority | string | 否 | 优先级筛选 |
| search | string | 否 | 搜索关键词 |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "id": "1",
        "name": "智能制造项目",
        "description": "工业4.0智能制造解决方案",
        "status": "LV3",
        "priority": "HIGH",
        "budget": 500.0,
        "contractAmount": 600.0,
        "projectManager": {
          "id": "2",
          "fullName": "张三"
        },
        "category": "ACTIVE",
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "totalPages": 3
    }
  }
}
```

### 获取项目详情

**接口地址**: `GET /api/projects/:id`

**描述**: 获取指定项目的详细信息

**请求头**:
```http
Authorization: Bearer <token>
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 项目ID |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "project": {
      "id": "1",
      "name": "智能制造项目",
      "description": "工业4.0智能制造解决方案",
      "status": "LV3",
      "priority": "HIGH",
      "startDate": "2024-01-01",
      "endDate": "2024-12-31",
      "budget": 500.0,
      "projectIntro": "项目简介内容",
      "projectManagerId": "2",
      "marketStaff": "李四",
      "category": "ACTIVE",
      "projectOwnership": "EQUIPMENT_SALES",
      "milestones": "里程碑事件描述",
      "weeklyWork": "本周工作内容",
      "nextWeekPlan": "下周工作计划",
      "materialCost": 200.0,
      "deliveryCost": 100.0,
      "contractAmount": 600.0,
      "grossProfit": 300.0,
      "grossProfitRate": 50.0,
      "supportTime": "2024-01-01 至 2024-12-31",
      "firstStageTeam": [
        {
          "userId": "3",
          "responsibilities": "技术方案设计"
        }
      ],
      "secondStageTeam": [
        {
          "userId": "4",
          "responsibilities": "招投标支持"
        }
      ],
      "thirdStageTeam": [
        {
          "userId": "5",
          "responsibilities": "细化设计"
        }
      ],
      "projectManager": {
        "id": "2",
        "fullName": "张三"
      },
      "owner": {
        "id": "1",
        "fullName": "系统管理员"
      },
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  }
}
```

### 创建项目

**接口地址**: `POST /api/projects`

**描述**: 创建新项目

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数**:
```json
{
  "name": "新项目名称",
  "description": "项目描述",
  "status": "LV1",
  "priority": "MEDIUM",
  "startDate": "2024-02-01",
  "endDate": "2024-12-31",
  "budget": 300.0,
  "projectIntro": "项目简介",
  "projectManagerId": "2",
  "marketStaff": "市场人员",
  "category": "ACTIVE",
  "projectOwnership": "EQUIPMENT_SALES",
  "milestones": "项目里程碑",
  "materialCost": 150.0,
  "deliveryCost": 50.0,
  "contractAmount": 350.0,
  "supportTime": "2024年全年",
  "firstStageTeam": [
    {
      "userId": "3",
      "responsibilities": "技术支持"
    }
  ]
}
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "project": {
      "id": "26",
      "name": "新项目名称",
      "status": "LV1",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  },
  "message": "项目创建成功"
}
```

### 更新项目

**接口地址**: `PUT /api/projects/:id`

**描述**: 更新指定项目的信息

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 项目ID |

**请求参数**:
```json
{
  "name": "更新后的项目名称",
  "status": "LV4",
  "weeklyWork": "本周完成了需求分析",
  "nextWeekPlan": "下周开始详细设计"
}
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "project": {
      "id": "1",
      "name": "更新后的项目名称",
      "status": "LV4",
      "updatedAt": "2024-01-15T10:35:00Z"
    }
  },
  "message": "项目更新成功"
}
```

### 删除项目

**接口地址**: `DELETE /api/projects/:id`

**描述**: 删除指定项目

**请求头**:
```http
Authorization: Bearer <token>
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 项目ID |

**响应示例**:
```json
{
  "success": true,
  "message": "项目删除成功"
}
```

### 检查项目名称

**接口地址**: `POST /api/projects/check-name`

**描述**: 检查项目名称是否已存在

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数**:
```json
{
  "name": "项目名称",
  "excludeId": "1"
}
```

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| name | string | 是 | 要检查的项目名称 |
| excludeId | string | 否 | 排除的项目ID（用于编辑时检查） |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "available": false,
    "message": "项目名称已存在"
  }
}
```

### 转移项目经理

**接口地址**: `POST /api/projects/:id/transfer-manager`

**描述**: 将项目经理转移给其他用户

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 项目ID |

**请求参数**:
```json
{
  "newManagerId": "3",
  "reason": "人员调整"
}
```

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| newManagerId | string | 是 | 新项目经理的用户ID |
| reason | string | 否 | 转移原因 |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "project": {
      "id": "1",
      "projectManagerId": "3",
      "updatedAt": "2024-01-15T10:40:00Z"
    }
  },
  "message": "项目经理转移成功"
}
```

## 👥 用户管理API

### 获取用户列表

**接口地址**: `GET /api/users`

**描述**: 获取所有用户列表（仅管理员）

**请求头**:
```http
Authorization: Bearer <token>
```

**查询参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| page | number | 否 | 页码（默认1） |
| limit | number | 否 | 每页数量（默认10） |
| role | string | 否 | 角色筛选 |
| search | string | 否 | 搜索关键词 |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "1",
        "username": "admin",
        "email": "admin@example.com",
        "fullName": "系统管理员",
        "role": "ADMIN",
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00Z",
        "lastLoginAt": "2024-01-15T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

### 创建用户

**接口地址**: `POST /api/users`

**描述**: 创建新用户（仅管理员）

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**请求参数**:
```json
{
  "username": "newuser",
  "email": "newuser@example.com",
  "password": "password123",
  "fullName": "新用户",
  "role": "USER"
}
```

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| username | string | 是 | 用户名 |
| email | string | 是 | 邮箱地址 |
| password | string | 是 | 密码 |
| fullName | string | 是 | 真实姓名 |
| role | string | 是 | 用户角色（ADMIN/USER） |

**响应示例**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6",
      "username": "newuser",
      "email": "newuser@example.com",
      "fullName": "新用户",
      "role": "USER",
      "createdAt": "2024-01-15T10:45:00Z"
    }
  },
  "message": "用户创建成功"
}
```

### 更新用户

**接口地址**: `PUT /api/users/:id`

**描述**: 更新用户信息（仅管理员）

**请求头**:
```http
Authorization: Bearer <token>
Content-Type: application/json
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 用户ID |

**请求参数**:
```json
{
  "fullName": "更新后的姓名",
  "role": "ADMIN",
  "isActive": true
}
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6",
      "fullName": "更新后的姓名",
      "role": "ADMIN",
      "updatedAt": "2024-01-15T10:50:00Z"
    }
  },
  "message": "用户更新成功"
}
```

### 删除用户

**接口地址**: `DELETE /api/users/:id`

**描述**: 删除用户（仅管理员）

**请求头**:
```http
Authorization: Bearer <token>
```

**路径参数**:
| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| id | string | 是 | 用户ID |

**响应示例**:
```json
{
  "success": true,
  "message": "用户删除成功"
}
```

### 获取用户统计

**接口地址**: `GET /api/users/stats/overview`

**描述**: 获取用户相关的统计信息

**请求头**:
```http
Authorization: Bearer <token>
```

**响应示例**:
```json
{
  "success": true,
  "data": {
    "totalProjects": 25,
    "projectsByStatus": {
      "LV1": 5,
      "LV2": 8,
      "LV3": 7,
      "LV4": 3,
      "LV5": 2
    },
    "projectsByPriority": {
      "LOW": 8,
      "MEDIUM": 12,
      "HIGH": 4,
      "URGENT": 1
    },
    "projectsByCategory": {
      "ACTIVE": 20,
      "KEY": 3,
      "CLOSED": 2
    },
    "totalContractAmount": 15000.0
  }
}
```

## 📊 数据模型

### User（用户）
```typescript
interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'ADMIN' | 'USER';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}
```

### Project（项目）
```typescript
interface Project {
  id: string;
  name: string;
  description?: string;
  status: 'LV1' | 'LV2' | 'LV3' | 'LV4' | 'LV5' | 'LV6' | 'LV7' | 'LV8' | 'LV9';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  startDate?: string;
  endDate?: string;
  budget?: number;
  projectIntro?: string;
  projectManagerId?: string;
  marketStaff?: string;
  category: 'INACTIVE' | 'ACTIVE' | 'KEY' | 'CLOSED';
  projectOwnership?: 'EQUIPMENT_SALES' | 'OPERATION' | 'INDUSTRY_SERVICE';
  milestones?: string;
  weeklyWork?: string;
  nextWeekPlan?: string;
  materialCost?: number;
  deliveryCost?: number;
  contractAmount?: number;
  grossProfit?: number;
  grossProfitRate?: number;
  supportTime?: string;
  firstStageTeam?: TeamMember[];
  secondStageTeam?: TeamMember[];
  thirdStageTeam?: TeamMember[];
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}
```

### TeamMember（团队成员）
```typescript
interface TeamMember {
  userId?: string;
  responsibilities?: string;
}
```

## ❌ 错误处理

### 错误响应格式
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求参数验证失败",
    "details": [
      {
        "field": "email",
        "message": "邮箱格式不正确"
      }
    ]
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### 常见错误码

| 错误码 | HTTP状态码 | 描述 |
|--------|------------|------|
| VALIDATION_ERROR | 400 | 请求参数验证失败 |
| UNAUTHORIZED | 401 | 未授权访问 |
| FORBIDDEN | 403 | 权限不足 |
| NOT_FOUND | 404 | 资源不存在 |
| CONFLICT | 409 | 资源冲突 |
| INTERNAL_ERROR | 500 | 服务器内部错误 |

### 验证错误示例
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "数据验证失败",
    "details": [
      {
        "field": "name",
        "message": "项目名称不能为空"
      },
      {
        "field": "budget",
        "message": "预算必须是正数"
      }
    ]
  }
}
```

## 💡 使用示例

### JavaScript/TypeScript示例

#### 登录获取Token
```javascript
const login = async (email, password) => {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    
    const data = await response.json();
    
    if (data.success) {
      // 保存Token
      localStorage.setItem('token', data.data.token);
      return data.data.user;
    } else {
      throw new Error(data.error.message);
    }
  } catch (error) {
    console.error('登录失败:', error);
    throw error;
  }
};
```

#### 获取项目列表
```javascript
const getProjects = async (page = 1, limit = 10) => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/projects?page=${page}&limit=${limit}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    
    const data = await response.json();
    
    if (data.success) {
      return data.data;
    } else {
      throw new Error(data.error.message);
    }
  } catch (error) {
    console.error('获取项目列表失败:', error);
    throw error;
  }
};
```

#### 创建项目
```javascript
const createProject = async (projectData) => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(projectData),
    });
    
    const data = await response.json();
    
    if (data.success) {
      return data.data.project;
    } else {
      throw new Error(data.error.message);
    }
  } catch (error) {
    console.error('创建项目失败:', error);
    throw error;
  }
};
```

### cURL示例

#### 登录
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "admin123"
  }'
```

#### 获取项目列表
```bash
curl -X GET http://localhost:3001/api/projects \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### 创建项目
```bash
curl -X POST http://localhost:3001/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "新项目",
    "description": "项目描述",
    "status": "LV1",
    "priority": "MEDIUM",
    "budget": 300.0
  }'
```

### Python示例

```python
import requests
import json

class ProjectManagerAPI:
    def __init__(self, base_url="http://localhost:3001/api"):
        self.base_url = base_url
        self.token = None
    
    def login(self, email, password):
        """用户登录"""
        url = f"{self.base_url}/auth/login"
        data = {"email": email, "password": password}
        
        response = requests.post(url, json=data)
        result = response.json()
        
        if result["success"]:
            self.token = result["data"]["token"]
            return result["data"]["user"]
        else:
            raise Exception(result["error"]["message"])
    
    def get_headers(self):
        """获取请求头"""
        if not self.token:
            raise Exception("请先登录")
        return {"Authorization": f"Bearer {self.token}"}
    
    def get_projects(self, page=1, limit=10):
        """获取项目列表"""
        url = f"{self.base_url}/projects"
        params = {"page": page, "limit": limit}
        
        response = requests.get(url, headers=self.get_headers(), params=params)
        result = response.json()
        
        if result["success"]:
            return result["data"]
        else:
            raise Exception(result["error"]["message"])
    
    def create_project(self, project_data):
        """创建项目"""
        url = f"{self.base_url}/projects"
        
        response = requests.post(url, headers=self.get_headers(), json=project_data)
        result = response.json()
        
        if result["success"]:
            return result["data"]["project"]
        else:
            raise Exception(result["error"]["message"])

# 使用示例
api = ProjectManagerAPI()

# 登录
user = api.login("admin@example.com", "admin123")
print(f"登录成功: {user['fullName']}")

# 获取项目列表
projects = api.get_projects()
print(f"项目总数: {projects['pagination']['total']}")

# 创建项目
new_project = api.create_project({
    "name": "Python API测试项目",
    "description": "通过Python API创建的项目",
    "status": "LV1",
    "priority": "MEDIUM",
    "budget": 200.0
})
print(f"项目创建成功: {new_project['id']}")
```

## 📝 注意事项

### 安全考虑
1. **Token安全**: 不要在客户端长期存储Token，建议使用HttpOnly Cookie
2. **HTTPS**: 生产环境必须使用HTTPS协议
3. **输入验证**: 所有输入都会进行严格验证
4. **权限控制**: 严格的基于角色的访问控制

### 性能优化
1. **分页查询**: 大数据量查询使用分页
2. **缓存策略**: 合理使用缓存减少数据库查询
3. **请求限制**: 实施API请求频率限制

### 最佳实践
1. **错误处理**: 始终检查API响应的success字段
2. **重试机制**: 对于网络错误实施重试机制
3. **日志记录**: 记录API调用日志便于调试
4. **版本控制**: API版本化管理

---

**API文档版本**: v1.0.0  
**最后更新**: 2024-01-15  
**联系方式**: 如有问题请联系开发团队