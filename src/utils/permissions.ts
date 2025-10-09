import { User, Project, ProjectPermission, ProjectAccess, TeamMember } from '../types';

/**
 * 检查用户是否为项目的团队成员
 */
export const isProjectCollaborator = (project: Project, userId: string): boolean => {
  const allTeams: TeamMember[] = [
    ...(project.firstStageTeam || []),
    ...(project.secondStageTeam || []),
    ...(project.thirdStageTeam || [])
  ];
  
  return allTeams.some(member => member.userId === userId);
};

/**
 * 获取用户在项目中的权限类型
 * 简化逻辑：项目创建者、项目经理、管理员都享有完整权限
 */
export const getUserProjectPermission = (project: Project, user: User): ProjectPermission => {
  // 管理员拥有所有权限
  if (user.role === 'ADMIN') {
    return ProjectPermission.OWNER;
  }
  
  // 项目创建者拥有完整权限
  if (project.ownerId === user.id) {
    return ProjectPermission.OWNER;
  }
  
  // 项目经理拥有完整权限（包括移交后的新项目经理）
  if (project.projectManagerId === user.id) {
    return ProjectPermission.OWNER;
  }
  
  // 团队成员只能编辑进度相关内容
  if (isProjectCollaborator(project, user.id)) {
    return ProjectPermission.COLLABORATOR;
  }
  
  // 默认只读权限
  return ProjectPermission.VIEWER;
};

/**
 * 获取用户在项目中的详细权限
 */
export const getProjectAccess = (project: Project, user: User): ProjectAccess => {
  const permission = getUserProjectPermission(project, user);
  
  switch (permission) {
    case ProjectPermission.OWNER:
      return {
        canView: true,
        canEdit: true,
        canEditProgress: true,
        canDelete: true,
        permission
      };
    
    case ProjectPermission.COLLABORATOR:
      return {
        canView: true,
        canEdit: false,
        canEditProgress: true,
        canDelete: false,
        permission
      };
    
    case ProjectPermission.VIEWER:
    default:
      return {
        canView: true,
        canEdit: false,
        canEditProgress: false,
        canDelete: false,
        permission
      };
  }
};

/**
 * 检查用户是否可以编辑项目的特定字段
 */
export const canEditProjectField = (
  project: Project, 
  user: User, 
  fieldName: string
): boolean => {
  const access = getProjectAccess(project, user);
  
  // 项目推动汇报相关字段，协作成员也可以编辑
  const progressFields = [
    'weeklyWork',
    'nextWeekPlan',
    'milestones',
    'weeklyWorkLastEditedAt',
    'nextWeekPlanLastEditedAt'
  ];
  
  if (progressFields.includes(fieldName)) {
    return access.canEditProgress;
  }
  
  // 其他字段只有项目所有者可以编辑
  return access.canEdit;
};