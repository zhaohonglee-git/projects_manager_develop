import React, { useEffect, useState } from 'react';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Progress,
  Button,
  Space,
  Spin,
} from 'antd';
import {
  ProjectOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  PauseCircleOutlined,
  EyeOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';
import { Project, ProjectStatus, Priority } from '../types';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { projects, isLoading, fetchProjects } = useProjectStore();
  const [stats, setStats] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    fetchProjects({ limit: 10 }); // 获取最近的10个项目
    fetchUserStats();
  }, []);

  const fetchUserStats = async () => {
    try {
      setStatsLoading(true);
      const response = await api.get('/users/stats/overview');
      setStats(response.data.data);
    } catch (error: any) {
      console.error('获取统计数据失败:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const getStatusColor = (status: ProjectStatus) => {
    const colors = {
      [ProjectStatus.LV2]: 'blue',
      [ProjectStatus.LV3]: 'cyan',
      [ProjectStatus.LV4]: 'geekblue',
      [ProjectStatus.LV5]: 'purple',
      [ProjectStatus.LV6]: 'magenta',
      [ProjectStatus.LV7]: 'orange',
      [ProjectStatus.LV8]: 'gold',
      [ProjectStatus.LV9]: 'green',
    };
    return colors[status];
  };

  const getStatusText = (status: ProjectStatus) => {
    const texts = {
      [ProjectStatus.LV2]: 'Lv2',
      [ProjectStatus.LV3]: 'Lv3',
      [ProjectStatus.LV4]: 'Lv4',
      [ProjectStatus.LV5]: 'Lv5',
      [ProjectStatus.LV6]: 'Lv6',
      [ProjectStatus.LV7]: 'Lv7',
      [ProjectStatus.LV8]: 'Lv8',
      [ProjectStatus.LV9]: 'Lv9',
    };
    return texts[status];
  };

  const getPriorityColor = (priority: Priority) => {
    const colors = {
      [Priority.LOW]: 'green',
      [Priority.MEDIUM]: 'blue',
      [Priority.HIGH]: 'orange',
      [Priority.URGENT]: 'red',
    };
    return colors[priority];
  };

  const getPriorityText = (priority: Priority) => {
    const texts = {
      [Priority.LOW]: '低',
      [Priority.MEDIUM]: '中',
      [Priority.HIGH]: '高',
      [Priority.URGENT]: '紧急',
    };
    return texts[priority];
  };

  const recentProjectsColumns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: Project) => (
        <Button 
          type="link" 
          onClick={() => navigate(`/projects/${record.id}`)}
          className="p-0 h-auto"
        >
          {text}
        </Button>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: ProjectStatus) => (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: Priority) => (
        <Tag color={getPriorityColor(priority)}>
          {getPriorityText(priority)}
        </Tag>
      ),
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      render: (progress: number) => (
        <Progress percent={progress} size="small" />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_, record: Project) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => navigate(`/projects/${record.id}`)}
        >
          查看
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6">
      {/* 欢迎信息 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          欢迎回来，{user?.name}！
        </h1>
        <p className="text-gray-600">
          今天是 {dayjs().format('YYYY年MM月DD日')}，让我们开始高效的项目管理吧。
        </p>
      </div>

      {/* 统计卡片 */}
      <Row gutter={24} className="mb-6">
        <Col span={6}>
          <Card>
            <Statistic
              title="项目总数"
              value={stats?.totalProjects || 0}
              prefix={<ProjectOutlined />}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Lv5阶段"
              value={stats?.projectsByStatus?.LV5 || 0}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#fa8c16' }}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Lv9阶段"
              value={stats?.projectsByStatus?.LV9 || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
              loading={statsLoading}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="Lv2阶段"
              value={stats?.projectsByStatus?.LV2 || 0}
              prefix={<PauseCircleOutlined />}
              valueStyle={{ color: '#f5222d' }}
              loading={statsLoading}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={24}>
        {/* 最近项目 */}
        <Col span={16}>
          <Card 
            title="最近项目" 
            extra={
              <Button type="link" onClick={() => navigate('/projects')}>
                查看全部
              </Button>
            }
          >
            <Table
              columns={recentProjectsColumns}
              dataSource={projects.slice(0, 5)}
              rowKey="id"
              loading={isLoading}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>

        {/* 项目状态分布 */}
        <Col span={8}>
          <Card title="项目状态分布" loading={statsLoading}>
            {stats && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    Lv2阶段
                  </span>
                  <span className="font-semibold">
                    {stats.projectsByStatus?.LV2 || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center">
                    <div className="w-3 h-3 bg-cyan-500 rounded-full mr-2"></div>
                    Lv3阶段
                  </span>
                  <span className="font-semibold">
                    {stats.projectsByStatus?.LV3 || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center">
                    <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
                    Lv5阶段
                  </span>
                  <span className="font-semibold">
                    {stats.projectsByStatus?.LV5 || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center">
                    <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
                    Lv7阶段
                  </span>
                  <span className="font-semibold">
                    {stats.projectsByStatus?.LV7 || 0}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    Lv9阶段
                  </span>
                  <span className="font-semibold">
                    {stats.projectsByStatus?.LV9 || 0}
                  </span>
                </div>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* 快速操作 */}
      <Row gutter={24} className="mt-6">
        <Col span={24}>
          <Card title="快速操作">
            <Space size="large">
              <Button 
                type="primary" 
                icon={<ProjectOutlined />}
                onClick={() => navigate('/projects')}
              >
                查看所有项目
              </Button>
              <Button 
                icon={<ProjectOutlined />}
                onClick={() => navigate('/projects')}
              >
                创建新项目
              </Button>
              <Button 
                icon={<UserOutlined />}
                onClick={() => navigate('/profile')}
              >
                个人资料
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;