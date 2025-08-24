import React, { useEffect, useState } from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Progress,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Row,
  Col,
  message,
  Spin,
  Divider,
  Statistic,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  ArrowLeftOutlined,
  CalendarOutlined,
  UserOutlined,
  FlagOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useProjectStore } from '../store/projectStore';
import { Project, ProjectStatus, Priority } from '../types';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { TextArea } = Input;

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentProject,
    isLoading,
    fetchProject,
    updateProject,
    deleteProject,
    updateProjectProgress,
    clearCurrentProject,
  } = useProjectStore();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [progressModalVisible, setProgressModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [progressForm] = Form.useForm();

  useEffect(() => {
    if (id) {
      fetchProject(id);
    }
    return () => {
      clearCurrentProject();
    };
  }, [id]);

  const handleEdit = async (values: any) => {
    if (!currentProject) return;

    try {
      const updateData = {
        name: values.name,
        description: values.description,
        status: values.status,
        priority: values.priority,
        startDate: values.dateRange?.[0]?.toISOString(),
        endDate: values.dateRange?.[1]?.toISOString(),
      };

      await updateProject(currentProject.id, updateData);
      message.success('项目更新成功！');
      setEditModalVisible(false);
      form.resetFields();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  const handleProgressUpdate = async (values: any) => {
    if (!currentProject) return;

    try {
      await updateProjectProgress(currentProject.id, values.progress);
      message.success('进度更新成功！');
      setProgressModalVisible(false);
      progressForm.resetFields();
    } catch (error: any) {
      message.error(error.message);
    }
  };

  const handleDelete = () => {
    if (!currentProject) return;

    Modal.confirm({
      title: '确认删除',
      content: `确定要删除项目 "${currentProject.name}" 吗？此操作不可恢复。`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await deleteProject(currentProject.id);
          message.success('项目删除成功！');
          navigate('/projects');
        } catch (error: any) {
          message.error(error.message);
        }
      },
    });
  };

  const openEditModal = () => {
    if (!currentProject) return;

    form.setFieldsValue({
      name: currentProject.name,
      description: currentProject.description,
      status: currentProject.status,
      priority: currentProject.priority,
      dateRange: currentProject.startDate && currentProject.endDate ? [
        dayjs(currentProject.startDate),
        dayjs(currentProject.endDate),
      ] : undefined,
    });
    setEditModalVisible(true);
  };

  const openProgressModal = () => {
    if (!currentProject) return;

    progressForm.setFieldsValue({
      progress: currentProject.progress,
    });
    setProgressModalVisible(true);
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

  const getPriorityText = (priority: Priority) => {
    const texts = {
      [Priority.LOW]: '低',
      [Priority.MEDIUM]: '中',
      [Priority.HIGH]: '高',
      [Priority.URGENT]: '紧急',
    };
    return texts[priority];
  };

  const calculateDaysRemaining = () => {
    if (!currentProject?.endDate) return null;
    const endDate = dayjs(currentProject.endDate);
    const today = dayjs();
    const diff = endDate.diff(today, 'day');
    return diff;
  };

  const calculateProjectDuration = () => {
    if (!currentProject?.startDate || !currentProject?.endDate) return null;
    const startDate = dayjs(currentProject.startDate);
    const endDate = dayjs(currentProject.endDate);
    return endDate.diff(startDate, 'day') + 1;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spin size="large" />
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="p-6">
        <Card>
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">项目不存在或已被删除</p>
            <Button type="primary" onClick={() => navigate('/projects')}>
              返回项目列表
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const daysRemaining = calculateDaysRemaining();
  const projectDuration = calculateProjectDuration();

  return (
    <div className="p-6">
      {/* 页面头部 */}
      <div className="mb-6">
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={() => navigate('/projects')}
              >
                返回
              </Button>
              <h1 className="text-2xl font-bold text-gray-800 m-0">
                {currentProject.name}
              </h1>
            </Space>
          </Col>
          <Col>
            <Space>
              <Button
                icon={<EditOutlined />}
                onClick={openEditModal}
              >
                编辑项目
              </Button>
              <Button
                type="primary"
                onClick={openProgressModal}
              >
                更新进度
              </Button>
              <Button
                danger
                icon={<DeleteOutlined />}
                onClick={handleDelete}
              >
                删除项目
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      <Row gutter={24}>
        {/* 左侧主要信息 */}
        <Col span={16}>
          {/* 基本信息 */}
          <Card title="基本信息" className="mb-6">
            <Descriptions column={2} bordered>
              <Descriptions.Item label="项目名称" span={2}>
                {currentProject.name}
              </Descriptions.Item>
              <Descriptions.Item label="项目简介" span={2}>
                {currentProject.description || '暂无简介'}
              </Descriptions.Item>
              <Descriptions.Item label="项目状态">
                <Tag color={getStatusColor(currentProject.status)}>
                  {getStatusText(currentProject.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={getPriorityColor(currentProject.priority)}>
                  {getPriorityText(currentProject.priority)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="项目归属">
                {currentProject.projectOwnership || '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="支持时间">
                {currentProject.supportTime || '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="项目进度">
                <Progress percent={currentProject.progress} />
              </Descriptions.Item>
              <Descriptions.Item label="项目所有者">
                <Space>
                  <UserOutlined />
                  {currentProject.owner?.name || '未知用户'}
                </Space>
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 人员信息 */}
          <Card title="人员信息" className="mb-6">
            <Descriptions column={2} bordered>
              <Descriptions.Item label="项目经理">
                {currentProject.projectManager?.name || '未指定'}
              </Descriptions.Item>
              <Descriptions.Item label="市场人员">
                {currentProject.marketStaff?.name || '未指定'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 财务信息 */}
          <Card title="财务信息" className="mb-6">
            <Descriptions column={2} bordered>
              <Descriptions.Item label="合同金额">
                {currentProject.contractAmount ? `¥${currentProject.contractAmount.toLocaleString()}` : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="物料成本">
                {currentProject.materialCost ? `¥${currentProject.materialCost.toLocaleString()}` : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="交付成本">
                {currentProject.deliveryCost ? `¥${currentProject.deliveryCost.toLocaleString()}` : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="毛利">
                {currentProject.grossProfit ? `¥${currentProject.grossProfit.toLocaleString()}` : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="毛利率" span={2}>
                 {currentProject.grossProfitRate ? (
                   <span style={{ color: currentProject.grossProfitRate >= 20 ? '#52c41a' : currentProject.grossProfitRate >= 10 ? '#faad14' : '#ff4d4f' }}>
                     {currentProject.grossProfitRate?.toFixed(2) || '0.00'}%
                   </span>
                 ) : '未设置'}
               </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 时间信息 */}
          <Card title="时间信息" className="mb-6">
            <Descriptions column={2} bordered>
              <Descriptions.Item label="开始时间">
                {currentProject.startDate
                  ? dayjs(currentProject.startDate).format('YYYY-MM-DD')
                  : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {currentProject.endDate
                  ? dayjs(currentProject.endDate).format('YYYY-MM-DD')
                  : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(currentProject.createdAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="最后更新">
                {dayjs(currentProject.updatedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          {/* 进度管理 */}
          <Card title="进度管理" className="mb-6">
            <Descriptions column={1} bordered>
              <Descriptions.Item label="里程碑事件">
                <div className="whitespace-pre-wrap">
                  {currentProject.milestones || '暂无里程碑事件'}
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="本周工作">
                <div className="whitespace-pre-wrap">
                  {currentProject.weeklyWork || '暂无本周工作记录'}
                </div>
              </Descriptions.Item>
              <Descriptions.Item label="下周项目推动工作简报">
                <div className="whitespace-pre-wrap">
                  {currentProject.nextWeekPlan || '暂无下周工作计划'}
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Card>


        </Col>

        {/* 右侧统计信息 */}
        <Col span={8}>
          <Card title="项目统计" className="mb-6">
            <Row gutter={16}>
              <Col span={24} className="mb-4">
                <Statistic
                  title="项目进度"
                  value={currentProject.progress}
                  suffix="%"
                  prefix={<FlagOutlined />}
                />
              </Col>
              {projectDuration && (
                <Col span={24} className="mb-4">
                  <Statistic
                    title="项目周期"
                    value={projectDuration}
                    suffix="天"
                    prefix={<CalendarOutlined />}
                  />
                </Col>
              )}
              {daysRemaining !== null && (
                <Col span={24} className="mb-4">
                  <Statistic
                    title={daysRemaining >= 0 ? '剩余天数' : '已超期'}
                    value={Math.abs(daysRemaining)}
                    suffix="天"
                    prefix={<CalendarOutlined />}
                    valueStyle={{
                      color: daysRemaining >= 0 ? '#3f8600' : '#cf1322',
                    }}
                  />
                </Col>
              )}
            </Row>
          </Card>

          {/* 快速操作 */}
          <Card title="快速操作">
            <Space direction="vertical" className="w-full">
              <Button
                type="primary"
                block
                icon={<EditOutlined />}
                onClick={openEditModal}
              >
                编辑项目信息
              </Button>
              <Button
                block
                onClick={openProgressModal}
              >
                更新项目进度
              </Button>
              <Divider className="my-3" />
              <Button
                danger
                block
                icon={<DeleteOutlined />}
                onClick={handleDelete}
              >
                删除项目
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* 编辑项目模态框 */}
      <Modal
        title="编辑项目"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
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

          <Form.Item
            name="dateRange"
            label="项目周期"
          >
            <RangePicker className="w-full" />
          </Form.Item>

          <Form.Item className="mb-0 text-right">
            <Space>
              <Button onClick={() => {
                setEditModalVisible(false);
                form.resetFields();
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

      {/* 更新进度模态框 */}
      <Modal
        title="更新项目进度"
        open={progressModalVisible}
        onCancel={() => {
          setProgressModalVisible(false);
          progressForm.resetFields();
        }}
        footer={null}
        width={400}
      >
        <Form
          form={progressForm}
          layout="vertical"
          onFinish={handleProgressUpdate}
        >
          <Form.Item
            name="progress"
            label="项目进度"
            rules={[
              { required: true, message: '请输入项目进度' },
              { type: 'number', min: 0, max: 100, message: '进度必须在0-100之间' },
            ]}
          >
            <Input type="number" min={0} max={100} addonAfter="%" />
          </Form.Item>

          <Form.Item className="mb-0 text-right">
            <Space>
              <Button onClick={() => {
                setProgressModalVisible(false);
                progressForm.resetFields();
              }}>
                取消
              </Button>
              <Button type="primary" htmlType="submit">
                更新
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectDetail;