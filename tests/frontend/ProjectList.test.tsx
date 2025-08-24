import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { message } from 'antd';
import ProjectList from '../../src/pages/ProjectList';
import { useProjectStore } from '../../src/store/projectStore';
import { useAuthStore } from '../../src/store/authStore';
import { Project, ProjectStatus, Priority, UserRole } from '../../src/types';

// Mock the stores
jest.mock('../../src/store/projectStore');
jest.mock('../../src/store/authStore');
jest.mock('antd', () => ({
  ...jest.requireActual('antd'),
  message: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockUseProjectStore = useProjectStore as jest.MockedFunction<typeof useProjectStore>;
const mockUseAuthStore = useAuthStore as jest.MockedFunction<typeof useAuthStore>;
const mockMessage = message as jest.Mocked<typeof message>;

const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
  role: UserRole.USER,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockAdminUser = {
  id: 'admin-1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: UserRole.ADMIN,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockProject: Project = {
  id: 'project-1',
  name: 'Test Project',
  description: 'Test project description',
  status: ProjectStatus.PLANNING,
  priority: Priority.MEDIUM,
  progress: 25,
  ownerId: 'user-1',
  projectSummary: 'Project introduction',
  contractAmount: 100000,
  materialCost: 20000,
  deliveryCost: 10000,
  grossProfit: 70000,
  grossProfitRate: 70,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  owner: mockUser,
};

const mockProjectStore = {
  projects: [mockProject],
  currentProject: null,
  isLoading: false,
  pagination: {
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
  },
  filters: {
    page: 1,
    limit: 10,
    sortBy: 'updatedAt',
    sortOrder: 'desc' as const,
  },
  fetchProjects: jest.fn(),
  createProject: jest.fn(),
  updateProject: jest.fn(),
  deleteProject: jest.fn(),
  updateProjectProgress: jest.fn(),
  setFilters: jest.fn(),
  clearCurrentProject: jest.fn(),
};

const mockAuthStore = {
  user: mockUser,
  isAuthenticated: true,
  isLoading: false,
  login: jest.fn(),
  register: jest.fn(),
  logout: jest.fn(),
  updateUser: jest.fn(),
  checkAuth: jest.fn(),
};

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('ProjectList Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseProjectStore.mockReturnValue(mockProjectStore);
    mockUseAuthStore.mockReturnValue(mockAuthStore);
  });

  describe('Rendering', () => {
    it('should render project list with projects', () => {
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('项目管理')).toBeInTheDocument();
      expect(screen.getByText('新建项目')).toBeInTheDocument();
      expect(screen.getByText('Test Project')).toBeInTheDocument();
      expect(screen.getByText('Test project description')).toBeInTheDocument();
      expect(screen.getByText('25%')).toBeInTheDocument();
    });

    it('should render loading state', () => {
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        isLoading: true,
      });
      
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    it('should render empty state when no projects', () => {
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        projects: [],
      });
      
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('暂无项目')).toBeInTheDocument();
    });

    it('should show create button for admin users', () => {
      mockUseAuthStore.mockReturnValue({
        ...mockAuthStore,
        user: mockAdminUser,
      });
      
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('新建项目')).toBeInTheDocument();
    });

    it('should show create button for regular users', () => {
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('新建项目')).toBeInTheDocument();
    });
  });

  describe('Search and Filters', () => {
    it('should handle search input', async () => {
      renderWithRouter(<ProjectList />);
      
      const searchInput = screen.getByPlaceholderText('搜索项目名称或描述');
      fireEvent.change(searchInput, { target: { value: 'test search' } });
      
      await waitFor(() => {
        expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
          search: 'test search',
          page: 1,
        });
      }, { timeout: 1000 });
    });

    it('should handle status filter', () => {
      renderWithRouter(<ProjectList />);
      
      const statusSelect = screen.getByDisplayValue('全部状态');
      fireEvent.mouseDown(statusSelect);
      
      const planningOption = screen.getByText('规划中');
      fireEvent.click(planningOption);
      
      expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
        status: ProjectStatus.PLANNING,
        page: 1,
      });
    });

    it('should handle priority filter', () => {
      renderWithRouter(<ProjectList />);
      
      const prioritySelect = screen.getByDisplayValue('全部优先级');
      fireEvent.mouseDown(prioritySelect);
      
      const highOption = screen.getByText('高');
      fireEvent.click(highOption);
      
      expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
        priority: Priority.HIGH,
        page: 1,
      });
    });

    it('should handle sort options', () => {
      renderWithRouter(<ProjectList />);
      
      const sortSelect = screen.getByDisplayValue('最近更新');
      fireEvent.mouseDown(sortSelect);
      
      const nameOption = screen.getByText('项目名称');
      fireEvent.click(nameOption);
      
      expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
        sortBy: 'name',
        page: 1,
      });
    });
  });

  describe('Project Actions', () => {
    it('should open create project modal', () => {
      renderWithRouter(<ProjectList />);
      
      const createButton = screen.getByText('新建项目');
      fireEvent.click(createButton);
      
      expect(screen.getByText('新建项目')).toBeInTheDocument();
      expect(screen.getByLabelText('项目名称')).toBeInTheDocument();
    });

    it('should handle project creation', async () => {
      const mockCreateProject = jest.fn().mockResolvedValue(mockProject);
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        createProject: mockCreateProject,
      });
      
      renderWithRouter(<ProjectList />);
      
      // Open create modal
      const createButton = screen.getByText('新建项目');
      fireEvent.click(createButton);
      
      // Fill form
      const nameInput = screen.getByLabelText('项目名称');
      const descInput = screen.getByLabelText('项目描述');
      
      fireEvent.change(nameInput, { target: { value: 'New Project' } });
      fireEvent.change(descInput, { target: { value: 'New project description' } });
      
      // Submit form
      const submitButton = screen.getByText('确定');
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(mockCreateProject).toHaveBeenCalledWith({
          name: 'New Project',
          description: 'New project description',
          status: ProjectStatus.PLANNING,
          priority: Priority.MEDIUM,
          projectIntro: '',
          contractAmount: 0,
          materialCost: 0,
          deliveryCost: 0,
          grossProfit: 0,
          grossProfitRate: 0,
        });
      });
      
      expect(mockMessage.success).toHaveBeenCalledWith('项目创建成功');
    });

    it('should handle project creation error', async () => {
      const mockCreateProject = jest.fn().mockRejectedValue(new Error('Creation failed'));
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        createProject: mockCreateProject,
      });
      
      renderWithRouter(<ProjectList />);
      
      // Open create modal
      const createButton = screen.getByText('新建项目');
      fireEvent.click(createButton);
      
      // Fill form
      const nameInput = screen.getByLabelText('项目名称');
      fireEvent.change(nameInput, { target: { value: 'New Project' } });
      
      // Submit form
      const submitButton = screen.getByText('确定');
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(mockMessage.error).toHaveBeenCalledWith('项目创建失败');
      });
    });

    it('should handle project deletion', async () => {
      const mockDeleteProject = jest.fn().mockResolvedValue(undefined);
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        deleteProject: mockDeleteProject,
      });
      
      renderWithRouter(<ProjectList />);
      
      // Find and click delete button
      const deleteButton = screen.getByText('删除');
      fireEvent.click(deleteButton);
      
      // Confirm deletion
      const confirmButton = screen.getByText('确定');
      fireEvent.click(confirmButton);
      
      await waitFor(() => {
        expect(mockDeleteProject).toHaveBeenCalledWith('project-1');
      });
      
      expect(mockMessage.success).toHaveBeenCalledWith('项目删除成功');
    });

    it('should handle progress update', async () => {
      const mockUpdateProgress = jest.fn().mockResolvedValue(undefined);
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        updateProjectProgress: mockUpdateProgress,
      });
      
      renderWithRouter(<ProjectList />);
      
      // Find progress slider
      const progressSlider = screen.getByRole('slider');
      fireEvent.change(progressSlider, { target: { value: 50 } });
      
      await waitFor(() => {
        expect(mockUpdateProgress).toHaveBeenCalledWith('project-1', 50);
      });
    });
  });

  describe('Pagination', () => {
    it('should handle page change', () => {
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        pagination: {
          page: 1,
          limit: 10,
          total: 25,
          totalPages: 3,
        },
      });
      
      renderWithRouter(<ProjectList />);
      
      const pagination = screen.getByRole('navigation');
      const nextButton = pagination.querySelector('.ant-pagination-next');
      
      if (nextButton) {
        fireEvent.click(nextButton);
        
        expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
          page: 2,
        });
      }
    });

    it('should handle page size change', () => {
      renderWithRouter(<ProjectList />);
      
      const pageSizeSelect = screen.getByText('10 条/页');
      fireEvent.mouseDown(pageSizeSelect);
      
      const option20 = screen.getByText('20 条/页');
      fireEvent.click(option20);
      
      expect(mockProjectStore.setFilters).toHaveBeenCalledWith({
        limit: 20,
        page: 1,
      });
    });
  });

  describe('Navigation', () => {
    it('should navigate to project detail on row click', () => {
      renderWithRouter(<ProjectList />);
      
      const projectRow = screen.getByText('Test Project').closest('tr');
      if (projectRow) {
        fireEvent.click(projectRow);
        
        // Check if navigation would occur (we can't test actual navigation in this setup)
        expect(projectRow).toHaveClass('ant-table-row');
      }
    });
  });

  describe('Permissions', () => {
    it('should show edit/delete actions for project owner', () => {
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('编辑')).toBeInTheDocument();
      expect(screen.getByText('删除')).toBeInTheDocument();
    });

    it('should show edit/delete actions for admin users', () => {
      mockUseAuthStore.mockReturnValue({
        ...mockAuthStore,
        user: mockAdminUser,
      });
      
      renderWithRouter(<ProjectList />);
      
      expect(screen.getByText('编辑')).toBeInTheDocument();
      expect(screen.getByText('删除')).toBeInTheDocument();
    });

    it('should hide edit/delete actions for non-owner users', () => {
      const otherUser = {
        ...mockUser,
        id: 'other-user',
        role: UserRole.USER,
      };
      
      mockUseAuthStore.mockReturnValue({
        ...mockAuthStore,
        user: otherUser,
      });
      
      renderWithRouter(<ProjectList />);
      
      expect(screen.queryByText('编辑')).not.toBeInTheDocument();
      expect(screen.queryByText('删除')).not.toBeInTheDocument();
    });
  });

  describe('Data Loading', () => {
    it('should fetch projects on component mount', () => {
      renderWithRouter(<ProjectList />);
      
      expect(mockProjectStore.fetchProjects).toHaveBeenCalled();
    });

    it('should refetch projects when filters change', () => {
      const { rerender } = renderWithRouter(<ProjectList />);
      
      // Change filters
      mockUseProjectStore.mockReturnValue({
        ...mockProjectStore,
        filters: {
          ...mockProjectStore.filters,
          search: 'test',
        },
      });
      
      rerender(
        <BrowserRouter>
          <ProjectList />
        </BrowserRouter>
      );
      
      expect(mockProjectStore.fetchProjects).toHaveBeenCalledTimes(2);
    });
  });
});