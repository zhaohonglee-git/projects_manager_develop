import { User, UserRole } from '../types';
import api from '../lib/api';

interface CreateUserData {
  email: string;
  username: string;
  password: string;
  name: string;
  role: UserRole;
}

interface UpdateUserData {
  email?: string;
  username?: string;
  password?: string;
  name?: string;
  role?: UserRole;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const userService = {
  // 获取所有用户列表
  async getAllUsers(): Promise<{ data: User[] }> {
    const response = await api.get('/users');
    return { data: response.data };
  },

  // 根据ID获取用户
  async getUserById(id: string): Promise<User> {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // 搜索用户
  async searchUsers(query: string): Promise<User[]> {
    const response = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  // 创建用户 (仅管理员)
  async createUser(userData: CreateUserData): Promise<ApiResponse<User>> {
    const response = await api.post('/users', userData);
    return response.data;
  },

  // 更新用户 (仅管理员)
  async updateUser(id: string, userData: UpdateUserData): Promise<ApiResponse<User>> {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },

  // 删除用户 (仅管理员)
  async deleteUser(id: string): Promise<ApiResponse<void>> {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  // 兼容旧方法名
  async getUsers(): Promise<User[]> {
    const response = await this.getAllUsers();
    return response.data;
  },
};

export type { CreateUserData, UpdateUserData };