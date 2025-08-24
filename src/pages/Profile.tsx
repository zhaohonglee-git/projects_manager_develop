import React, { useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Avatar,
  Space,
  Divider,
  message,
  Row,
  Col,
  Statistic,
  Tag,
} from 'antd';
import {
  UserOutlined,
  EditOutlined,
  LockOutlined,
  SaveOutlined,
  ProjectOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import { UserRole } from '../types';

const Profile: React.FC = () => {
  const { user, updateUser } = useAuthStore();
  const [editMode, setEditMode] = useState(false);
  const [passwordMode, setPasswordMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  React.useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        name: user.name,
        email: user.email,
      });
      fetchUserStats();
    }
  }, [user]);

  const fetchUserStats = async () => {
    try {
      setStatsLoading(true);
      const response = await api.get('/users/stats/overview');
      setStats(response.data.data);
    } catch (error: any) {
      console.error('获取用户统计失败:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleProfileUpdate = async (values: any) => {
    try {
      setLoading(true);
      const response = await api.put('/users/profile', {
        name: values.name,
      });
      
      updateUser(response.data.data);
      message.success('个人信息更新成功！');
      setEditMode(false);
    } catch (error: any) {
      message.error(error.response?.data?.message || '更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (values: any) => {
    try {
      setPasswordLoading(true);
      await api.put('/users/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      
      message.success('密码修改成功！');
      setPasswordMode(false);
      passwordForm.resetFields();
    } catch (error: any) {
      message.error(error.response?.data?.message || '密码修改失败');
    } finally {
      setPasswordLoading(false);
    }
  };

  const getRoleText = (role: UserRole) => {
    return role === UserRole.ADMIN ? '管理员' : '普通用户';
  };

  const getRoleColor = (role: UserRole) => {
    return role === UserRole.ADMIN ? 'red' : 'blue';
  };

  if (!user) {
    return (
      <div className="p-6">
        <Card>
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">用户信息加载中...</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6">
      <Row gutter={24}>
        {/* 左侧个人信息 */}
        <Col span={16}>
          <Card title="个人信息" className="mb-6">
            <div className="mb-6">
              <Row align="middle" gutter={16}>
                <Col>
                  <Avatar size={80} icon={<UserOutlined />} />
                </Col>
                <Col>
                  <div>
                    <h2 className="text-xl font-bold mb-2">{user.name}</h2>
                    <p className="text-gray-500 mb-2">{user.email}</p>
                    <Tag color={getRoleColor(user.role)}>
                      {getRoleText(user.role)}
                    </Tag>
                  </div>
                </Col>
              </Row>
            </div>

            <Divider />

            {!editMode ? (
              <div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    姓名
                  </label>
                  <p className="text-base">{user.name}</p>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    邮箱
                  </label>
                  <p className="text-base">{user.email}</p>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    角色
                  </label>
                  <Tag color={getRoleColor(user.role)}>
                    {getRoleText(user.role)}
                  </Tag>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    注册时间
                  </label>
                  <p className="text-base">
                    {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </p>
                </div>
                <Space>
                  <Button
                    type="primary"
                    icon={<EditOutlined />}
                    onClick={() => setEditMode(true)}
                  >
                    编辑信息
                  </Button>
                  <Button
                    icon={<LockOutlined />}
                    onClick={() => setPasswordMode(true)}
                  >
                    修改密码
                  </Button>
                </Space>
              </div>
            ) : (
              <Form
                form={profileForm}
                layout="vertical"
                onFinish={handleProfileUpdate}
              >
                <Form.Item
                  name="name"
                  label="姓名"
                  rules={[{ required: true, message: '请输入姓名' }]}
                >
                  <Input placeholder="请输入姓名" />
                </Form.Item>

                <Form.Item
                  name="email"
                  label="邮箱"
                >
                  <Input disabled placeholder="邮箱不可修改" />
                </Form.Item>

                <Form.Item>
                  <Space>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={loading}
                      icon={<SaveOutlined />}
                    >
                      保存
                    </Button>
                    <Button
                      onClick={() => {
                        setEditMode(false);
                        profileForm.setFieldsValue({
                          name: user.name,
                          email: user.email,
                        });
                      }}
                    >
                      取消
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            )}
          </Card>

          {/* 修改密码卡片 */}
          {passwordMode && (
            <Card title="修改密码">
              <Form
                form={passwordForm}
                layout="vertical"
                onFinish={handlePasswordChange}
              >
                <Form.Item
                  name="currentPassword"
                  label="当前密码"
                  rules={[{ required: true, message: '请输入当前密码' }]}
                >
                  <Input.Password placeholder="请输入当前密码" />
                </Form.Item>

                <Form.Item
                  name="newPassword"
                  label="新密码"
                  rules={[
                    { required: true, message: '请输入新密码' },
                    { min: 6, message: '密码至少6位' },
                  ]}
                >
                  <Input.Password placeholder="请输入新密码" />
                </Form.Item>

                <Form.Item
                  name="confirmPassword"
                  label="确认新密码"
                  dependencies={['newPassword']}
                  rules={[
                    { required: true, message: '请确认新密码' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('newPassword') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(new Error('两次输入的密码不一致'));
                      },
                    }),
                  ]}
                >
                  <Input.Password placeholder="请确认新密码" />
                </Form.Item>

                <Form.Item>
                  <Space>
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={passwordLoading}
                      icon={<SaveOutlined />}
                    >
                      修改密码
                    </Button>
                    <Button
                      onClick={() => {
                        setPasswordMode(false);
                        passwordForm.resetFields();
                      }}
                    >
                      取消
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            </Card>
          )}
        </Col>

        {/* 右侧统计信息 */}
        <Col span={8}>
          <Card title="项目统计" loading={statsLoading}>
            {stats && (
              <div>
                <Row gutter={16}>
                  <Col span={24} className="mb-4">
                    <Statistic
                      title="项目总数"
                      value={stats.totalProjects}
                      prefix={<ProjectOutlined />}
                    />
                  </Col>
                </Row>

                <Divider orientation="left">按状态分类</Divider>
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Statistic
                      title="LV2"
                      value={stats.projectsByStatus?.LV2 || 0}
                      valueStyle={{ color: '#1890ff' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV3"
                      value={stats.projectsByStatus?.LV3 || 0}
                      valueStyle={{ color: '#fa8c16' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV4"
                      value={stats.projectsByStatus?.LV4 || 0}
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV5"
                      value={stats.projectsByStatus?.LV5 || 0}
                      valueStyle={{ color: '#f5222d' }}
                    />
                  </Col>
                </Row>
                <Row gutter={[16, 16]} className="mt-4">
                  <Col span={12}>
                    <Statistic
                      title="LV6"
                      value={stats.projectsByStatus?.LV6 || 0}
                      valueStyle={{ color: '#722ed1' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV7"
                      value={stats.projectsByStatus?.LV7 || 0}
                      valueStyle={{ color: '#13c2c2' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV8"
                      value={stats.projectsByStatus?.LV8 || 0}
                      valueStyle={{ color: '#eb2f96' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="LV9"
                      value={stats.projectsByStatus?.LV9 || 0}
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </Col>
                </Row>

                <Divider orientation="left">按优先级分类</Divider>
                <Row gutter={[16, 16]}>
                  <Col span={12}>
                    <Statistic
                      title="低优先级"
                      value={stats.projectsByPriority?.LOW || 0}
                      valueStyle={{ color: '#52c41a' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="中优先级"
                      value={stats.projectsByPriority?.MEDIUM || 0}
                      valueStyle={{ color: '#1890ff' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="高优先级"
                      value={stats.projectsByPriority?.HIGH || 0}
                      valueStyle={{ color: '#fa8c16' }}
                    />
                  </Col>
                  <Col span={12}>
                    <Statistic
                      title="紧急"
                      value={stats.projectsByPriority?.URGENT || 0}
                      valueStyle={{ color: '#f5222d' }}
                    />
                  </Col>
                </Row>
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Profile;