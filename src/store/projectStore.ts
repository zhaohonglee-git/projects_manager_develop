import { create } from 'zustand';
import { Project, ProjectQueryParams, CreateProjectRequest, UpdateProjectRequest } from '../types';
import api, { PaginatedResponse } from '../lib/api';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: ProjectQueryParams;
  
  // Actions
  fetchProjects: (params?: ProjectQueryParams) => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (data: CreateProjectRequest) => Promise<Project>;
  updateProject: (id: string, data: UpdateProjectRequest) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  updateProjectProgress: (id: string, progress: number) => Promise<void>;
  setFilters: (filters: Partial<ProjectQueryParams>) => void;
  clearCurrentProject: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
  filters: {
    page: 1,
    limit: 10,
    sortBy: 'updatedAt',
    sortOrder: 'desc',
  },

  fetchProjects: async (params?: ProjectQueryParams) => {
    try {
      set({ isLoading: true });
      
      const queryParams = { ...get().filters, ...params };
      const response = await api.get<PaginatedResponse<Project>>('/projects', {
        params: queryParams,
      });
      
      if (response.data.success) {
        set({
          projects: response.data.data,
          pagination: response.data.pagination,
          filters: queryParams,
          isLoading: false,
        });
      } else {
        throw new Error('获取项目列表失败');
      }
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.error || error.message || '获取项目列表失败');
    }
  },

  fetchProject: async (id: string) => {
    try {
      set({ isLoading: true });
      
      const response = await api.get(`/projects/${id}`);
      
      if (response.data.success) {
        set({
          currentProject: response.data.data,
          isLoading: false,
        });
      } else {
        throw new Error('获取项目详情失败');
      }
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.error || error.message || '获取项目详情失败');
    }
  },

  createProject: async (data: CreateProjectRequest) => {
    try {
      set({ isLoading: true });
      
      const response = await api.post('/projects', data);
      
      if (response.data.success) {
        const newProject = response.data.data;
        
        // 更新项目列表
        set((state) => ({
          projects: [newProject, ...state.projects],
          isLoading: false,
        }));
        
        return newProject;
      } else {
        throw new Error(response.data.message || '创建项目失败');
      }
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.error || error.message || '创建项目失败');
    }
  },

  updateProject: async (id: string, data: UpdateProjectRequest) => {
    try {
      set({ isLoading: true });
      
      const response = await api.put(`/projects/${id}`, data);
      
      if (response.data.success) {
        const updatedProject = response.data.data;
        
        // 更新项目列表和当前项目
        set((state) => ({
          projects: state.projects.map(p => p.id === id ? updatedProject : p),
          currentProject: state.currentProject?.id === id ? updatedProject : state.currentProject,
          isLoading: false,
        }));
        
        return updatedProject;
      } else {
        throw new Error(response.data.message || '更新项目失败');
      }
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.error || error.message || '更新项目失败');
    }
  },

  deleteProject: async (id: string) => {
    try {
      set({ isLoading: true });
      
      const response = await api.delete(`/projects/${id}`);
      
      if (response.data.success) {
        // 从项目列表中移除
        set((state) => ({
          projects: state.projects.filter(p => p.id !== id),
          currentProject: state.currentProject?.id === id ? null : state.currentProject,
          isLoading: false,
        }));
      } else {
        throw new Error(response.data.message || '删除项目失败');
      }
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.error || error.message || '删除项目失败');
    }
  },

  updateProjectProgress: async (id: string, progress: number) => {
    try {
      const response = await api.patch(`/projects/${id}/progress`, { progress });
      
      if (response.data.success) {
        const updatedProject = response.data.data;
        
        // 更新项目列表和当前项目
        set((state) => ({
          projects: state.projects.map(p => p.id === id ? updatedProject : p),
          currentProject: state.currentProject?.id === id ? updatedProject : state.currentProject,
        }));
      } else {
        throw new Error(response.data.message || '更新项目进度失败');
      }
    } catch (error: any) {
      throw new Error(error.response?.data?.error || error.message || '更新项目进度失败');
    }
  },

  setFilters: (filters: Partial<ProjectQueryParams>) => {
    set((state) => ({
      filters: { ...state.filters, ...filters },
    }));
  },

  clearCurrentProject: () => {
    set({ currentProject: null });
  },
}));