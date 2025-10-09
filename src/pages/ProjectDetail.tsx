import React, { useEffect, useState } from 'react';
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Space,
  Row,
  Col,
  Progress,
  Statistic,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  message,
  Divider,
  Tabs,
  Spin,
  Typography,
} from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  ArrowLeftOutlined,
  InfoCircleOutlined,
  BarChartOutlined,
  TeamOutlined,
  DollarOutlined,
  UserOutlined,
  CalendarOutlined,
  FlagOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { userService } from '../services/userService';
import { Project, ProjectStatus, Priority, User, ProjectCategory, TransferProjectManagerRequest } from '../types';
import ProjectForm from '../components/ProjectForm';
import { formatAmountToWan, formatGrossProfitRate } from '../utils/formatAmount';
import { getStatusText, getStatusColor } from '../utils/statusUtils';
import { transferProjectManager } from '../lib/api';

// 获取分类颜色
const getCategoryColor = (category: ProjectCategory) => {
  switch (category) {
    case ProjectCategory.INACTIVE:
      return 'default';
    case ProjectCategory.ACTIVE:
      return 'blue';
    case ProjectCategory.KEY:
      return 'red';
    case ProjectCategory.CLOSED:
      return 'green';
    default:
      return 'default';
  }
};

// 获取分类文本
const getCategoryText = (category: ProjectCategory) => {
  switch (category) {
    case ProjectCategory.INACTIVE:
      return '不活跃';
    case ProjectCategory.ACTIVE:
      return '活跃';
    case ProjectCategory.KEY:
      return '重点';
    case ProjectCategory.CLOSED:
      return '已成交';
    default:
      return '未知';
  }
};
import { getProjectAccess } from '../utils/permissions';

const { Option } = Select;
const { RangePicker } = DatePicker;
const { TextArea } = Input;
const { Text } = Typography;

const ProjectDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentProject,
    isLoading,
    fetchProject,
    updateProject,
    deleteProject,
    clearCurrentProject,
  } = useProjectStore();
  
  const { user } = useAuthStore();
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  
  // 获取当前用户在项目中的权限
  const projectAccess = currentProject && user ? getProjectAccess(currentProject, user) : null;

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [form] = Form.useForm();
  const [transferForm] = Form.useForm();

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

  useEffect(() => {
    if (id) {
      fetchProject(id);
    }
    loadUsers();
    return () => {
      clearCurrentProject();
    };
  }, [id]); // 移除fetchProject依赖，避免无限循环

  // 根据用户ID获取用户名字的辅助函数
  const getUserNameById = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : userId; // 如果找不到用户，返回原ID
  };

  const handleEdit = async (values: any) => {
    if (!currentProject) return;

    try {
      await updateProject(currentProject.id, values);
      message.success('项目更新成功！');
      setEditModalVisible(false);
      // 不需要调用 fetchProject()，因为 updateProject 已经更新了 store 中的 currentProject
    } catch (error: any) {
      message.error(error.message);
    }
  };

  // 处理项目经理移交
  const handleTransferManager = async (values: TransferProjectManagerRequest) => {
    if (!currentProject) return;

    try {
      setTransferLoading(true);
      await transferProjectManager(currentProject.id, values.newProjectManagerId, values.reason);
      message.success('项目经理移交成功！');
      setTransferModalVisible(false);
      transferForm.resetFields();
      // 重新获取项目信息以更新项目经理
      await fetchProject(currentProject.id);
    } catch (error: any) {
      message.error(error.response?.data?.message || '移交失败，请重试');
    } finally {
      setTransferLoading(false);
    }
  };

  // 检查是否可以移交项目经理
  const canTransferManager = () => {
    if (!currentProject || !user) return false;
    
    // 管理员可以移交任何项目
    if (user.role === 'ADMIN') return true;
    
    // 当前项目经理可以移交
    if (currentProject.projectManagerId === user.id) return true;
    
    // 项目创建者可以移交
    if (currentProject.ownerId === user.id) return true;
    
    return false;
  };

  // 打开移交模态框
  const openTransferModal = () => {
    setTransferModalVisible(true);
    transferForm.resetFields();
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

  const calculateDaysRemaining = () => {
    if (!currentProject?.endDate) return null;
    const endDate = dayjs(currentProject.endDate);
    const today = dayjs();
    const diff = endDate.diff(today, 'day');
    return diff;
  };

  const formatEditTime = (timestamp: string | null) => {
    if (!timestamp) return null;
    return dayjs(timestamp).format('YYYY-MM-DD HH:mm');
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
              {projectAccess?.canEdit && (
                <Button
                  icon={<EditOutlined />}
                  onClick={openEditModal}
                >编辑项目</Button>
              )}

              {canTransferManager() && (
                <Button
                  icon={<SwapOutlined />}
                  onClick={openTransferModal}
                >移交项目经理</Button>
              )}

              {projectAccess?.canDelete && (
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleDelete}
                >删除项目</Button>
              )}
            </Space>
          </Col>
        </Row>
      </div>

      {/* 主要内容区域 */}
      <Card>
        <Tabs
          defaultActiveKey="basic"
          items={[
            {
              key: 'basic',
              label: (
                <span>
                  <InfoCircleOutlined />
                  项目基础信息
                </span>
              ),
              children: (
                <div className="p-4">
                  <Descriptions column={2} bordered>
                    <Descriptions.Item label="项目名称" span={2}>
                      <strong>{currentProject.name}</strong>
                    </Descriptions.Item>
                    <Descriptions.Item label="项目预计金额">
                      {formatAmountToWan(currentProject.budget)}
                    </Descriptions.Item>
                    <Descriptions.Item label="项目分类">
                      <Tag color={getCategoryColor(currentProject.category)}>
                        {getCategoryText(currentProject.category)}
                      </Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="项目简介" span={2}>
                      {currentProject.projectIntro || '暂无项目简介'}
                    </Descriptions.Item>
                    <Descriptions.Item label="项目经理">
                      {currentProject.projectManager?.name || '未指定'}
                    </Descriptions.Item>
                    <Descriptions.Item label="市场人员">
                      {currentProject.marketStaff || '未指定'}
                    </Descriptions.Item>
                  </Descriptions>
                </div>
              ),
            },

            {
              key: 'team',
              label: (
                <span>
                  <TeamOutlined />
                  团队分工
                </span>
              ),
              children: (
                <div className="p-4">
                  <div className="space-y-6">
                    {/* 第一阶段团队 */}
                    <Card title="售前方案支持阶段" size="small">
                      <Descriptions column={1} size="small">
                        <Descriptions.Item label="团队成员">
                          {(() => {
                            const team = Array.isArray(currentProject.firstStageTeam) 
                              ? currentProject.firstStageTeam 
                              : (typeof currentProject.firstStageTeam === 'string' 
                                  ? JSON.parse(currentProject.firstStageTeam || '[]') 
                                  : []);
                            return team.length > 0 ? team.map((member: any, index: number) => (
                              <div key={index} className="mb-2 p-2 bg-gray-50 rounded">
                                <div><strong>成员:</strong> {getUserNameById(member.userId) || '未指定'}</div>
                                <div><strong>职责:</strong> {member.responsibilities || '未指定'}</div>
                              </div>
                            )) : '暂无团队成员';
                          })()} 
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                    
                    {/* 第二阶段团队 */}
                    <Card title="招投标支持阶段" size="small">
                      <Descriptions column={1} size="small">
                        <Descriptions.Item label="团队成员">
                          {(() => {
                            const team = Array.isArray(currentProject.secondStageTeam) 
                              ? currentProject.secondStageTeam 
                              : (typeof currentProject.secondStageTeam === 'string' 
                                  ? JSON.parse(currentProject.secondStageTeam || '[]') 
                                  : []);
                            return team.length > 0 ? team.map((member: any, index: number) => (
                              <div key={index} className="mb-2 p-2 bg-gray-50 rounded">
                                <div><strong>成员:</strong> {getUserNameById(member.userId) || '未指定'}</div>
                                <div><strong>职责:</strong> {member.responsibilities || '未指定'}</div>
                              </div>
                            )) : '暂无团队成员';
                          })()} 
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                    
                    {/* 第三阶段团队 */}
                    <Card title="细化设计阶段" size="small">
                      <Descriptions column={1} size="small">
                        <Descriptions.Item label="团队成员">
                          {(() => {
                            const team = Array.isArray(currentProject.thirdStageTeam) 
                              ? currentProject.thirdStageTeam 
                              : (typeof currentProject.thirdStageTeam === 'string' 
                                  ? JSON.parse(currentProject.thirdStageTeam || '[]') 
                                  : []);
                            return team.length > 0 ? team.map((member: any, index: number) => (
                              <div key={index} className="mb-2 p-2 bg-gray-50 rounded">
                                <div><strong>成员:</strong> {getUserNameById(member.userId) || '未指定'}</div>
                                <div><strong>职责:</strong> {member.responsibilities || '未指定'}</div>
                              </div>
                            )) : '暂无团队成员';
                          })()} 
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                  </div>
                </div>
              ),
            },
            {key: 'economics',
              label: (
                <span>
                  <DollarOutlined />
                  经济测算
                </span>
              ),
              children: (
                <div className="p-4">
                  <Descriptions column={2} bordered>
                    <Descriptions.Item label="物料成本（万元）">
                      {formatAmountToWan(currentProject.materialCost)}
                    </Descriptions.Item>
                    <Descriptions.Item label="交付成本（万元）">
                      {formatAmountToWan(currentProject.deliveryCost)}
                    </Descriptions.Item>
                    <Descriptions.Item label="合同金额（万元）">
                      {formatAmountToWan(currentProject.contractAmount)}
                    </Descriptions.Item>
                    <Descriptions.Item label="毛利（万元）">
                      {formatAmountToWan(currentProject.grossProfit)}
                    </Descriptions.Item>
                    <Descriptions.Item label="毛利率">
                      {currentProject.grossProfitRate ? (
                        <span style={{ color: currentProject.grossProfitRate >= 0.2 ? '#52c41a' : currentProject.grossProfitRate >= 0.1 ? '#faad14' : '#ff4d4f' }}>
                          {formatGrossProfitRate(currentProject.grossProfitRate)}
                        </span>
                      ) : '-'}
                    </Descriptions.Item>
                  </Descriptions>
                </div>
              ),
            },
            {
              key: 'progress',
              label: (
                <span>
                  <BarChartOutlined />
                  项目推动汇报
                </span>
              ),
              children: (
                <div className="p-4">
                  <div className="space-y-6">
                    {/* 项目阶段信息 */}
                    <div className="p-4 bg-gray-50 rounded">
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-700 font-medium">当前项目阶段：</span>
                        <Tag color={getStatusColor(currentProject.status)} className="text-sm">
                          {getStatusText(currentProject.status)}
                        </Tag>
                      </div>
                    </div>
                    
                    {/* 里程碑事件 */}
                    <Card title="里程碑事件" size="small">
                      <div className="p-4 bg-gray-50 rounded min-h-[100px]">
                        {currentProject.milestones ? (
                          <div className="whitespace-pre-wrap">{currentProject.milestones}</div>
                        ) : (
                          <div className="text-gray-500 text-center">暂无里程碑事件</div>
                        )}
                      </div>
                    </Card>
                    
                    <Row gutter={24}>
                      {/* 本周工作 */}
                      <Col span={12}>
                        <Card 
                          title={
                            <div className="flex justify-between items-center">
                              <span>本周工作</span>
                              {currentProject.weeklyWorkLastEditedAt && (
                                <Text type="secondary" className="text-xs">
                                  最后编辑: {formatEditTime(currentProject.weeklyWorkLastEditedAt)}
                                </Text>
                              )}
                            </div>
                          } 
                          size="small"
                        >
                          <div className="p-4 bg-gray-50 rounded min-h-[150px]">
                            {currentProject.weeklyWork ? (
                              <div className="whitespace-pre-wrap">{currentProject.weeklyWork}</div>
                            ) : (
                              <div className="text-gray-500 text-center">暂无本周工作内容</div>
                            )}
                          </div>
                        </Card>
                      </Col>
                      
                      {/* 下周工作计划 */}
                      <Col span={12}>
                        <Card 
                          title={
                            <div className="flex justify-between items-center">
                              <span>下周工作计划</span>
                              {currentProject.nextWeekPlanLastEditedAt && (
                                <Text type="secondary" className="text-xs">
                                  最后编辑: {formatEditTime(currentProject.nextWeekPlanLastEditedAt)}
                                </Text>
                              )}
                            </div>
                          } 
                          size="small"
                        >
                          <div className="p-4 bg-gray-50 rounded min-h-[150px]">
                            {currentProject.nextWeekPlan ? (
                              <div className="whitespace-pre-wrap">{currentProject.nextWeekPlan}</div>
                            ) : (
                              <div className="text-gray-500 text-center">暂无下周工作计划</div>
                            )}
                          </div>
                        </Card>
                      </Col>
                    </Row>
                    
                    {/* 编辑按钮 */}
                    {projectAccess?.canEditProgress && (
                      <div className="text-center pt-4">
                        <Button 
                          type="primary" 
                          icon={<EditOutlined />}
                          onClick={() => navigate(`/projects/${currentProject.id}/progress-report`)}
                        >
                          编辑项目推动汇报
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ),
            },
          ]}
        />
        

      </Card>

      {/* 编辑项目模态框 */}
      <Modal
        title="编辑项目"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={null}
        width={1000}
        destroyOnClose
      >
        {currentProject && (
            <ProjectForm
              onSubmit={handleEdit}
              onCancel={() => setEditModalVisible(false)}
              loading={isLoading}
              isEdit={true}
              initialValues={{
                id: currentProject.id, // 添加项目ID，用于名称重复验证时排除当前项目
                name: currentProject.name,
                projectIntro: currentProject.projectIntro,
                supportTime: currentProject.supportTime,
                budget: currentProject.budget,
                projectManagerId: currentProject.projectManagerId,
                marketStaff: currentProject.marketStaff,
                status: currentProject.status,
                priority: currentProject.priority,
                projectOwnership: currentProject.projectOwnership,
                materialCost: currentProject.materialCost,
                deliveryCost: currentProject.deliveryCost,
                contractAmount: currentProject.contractAmount,
                grossProfit: currentProject.grossProfit,
                grossProfitRate: currentProject.grossProfitRate,
                firstStageTeam: Array.isArray(currentProject.firstStageTeam) 
                  ? currentProject.firstStageTeam 
                  : (typeof currentProject.firstStageTeam === 'string' 
                      ? JSON.parse(currentProject.firstStageTeam || '[]') 
                      : []),
                secondStageTeam: Array.isArray(currentProject.secondStageTeam) 
                  ? currentProject.secondStageTeam 
                  : (typeof currentProject.secondStageTeam === 'string' 
                      ? JSON.parse(currentProject.secondStageTeam || '[]') 
                      : []),
                thirdStageTeam: Array.isArray(currentProject.thirdStageTeam) 
                  ? currentProject.thirdStageTeam 
                  : (typeof currentProject.thirdStageTeam === 'string' 
                      ? JSON.parse(currentProject.thirdStageTeam || '[]') 
                      : [])
              }}
              users={users}
            />
          )}
      </Modal>

      {/* 移交项目经理模态框 */}
      <Modal
        title="移交项目经理"
        open={transferModalVisible}
        onCancel={() => setTransferModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={transferForm}
          layout="vertical"
          onFinish={handleTransferManager}
        >
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
            <p className="text-yellow-800 mb-2">
              <strong>当前项目经理：</strong>{currentProject?.projectManager?.name || '未指定'}
            </p>
            <p className="text-yellow-700 text-sm">
              移交后，新的项目经理将获得该项目的完整管理权限，原项目经理将失去管理权限。
            </p>
          </div>

          <Form.Item
            name="newProjectManagerId"
            label="新项目经理"
            rules={[
              { required: true, message: '请选择新的项目经理' },
              {
                validator: (_, value) => {
                  if (value === currentProject?.projectManagerId) {
                    return Promise.reject(new Error('不能移交给当前项目经理'));
                  }
                  return Promise.resolve();
                }
              }
            ]}
          >
            <Select
              placeholder="请选择新的项目经理"
              loading={loadingUsers}
              showSearch
              filterOption={(input, option) =>
                String(option?.children || '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {users.map(user => (
                <Option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="reason"
            label="移交原因（可选）"
          >
            <TextArea
              rows={3}
              placeholder="请输入移交原因，如：工作调整、项目重组等"
              maxLength={500}
            />
          </Form.Item>

          <Form.Item className="mb-0 text-right">
            <Space>
              <Button onClick={() => setTransferModalVisible(false)}>
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={transferLoading}
                danger
              >
                确认移交
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ProjectDetail;