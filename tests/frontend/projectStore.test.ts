import { act, renderHook } from '@testing-library/react';
import { useProjectStore } from '../../src/store/projectStore';
import api from '../../src/lib/api';
import { Project, ProjectStatus, Priority, UserRole } from '../../src/types';

// Mock the API
jest.mock('../../src/lib/api');
const mockApi = api as jest.Mocked<typeof api>;

const mockProject: Project = {
  id: 'project-1',
  name: 'Test Project',
  description: 'Test project description',
  status: ProjectStatus.PLANNING,
  priority: Priority.MEDIUM,
  progress: 0,
  ownerId: 'user-1',
  projectSummary: 'Project introduction',
  contractAmount: 100000,
  materialCost: 20000,
  deliveryCost: 10000,
  grossProfit: 70000,
  grossProfitRate: 70,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  owner: {
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
    role: UserRole.USER,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
};

const mockPaginatedResponse = {
  success: true,
  data: [mockProject],
  pagination: {
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
  },
};

const mockProjectResponse = {
  success: true,
  data: mockProject,
};

describe('Project Store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset store state
    useProjectStore.setState({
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
    });
  });

  describe('fetchProjects', () => {
    it('should fetch projects successfully', async () => {
      mockApi.get.mockResolvedValue({ data: mockPaginatedResponse });
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        await result.current.fetchProjects();
      });
      
      expect(mockApi.get).toHaveBeenCalledWith('/projects', {
        params: {
          page: 1,
          limit: 10,
          sortBy: 'updatedAt',
          sortOrder: 'desc',
        },
      });
      
      expect(result.current.projects).toEqual([mockProject]);
      expect(result.current.pagination).toEqual(mockPaginatedResponse.pagination);
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle fetch projects error', async () => {
      const errorMessage = 'Network error';
      mockApi.get.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.fetchProjects();
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
      
      expect(result.current.isLoading).toBe(false);
      expect(result.current.projects).toEqual([]);
    });

    it('should fetch projects with custom parameters', async () => {
      mockApi.get.mockResolvedValue({ data: mockPaginatedResponse });
      
      const { result } = renderHook(() => useProjectStore());
      
      const customParams = {
        page: 2,
        limit: 20,
        search: 'test',
        status: ProjectStatus.IN_PROGRESS,
      };
      
      await act(async () => {
        await result.current.fetchProjects(customParams);
      });
      
      expect(mockApi.get).toHaveBeenCalledWith('/projects', {
        params: {
          page: 2,
          limit: 20,
          sortBy: 'updatedAt',
          sortOrder: 'desc',
          search: 'test',
          status: ProjectStatus.IN_PROGRESS,
        },
      });
    });
  });

  describe('fetchProject', () => {
    it('should fetch single project successfully', async () => {
      mockApi.get.mockResolvedValue({ data: mockProjectResponse });
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        await result.current.fetchProject('project-1');
      });
      
      expect(mockApi.get).toHaveBeenCalledWith('/projects/project-1');
      expect(result.current.currentProject).toEqual(mockProject);
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle fetch project error', async () => {
      const errorMessage = 'Project not found';
      mockApi.get.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.fetchProject('non-existent');
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
      
      expect(result.current.isLoading).toBe(false);
      expect(result.current.currentProject).toBeNull();
    });
  });

  describe('createProject', () => {
    const createProjectData = {
      name: 'New Project',
      description: 'New project description',
      status: ProjectStatus.PLANNING,
      priority: Priority.HIGH,
      projectSummary: 'New project intro',
      contractAmount: 150000,
      materialCost: 30000,
      deliveryCost: 15000,
      grossProfit: 105000,
      grossProfitRate: 70,
    };

    it('should create project successfully', async () => {
      const newProject = { ...mockProject, ...createProjectData, id: 'new-project' };
      mockApi.post.mockResolvedValue({ data: { success: true, data: newProject } });
      
      const { result } = renderHook(() => useProjectStore());
      
      // Set initial projects
      act(() => {
        useProjectStore.setState({ projects: [mockProject] });
      });
      
      let createdProject: Project;
      await act(async () => {
        createdProject = await result.current.createProject(createProjectData);
      });
      
      expect(mockApi.post).toHaveBeenCalledWith('/projects', createProjectData);
      expect(createdProject!).toEqual(newProject);
      expect(result.current.projects).toEqual([newProject, mockProject]);
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle create project error', async () => {
      const errorMessage = 'Validation failed';
      mockApi.post.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.createProject(createProjectData);
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
      
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('updateProject', () => {
    const updateData = {
      name: 'Updated Project',
      status: ProjectStatus.IN_PROGRESS,
      progress: 50,
    };

    it('should update project successfully', async () => {
      const updatedProject = { ...mockProject, ...updateData };
      mockApi.put.mockResolvedValue({ data: { success: true, data: updatedProject } });
      
      const { result } = renderHook(() => useProjectStore());
      
      // Set initial projects and current project
      act(() => {
        useProjectStore.setState({ 
          projects: [mockProject], 
          currentProject: mockProject 
        });
      });
      
      let updated: Project;
      await act(async () => {
        updated = await result.current.updateProject('project-1', updateData);
      });
      
      expect(mockApi.put).toHaveBeenCalledWith('/projects/project-1', updateData);
      expect(updated!).toEqual(updatedProject);
      expect(result.current.projects[0]).toEqual(updatedProject);
      expect(result.current.currentProject).toEqual(updatedProject);
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle update project error', async () => {
      const errorMessage = 'Update failed';
      mockApi.put.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.updateProject('project-1', updateData);
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
      
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('deleteProject', () => {
    it('should delete project successfully', async () => {
      mockApi.delete.mockResolvedValue({ data: { success: true } });
      
      const { result } = renderHook(() => useProjectStore());
      
      // Set initial projects and current project
      act(() => {
        useProjectStore.setState({ 
          projects: [mockProject], 
          currentProject: mockProject 
        });
      });
      
      await act(async () => {
        await result.current.deleteProject('project-1');
      });
      
      expect(mockApi.delete).toHaveBeenCalledWith('/projects/project-1');
      expect(result.current.projects).toEqual([]);
      expect(result.current.currentProject).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });

    it('should handle delete project error', async () => {
      const errorMessage = 'Delete failed';
      mockApi.delete.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.deleteProject('project-1');
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
      
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('updateProjectProgress', () => {
    it('should update project progress successfully', async () => {
      const updatedProject = { ...mockProject, progress: 75 };
      mockApi.patch.mockResolvedValue({ data: { success: true, data: updatedProject } });
      
      const { result } = renderHook(() => useProjectStore());
      
      // Set initial projects and current project
      act(() => {
        useProjectStore.setState({ 
          projects: [mockProject], 
          currentProject: mockProject 
        });
      });
      
      await act(async () => {
        await result.current.updateProjectProgress('project-1', 75);
      });
      
      expect(mockApi.patch).toHaveBeenCalledWith('/projects/project-1/progress', { progress: 75 });
      expect(result.current.projects[0].progress).toBe(75);
      expect(result.current.currentProject?.progress).toBe(75);
    });

    it('should handle update progress error', async () => {
      const errorMessage = 'Progress update failed';
      mockApi.patch.mockRejectedValue(new Error(errorMessage));
      
      const { result } = renderHook(() => useProjectStore());
      
      await act(async () => {
        try {
          await result.current.updateProjectProgress('project-1', 75);
        } catch (error: any) {
          expect(error.message).toBe(errorMessage);
        }
      });
    });
  });

  describe('setFilters', () => {
    it('should update filters correctly', () => {
      const { result } = renderHook(() => useProjectStore());
      
      act(() => {
        result.current.setFilters({ page: 2, search: 'test' });
      });
      
      expect(result.current.filters).toEqual({
        page: 2,
        limit: 10,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
        search: 'test',
      });
    });
  });

  describe('clearCurrentProject', () => {
    it('should clear current project', () => {
      const { result } = renderHook(() => useProjectStore());
      
      // Set current project
      act(() => {
        useProjectStore.setState({ currentProject: mockProject });
      });
      
      expect(result.current.currentProject).toEqual(mockProject);
      
      act(() => {
        result.current.clearCurrentProject();
      });
      
      expect(result.current.currentProject).toBeNull();
    });
  });
});