// 用户相关类型
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER'
}

// 项目权限类型
export enum ProjectPermission {
  OWNER = 'OWNER',           // 项目创建者，拥有所有权限
  COLLABORATOR = 'COLLABORATOR', // 协作成员，只能查看和编辑项目推动汇报
  VIEWER = 'VIEWER'          // 仅查看权限（暂时保留，未来可能用到）
}

// 项目权限检查结果
export interface ProjectAccess {
  canView: boolean;          // 是否可以查看项目
  canEdit: boolean;          // 是否可以编辑项目基本信息
  canEditProgress: boolean;  // 是否可以编辑项目推动汇报
  canDelete: boolean;        // 是否可以删除项目
  permission: ProjectPermission; // 用户在该项目中的权限类型
}

// 团队成员类型
export interface TeamMember {
  userId: string;
  responsibilities?: string;
}

// 项目相关类型
export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  priority: Priority;
  startDate?: string;
  endDate?: string;
  ownerId: string;
  owner: User;
  
  // 扩展字段
  projectIntro?: string;          // 项目简介
  supportTime?: string;           // 支持时间
  projectOwnership?: ProjectOwnership; // 项目归属
  budget?: number;                // 项目预计金额（数值，单位：万元）
  category?: ProjectCategory;     // 项目分类
  
  // 人员信息
  projectManagerId?: string;      // 项目经理ID
  projectManager?: User;          // 项目经理
  marketStaff?: string;           // 市场人员姓名（直接输入）
  
  // 财务信息（数据库存储：元，前端显示：万元）
  contractAmount?: number;        // 合同金额
  materialCost?: number;          // 物料成本
  deliveryCost?: number;          // 交付成本
  grossProfit?: number;           // 毛利
  grossProfitRate?: number;       // 毛利率（百分比）
  
  // 进度管理
  milestones?: any;               // 里程碑事件
  weeklyWork?: string;            // 本周工作
  nextWeekPlan?: string;          // 下周项目推动工作简报
  weeklyWorkLastEditedAt?: string; // 本周工作最后编辑时间
  nextWeekPlanLastEditedAt?: string; // 下周工作计划最后编辑时间
  
  // 团队分工
  firstStageTeam?: TeamMember[];  // 售前方案支持阶段
  secondStageTeam?: TeamMember[]; // 招投标支持阶段
  thirdStageTeam?: TeamMember[];  // 细化设计阶段
  
  createdAt: string;
  updatedAt: string;
}

export enum ProjectStatus {
  LV2 = 'LV2',
  LV3 = 'LV3',
  LV4 = 'LV4',
  LV5 = 'LV5',
  LV6 = 'LV6',
  LV7 = 'LV7',
  LV8 = 'LV8',
  LV9 = 'LV9'
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export enum ProjectOwnership {
  EQUIPMENT_SALES = 'EQUIPMENT_SALES',  // 设备销售
  OPERATION = 'OPERATION',              // 运营
  INDUSTRY_SERVICE = 'INDUSTRY_SERVICE' // 产业服务
}

export enum ProjectCategory {
  INACTIVE = 'INACTIVE',  // 不活跃
  ACTIVE = 'ACTIVE',      // 活跃
  KEY = 'KEY',            // 重点
  CLOSED = 'CLOSED'       // 已成交
}

// 认证相关类型
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  success: boolean;
  data: {
    token: string;
    user: User;
  };
  message?: string;
}

// 项目创建/更新类型
export interface CreateProjectRequest {
  name: string;
  description?: string;
  status?: ProjectStatus;
  priority?: Priority;
  startDate?: string;
  endDate?: string;
  
  // 扩展字段
  projectIntro?: string;
  supportTime?: string;
  projectOwnership?: ProjectOwnership;
  budget?: number;
  category?: ProjectCategory;
  
  // 人员信息
  projectManagerId?: string;
  marketStaff?: string;
  
  // 财务信息（数据库存储：元，前端显示：万元）
  contractAmount?: number;
  materialCost?: number;
  deliveryCost?: number;
  grossProfit?: number;
  grossProfitRate?: number;
  
  // 进度管理
  milestones?: any;
  weeklyWork?: string;
  nextWeekPlan?: string;
  weeklyWorkLastEditedAt?: string;
  nextWeekPlanLastEditedAt?: string;
  
  // 团队分工
  firstStageTeam?: TeamMember[];
  secondStageTeam?: TeamMember[];
  thirdStageTeam?: TeamMember[];

}

export interface UpdateProjectRequest extends Partial<CreateProjectRequest> {
}

// 用户更新类型
export interface UpdateUserRequest {
  name?: string;
  avatar?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// 统计数据类型
export interface UserStats {
  totalProjects: number;
  projectsByStatus: Record<ProjectStatus, number>;
  projectsByPriority: Record<Priority, number>;
  projectsByCategory: Record<ProjectCategory, number>;
  totalContractAmount: number;
}

// 查询参数类型
export interface ProjectQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProjectStatus;
  priority?: Priority;
  projectManagerId?: string;
  category?: ProjectCategory | ProjectCategory[];
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'priority' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface UserQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole;
  sortBy?: 'name' | 'email' | 'createdAt' | 'role';
  sortOrder?: 'asc' | 'desc';
}

// 项目经理移交相关类型
export interface TransferProjectManagerRequest {
  newProjectManagerId: string;
  reason?: string; // 移交原因（可选）
}

export interface TransferProjectManagerResponse {
  success: boolean;
  message: string;
  data?: {
    project: Project;
    transferLog: {
      id: string;
      fromUserId: string;
      toUserId: string;
      transferredAt: string;
      reason?: string;
    };
  };
}