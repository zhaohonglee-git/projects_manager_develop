import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { message } from 'antd';
import Login from '../../src/pages/Login';
import { useAuthStore } from '../../src/store/authStore';

// Mock antd message
jest.mock('antd', () => ({
  ...jest.requireActual('antd'),
  message: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock react-router-dom
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: null }),
}));

// Mock auth store
const mockLogin = jest.fn();
const mockRegister = jest.fn();
jest.mock('../../src/store/authStore', () => ({
  useAuthStore: jest.fn(),
}));

const mockUseAuthStore = useAuthStore as jest.MockedFunction<typeof useAuthStore>;

const renderLogin = () => {
  return render(
    <BrowserRouter>
      <Login />
    </BrowserRouter>
  );
};

describe('Login Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuthStore.mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      login: mockLogin,
      register: mockRegister,
      logout: jest.fn(),
      updateUser: jest.fn(),
      checkAuth: jest.fn(),
    });
  });

  describe('Rendering', () => {
    it('should render login form by default', () => {
      renderLogin();
      
      expect(screen.getByText('项目管理台账系统')).toBeInTheDocument();
      expect(screen.getByText('高效管理您的项目进度')).toBeInTheDocument();
      expect(screen.getByText('登录')).toBeInTheDocument();
      expect(screen.getByText('注册')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入邮箱')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请输入密码')).toBeInTheDocument();
    });

    it('should switch to register form when register tab is clicked', async () => {
      const user = userEvent.setup();
      renderLogin();
      
      await user.click(screen.getByText('注册'));
      
      expect(screen.getByPlaceholderText('请输入姓名')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('请确认密码')).toBeInTheDocument();
    });
  });

  describe('Login Form', () => {
    it('should validate required fields', async () => {
      const user = userEvent.setup();
      renderLogin();
      
      const loginButton = screen.getByRole('button', { name: '登录' });
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(screen.getByText('请输入邮箱')).toBeInTheDocument();
        expect(screen.getByText('请输入密码')).toBeInTheDocument();
      });
    });

    it('should validate email format', async () => {
      const user = userEvent.setup();
      renderLogin();
      
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      await user.type(emailInput, 'invalid-email');
      
      const loginButton = screen.getByRole('button', { name: '登录' });
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(screen.getByText('请输入有效的邮箱地址')).toBeInTheDocument();
      });
    });

    it('should validate password length', async () => {
      const user = userEvent.setup();
      renderLogin();
      
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      await user.type(passwordInput, '123');
      
      const loginButton = screen.getByRole('button', { name: '登录' });
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(screen.getByText('密码至少6位')).toBeInTheDocument();
      });
    });

    it('should call login function with correct data on valid form submission', async () => {
      const user = userEvent.setup();
      mockLogin.mockResolvedValue(undefined);
      renderLogin();
      
      const usernameInput = screen.getByPlaceholderText('请输入用户名');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const loginButton = screen.getByRole('button', { name: '登录' });
      
      await user.type(usernameInput, 'testuser');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith('testuser', 'password123');
      });
    });

    it('should show success message and navigate on successful login', async () => {
      const user = userEvent.setup();
      mockLogin.mockResolvedValue(undefined);
      renderLogin();
      
      const usernameInput = screen.getByPlaceholderText('请输入用户名');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const loginButton = screen.getByRole('button', { name: '登录' });
      
      await user.type(usernameInput, 'testuser');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(message.success).toHaveBeenCalledWith('登录成功！');
        expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
      });
    });

    it('should show error message on login failure', async () => {
      const user = userEvent.setup();
      const errorMessage = '登录失败：用户名或密码错误';
      mockLogin.mockRejectedValue(new Error(errorMessage));
      renderLogin();
      
      const usernameInput = screen.getByPlaceholderText('请输入用户名');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const loginButton = screen.getByRole('button', { name: '登录' });
      
      await user.type(usernameInput, 'testuser');
      await user.type(passwordInput, 'wrongpassword');
      await user.click(loginButton);
      
      await waitFor(() => {
        expect(message.error).toHaveBeenCalledWith(errorMessage);
      });
    });
  });

  describe('Register Form', () => {
    beforeEach(async () => {
      const user = userEvent.setup();
      renderLogin();
      await user.click(screen.getByText('注册'));
    });

    it('should validate required fields in register form', async () => {
      const user = userEvent.setup();
      
      const registerButton = screen.getByRole('button', { name: '注册' });
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(screen.getByText('请输入姓名')).toBeInTheDocument();
        expect(screen.getByText('请输入邮箱')).toBeInTheDocument();
        expect(screen.getByText('请输入密码')).toBeInTheDocument();
        expect(screen.getByText('请确认密码')).toBeInTheDocument();
      });
    });

    it('should validate name length', async () => {
      const user = userEvent.setup();
      
      const nameInput = screen.getByPlaceholderText('请输入姓名');
      await user.type(nameInput, 'A');
      
      const registerButton = screen.getByRole('button', { name: '注册' });
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(screen.getByText('姓名至少2位')).toBeInTheDocument();
      });
    });

    it('should show error when passwords do not match', async () => {
      const user = userEvent.setup();
      
      const nameInput = screen.getByPlaceholderText('请输入姓名');
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const confirmPasswordInput = screen.getByPlaceholderText('请确认密码');
      const registerButton = screen.getByRole('button', { name: '注册' });
      
      await user.type(nameInput, 'Test User');
      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'differentpassword');
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(message.error).toHaveBeenCalledWith('两次输入的密码不一致');
      });
    });

    it('should call register function with correct data on valid form submission', async () => {
      const user = userEvent.setup();
      mockRegister.mockResolvedValue(undefined);
      
      const nameInput = screen.getByPlaceholderText('请输入姓名');
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const confirmPasswordInput = screen.getByPlaceholderText('请确认密码');
      const registerButton = screen.getByRole('button', { name: '注册' });
      
      await user.type(nameInput, 'Test User');
      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(mockRegister).toHaveBeenCalledWith('test@example.com', 'password123', 'Test User');
      });
    });

    it('should show success message and navigate on successful registration', async () => {
      const user = userEvent.setup();
      mockRegister.mockResolvedValue(undefined);
      
      const nameInput = screen.getByPlaceholderText('请输入姓名');
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const confirmPasswordInput = screen.getByPlaceholderText('请确认密码');
      const registerButton = screen.getByRole('button', { name: '注册' });
      
      await user.type(nameInput, 'Test User');
      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(message.success).toHaveBeenCalledWith('注册成功！');
        expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
      });
    });

    it('should show error message on registration failure', async () => {
      const user = userEvent.setup();
      const errorMessage = '注册失败：邮箱已存在';
      mockRegister.mockRejectedValue(new Error(errorMessage));
      
      const nameInput = screen.getByPlaceholderText('请输入姓名');
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const confirmPasswordInput = screen.getByPlaceholderText('请确认密码');
      const registerButton = screen.getByRole('button', { name: '注册' });
      
      await user.type(nameInput, 'Test User');
      await user.type(emailInput, 'existing@example.com');
      await user.type(passwordInput, 'password123');
      await user.type(confirmPasswordInput, 'password123');
      await user.click(registerButton);
      
      await waitFor(() => {
        expect(message.error).toHaveBeenCalledWith(errorMessage);
      });
    });
  });

  describe('Loading State', () => {
    it('should show loading state during login', async () => {
      const user = userEvent.setup();
      // Mock a delayed login
      mockLogin.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 1000)));
      
      mockUseAuthStore.mockReturnValue({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: true,
        login: mockLogin,
        register: mockRegister,
        logout: jest.fn(),
        updateUser: jest.fn(),
        checkAuth: jest.fn(),
      });
      
      renderLogin();
      
      const emailInput = screen.getByPlaceholderText('请输入邮箱');
      const passwordInput = screen.getByPlaceholderText('请输入密码');
      const loginButton = screen.getByRole('button', { name: '登录' });
      
      await user.type(emailInput, 'test@example.com');
      await user.type(passwordInput, 'password123');
      await user.click(loginButton);
      
      // Button should show loading state
      expect(loginButton).toHaveClass('ant-btn-loading');
    });
  });
});