import { User } from '../types';
import api from '../lib/api';

export const userService = {
  // 获取所有用户列表
  async getUsers(): Promise<User[]> {
    const response = await api.get('/users');
    return response.data;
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
};