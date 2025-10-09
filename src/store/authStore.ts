import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User } from '../types';
import api from '../lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      login: async (username: string, password: string) => {
        try {
          set({ isLoading: true });
          const response = await api.post('/auth/login', { username, password });
          
          if (response.data.success) {
            const { token, user } = response.data.data;
            
            // 保存到localStorage
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            
            set({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            throw new Error(response.data.message || '登录失败');
          }
        } catch (error: any) {
          set({ isLoading: false });
          throw new Error(error.response?.data?.error || error.message || '登录失败');
        }
      },

      register: async (email: string, password: string, name: string) => {
        try {
          set({ isLoading: true });
          const response = await api.post('/auth/register', { email, password, username: name });
          
          if (response.data.success) {
            const { token, user } = response.data.data;
            
            // 保存到localStorage
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            
            set({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            throw new Error(response.data.message || '注册失败');
          }
        } catch (error: any) {
          set({ isLoading: false });
          throw new Error(error.response?.data?.error || error.message || '注册失败');
        }
      },

      logout: () => {
        // 清除localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
      },

      updateUser: (userData: Partial<User>) => {
        const currentUser = get().user;
        if (currentUser) {
          const updatedUser = { ...currentUser, ...userData };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          set({ user: updatedUser });
        }
      },

      checkAuth: async () => {
        try {
          const token = localStorage.getItem('token');
          if (!token) {
            set({ isAuthenticated: false, user: null, token: null });
            return;
          }

          set({ isLoading: true });
          const response = await api.get('/auth/me');
          
          if (response.data.success) {
            const user = response.data.data;
            localStorage.setItem('user', JSON.stringify(user));
            
            set({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            // Token无效，清除认证状态
            get().logout();
          }
        } catch (error) {
          // Token无效或网络错误，清除认证状态
          get().logout();
          set({ isLoading: false });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);