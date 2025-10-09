import React, { useState } from 'react';
import {
  Layout as AntLayout,
  Menu,
  Button,
  Avatar,
  Dropdown,
  Space,
  Typography,
} from 'antd';
import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ProjectOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  DashboardOutlined,
  ImportOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { UserRole } from '../types';

const { Header, Sider, Content } = AntLayout;
const { Title } = Typography;

interface LayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<LayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '设置',
      onClick: () => navigate('/settings'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  const sideMenuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表板',
      onClick: () => navigate('/dashboard'),
    },
    {
      key: '/projects',
      icon: <ProjectOutlined />,
      label: '项目管理',
      onClick: () => navigate('/projects'),
    },
    ...(user?.role === UserRole.ADMIN ? [
      {
        key: '/admin',
        icon: <SettingOutlined />,
        label: '系统管理',
        children: [
          {
            key: '/admin/users',
            label: '用户管理',
            onClick: () => navigate('/admin/users'),
          },
          // {
          //   key: '/admin/import',
          //   label: '数据导入',
          //   icon: <ImportOutlined />,
          //   onClick: () => navigate('/admin/import'),
          // },
        ],
      },
    ] : []),
  ];

  const getSelectedKeys = () => {
    const path = location.pathname;
    if (path.startsWith('/projects')) {
      return ['/projects'];
    }
    if (path.startsWith('/admin')) {
      return [path];
    }
    return [path];
  };

  const getOpenKeys = () => {
    const path = location.pathname;
    if (path.startsWith('/admin')) {
      return ['/admin'];
    }
    return [];
  };

  return (
    <AntLayout className="min-h-screen">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        className="bg-white shadow-md"
        width={240}
      >
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center">
            <ProjectOutlined className="text-2xl text-blue-600 mr-2" />
            {!collapsed && (
              <Title level={4} className="m-0 text-gray-800">
                项目管理
              </Title>
            )}
          </div>
        </div>
        <Menu
          mode="inline"
          selectedKeys={getSelectedKeys()}
          defaultOpenKeys={getOpenKeys()}
          items={sideMenuItems}
          className="border-r-0"
        />
      </Sider>
      
      <AntLayout>
        <Header className="bg-white shadow-sm px-4 flex justify-between items-center">
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            className="text-lg"
          />
          
          <Space>
            <span className="text-gray-600">欢迎，{user?.name}</span>
            <Dropdown
              menu={{ items: userMenuItems }}
              placement="bottomRight"
              arrow
            >
              <Button type="text" className="flex items-center">
                <Avatar size="small" icon={<UserOutlined />} className="mr-2" />
                <span>{user?.name}</span>
              </Button>
            </Dropdown>
          </Space>
        </Header>
        
        <Content className="bg-gray-50 min-h-screen">
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  );
};

export default AppLayout;