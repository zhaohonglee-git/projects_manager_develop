import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Tag,
  Modal,
  Form,
  DatePicker,
  message,
  Card,
  Row,
  Col,
  Tooltip,
  Checkbox,
  Switch,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useProjectStore } from '../store/projectStore';
import { Project, ProjectStatus, Priority, CreateProjectRequest, User } from '../types';
import ProjectForm from '../components/ProjectForm';
import { userService } from '../services/userService';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { TextArea } = Input;

const ProjectList: React.FC = () => {
  const navigate = useNavigate();
  const {
    projects,
    isLoading,
    pagination,
    filters,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    setFilters,
  } = useProjectStore();

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();
  const [weeklyProgress, setWeeklyProgress] = useState<Record<string, boolean>>({});
  const [showOnlyWeeklyProgress, setShowOnlyWeeklyProgress] = useState(false);

  useEffect(() => {
    fetchProjects();
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      const userList = await userService.getUsers();
      setUsers(userList);
    } catch (error) {
      console.error('Failed to load users:', error);
      message.error('获取用户列表失败');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSearch = (value: string) => {
    setFilters({ search: value, page: 1 });
    fetchProjects({ search: value, page: 1 });
  };

  const handleFilterChange = (key: string, value: any) => {
    const newFilters = { [key]: value, page: 1 };
    setFilters(newFilters);
    fetchProjects(newFilters);
  };

  const handleTableChange = (pagination: any, filters: any, sorter: any) => {
    const sortOrder = sorter.order === 'ascend' ? 'asc' as const : 'desc' as const;
    const params = {
      page: pagination.current,
      limit: pagination.pageSize,
      sortBy: sorter.field,
      sortOrder,
    };
    setFilters(params);
    fetchProjects(params);
  };

  const handleCreate = async (values: CreateProjectRequest) => {
    try {
      await createProject(values);
      message.success('项目创建成功！');
      setCreateModalVisible(false);
    } catch (error: any) {
      message.error(error.message || '创建项目失败');
    }
  };

  const handleEdit = async (values: any) => {
    if (!editingProject) return;

    try {
      const updateData = {
        name: values.name,
        description: values.description,
        status: values.status,
        priority: values.priority,
        startDate: values.dateRange?.[0]?.toISOString(),
        endDate: values.dateRange?.[1]?.toISOString(),

      };

      await updateProject(editingProject.id, updateData);
      message.success('项目更新成功！');
      setEditModalVisible(false);
      setEditingProject(null);
      editForm.resetFields();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  const handleDelete = (project: Project) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除项目 "${project.name}" 吗？此操作不可恢复。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await deleteProject(project.id);
          message.success('项目删除成功！');
        } catch (error: any) {
          message.error(error.message);
        }
      },
    });
  };

  const openEditModal = (project: Project) => {
    setEditingProject(project);
    editForm.setFieldsValue({
      name: project.name,
      description: project.description,
      status: project.status,
      priority: project.priority,

      dateRange: project.startDate && project.endDate ? [
        dayjs(project.startDate),
        dayjs(project.endDate),
      ] : undefined,
    });
    setEditModalVisible(true);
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

  const getPriorityColor = (priority: Priority) => {
    const colors = {
      [Priority.LOW]: 'green',
      [Priority.MEDIUM]: 'blue',
      [Priority.HIGH]: 'orange',
      [Priority.URGENT]: 'red',
    };
    return colors[priority];
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      width: 200,
      fixed: 'left' as const,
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
      title: '项目经理',
      dataIndex: 'projectManager',
      key: 'projectManager',
      width: 120,
      render: (manager: User) => manager?.name || '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      sorter: true,
      width: 100,
      render: (status: ProjectStatus) => (
        <Tag color={getStatusColor(status)}>
          {status === ProjectStatus.LV2 && 'Lv2'}
          {status === ProjectStatus.LV3 && 'Lv3'}
          {status === ProjectStatus.LV4 && 'Lv4'}
          {status === ProjectStatus.LV5 && 'Lv5'}
          {status === ProjectStatus.LV6 && 'Lv6'}
          {status === ProjectStatus.LV7 && 'Lv7'}
          {status === ProjectStatus.LV8 && 'Lv8'}
          {status === ProjectStatus.LV9 && 'Lv9'}
        </Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      sorter: true,
      width: 80,
      render: (priority: Priority) => (
        <Tag color={getPriorityColor(priority)}>
          {priority === Priority.LOW && '低'}
          {priority === Priority.MEDIUM && '中'}
          {priority === Priority.HIGH && '高'}
          {priority === Priority.URGENT && '紧急'}
        </Tag>
      ),
    },
    {
      title: '合同金额',
      dataIndex: 'contractAmount',
      key: 'contractAmount',
      sorter: true,
      width: 120,
      render: (amount: number) => amount ? `¥${amount.toLocaleString()}` : '-',
    },
    {
      title: '本周是否有进展',
      key: 'weeklyProgress',
      width: 140,
      render: (_, record: Project) => (
        <Checkbox
          checked={weeklyProgress[record.id] || false}
          onChange={(e) => {
            setWeeklyProgress(prev => ({
              ...prev,
              [record.id]: e.target.checked
            }));
          }}
        >
          有进展
        </Checkbox>
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right' as const,
      render: (_, record: Project) => (
        <Space>
          <Tooltip title="查看详情" key="view">
            <Button
              type="text"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/projects/${record.id}`)}
            />
          </Tooltip>
          <Tooltip title="编辑项目" key="edit">
            <Button
              type="text"
              icon={<EditOutlined />}
              onClick={() => openEditModal(record)}
            />
          </Tooltip>
          <Tooltip title="删除项目" key="delete">
            <Button
              type="text"
              danger
              icon={<DeleteOutlined />}
              onClick={() => handleDelete(record)}
            />
          </Tooltip>
          <Tooltip title="项目推动汇报" key="progress-report">
            <Button
              type="text"
              icon={<BarChartOutlined />}
              onClick={() => navigate(`/projects/${record.id}/progress-report`)}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <Card>
        <div className="mb-6">
          <Row justify="space-between" align="middle" className="mb-4">
            <Col>
              <h1 className="text-2xl font-bold text-gray-800 m-0">项目管理</h1>
            </Col>
            <Col>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setCreateModalVisible(true)}
              >新建项目</Button>
            </Col>
          </Row>

          <Row gutter={16} className="mb-4">
            <Col span={5}>
              <Input.Search
                placeholder="搜索项目名称或描述"
                allowClear
                onSearch={handleSearch}
                prefix={<SearchOutlined />}
              />
            </Col>
            <Col span={4}>
              <Select
                placeholder="状态筛选"
                allowClear
                onChange={(value) => handleFilterChange('status', value)}
                className="w-full"
              >
                <Option value={ProjectStatus.LV2}>Lv2</Option>
                <Option value={ProjectStatus.LV3}>Lv3</Option>
                <Option value={ProjectStatus.LV4}>Lv4</Option>
                <Option value={ProjectStatus.LV5}>Lv5</Option>
                <Option value={ProjectStatus.LV6}>Lv6</Option>
                <Option value={ProjectStatus.LV7}>Lv7</Option>
                <Option value={ProjectStatus.LV8}>Lv8</Option>
                <Option value={ProjectStatus.LV9}>Lv9</Option>
              </Select>
            </Col>
            <Col span={4}>
              <Select
                placeholder="优先级筛选"
                allowClear
                onChange={(value) => handleFilterChange('priority', value)}
                className="w-full"
              >
                <Option value={Priority.LOW}>低</Option>
                <Option value={Priority.MEDIUM}>中</Option>
                <Option value={Priority.HIGH}>高</Option>
                <Option value={Priority.URGENT}>紧急</Option>
              </Select>
            </Col>
            <Col span={4}>
              <Select
                placeholder="项目经理筛选"
                allowClear
                onChange={(value) => handleFilterChange('projectManagerId', value)}
                className="w-full"
                loading={loadingUsers}
              >
                {users.map(user => (
                  <Option key={user.id} value={user.id}>{user.name}</Option>
                ))}
              </Select>
            </Col>
            <Col span={7} className="flex items-center">
              <Space>
                <span className="text-sm text-gray-600">仅显示本周有进展：</span>
                <Switch
                  checked={showOnlyWeeklyProgress}
                  onChange={setShowOnlyWeeklyProgress}
                  size="small"
                />
              </Space>
            </Col>
          </Row>
        </div>

        <Table
          columns={columns}
          dataSource={showOnlyWeeklyProgress ? projects.filter(project => weeklyProgress[project.id]) : projects}
          rowKey="id"
          loading={isLoading}
          scroll={{ x: 1200 }}
          pagination={{
            current: pagination.page,
            pageSize: pagination.limit,
            total: showOnlyWeeklyProgress ? projects.filter(project => weeklyProgress[project.id]).length : pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
          }}
          onChange={handleTableChange}
        />
      </Card>

      {/* 创建项目模态框 */}
      <Modal
        title="新建项目"
        open={createModalVisible}
        onCancel={() => setCreateModalVisible(false)}
        footer={null}
        width={1000}
        className="project-create-modal"
      >
        <ProjectForm
          onSubmit={handleCreate}
          onCancel={() => setCreateModalVisible(false)}
          loading={isLoading}
          users={users}
        />
      </Modal>

      {/* 编辑项目模态框 */}
      <Modal
        title="编辑项目"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setEditingProject(null);
          editForm.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleEdit}
        >
          <Form.Item
            name="name"
            label="项目名称"
            rules={[{ required: true, message: '请输入项目名称' }]}
          >
            <Input placeholder="请输入项目名称" />
          </Form.Item>

          <Form.Item
            name="description"
            label="项目描述"
          >
            <TextArea rows={3} placeholder="请输入项目描述" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="status"
                label="项目状态"
              >
                <Select>
                  <Option value={ProjectStatus.LV2}>Lv2</Option>
                  <Option value={ProjectStatus.LV3}>Lv3</Option>
                  <Option value={ProjectStatus.LV4}>Lv4</Option>
                  <Option value={ProjectStatus.LV5}>Lv5</Option>
                  <Option value={ProjectStatus.LV6}>Lv6</Option>
                  <Option value={ProjectStatus.LV7}>Lv7</Option>
                  <Option value={ProjectStatus.LV8}>Lv8</Option>
                  <Option value={ProjectStatus.LV9}>Lv9</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="priority"
                label="优先级"
              >
                <Select>
                  <Option value={Priority.LOW}>低</Option>
                  <Option value={Priority.MEDIUM}>中</Option>
                  <Option value={Priority.HIGH}>高</Option>
                  <Option value={Priority.URGENT}>紧急</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>



          <Form.Item className="mb-0 text-right">
            <Space>
              <Button onClick={() => {
                setEditModalVisible(false);
                setEditingProject(null);
                editForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectList;