import React, { useEffect, useState } from 'react';
import {
  Card,
  Form,
  Input,
  Button,
  Space,
  Row,
  Col,
  Descriptions,
  message,
  Spin,
  Divider,
  Typography,
  Select,
  Tag,
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  EditOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { useAuthStore } from '../store/authStore';
import { Project, ProjectStatus } from '../types';
import { formatAmountToWan } from '../utils/formatAmount';
import { getStatusText, getStatusColor } from '../utils/statusUtils';
import { getProjectAccess } from '../utils/permissions';

const { TextArea } = Input;
const { Text } = Typography;

const ProjectProgressReport: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentProject,
    isLoading,
    fetchProject,
    updateProject,
    clearCurrentProject,
  } = useProjectStore();

  const { user } = useAuthStore();
  const [form] = Form.useForm();
  const [isEditing, setIsEditing] = useState(false);
  const [weeklyWorkLastEditedAt, setWeeklyWorkLastEditedAt] = useState<string | undefined>();
  const [nextWeekPlanLastEditedAt, setNextWeekPlanLastEditedAt] = useState<string | undefined>();
  const [selectedStatus, setSelectedStatus] = useState<ProjectStatus | undefined>();
  
  // 获取当前用户在项目中的权限
  const projectAccess = currentProject && user ? getProjectAccess(currentProject, user) : null;

  useEffect(() => {
    if (id) {
      fetchProject(id);
    }
    return () => {
      clearCurrentProject();
    };
  }, [id]);

  useEffect(() => {
    if (currentProject) {
      form.setFieldsValue({
        milestones: currentProject.milestones || '',
        weeklyWork: currentProject.weeklyWork || '',
        nextWeekPlan: currentProject.nextWeekPlan || '',
      });
      // 初始化编辑时间
      setWeeklyWorkLastEditedAt(currentProject.weeklyWorkLastEditedAt);
      setNextWeekPlanLastEditedAt(currentProject.nextWeekPlanLastEditedAt);
      // 初始化项目状态
      setSelectedStatus(currentProject.status);
    }
  }, [currentProject, form]);

  // 格式化时间显示
  const formatEditTime = (timeString?: string) => {
    if (!timeString) return '尚未编辑';
    const date = new Date(timeString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // 处理文本框内容变化
  const handleWeeklyWorkChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const now = new Date().toISOString();
    setWeeklyWorkLastEditedAt(now);
    // 触发表单字段更新
    form.setFieldValue('weeklyWork', e.target.value);
  };

  const handleNextWeekPlanChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const now = new Date().toISOString();
    setNextWeekPlanLastEditedAt(now);
    // 触发表单字段更新
    form.setFieldValue('nextWeekPlan', e.target.value);
  };

  const handleSave = async (values: any) => {
    if (!currentProject) return;

    try {
      await updateProject(currentProject.id, {
        milestones: values.milestones,
        weeklyWork: values.weeklyWork,
        nextWeekPlan: values.nextWeekPlan,
        weeklyWorkLastEditedAt: weeklyWorkLastEditedAt,
        nextWeekPlanLastEditedAt: nextWeekPlanLastEditedAt,
        status: selectedStatus,
      });
      message.success('项目推动简报更新成功！');
      setIsEditing(false);
    } catch (error: any) {
      message.error(error.message || '更新失败');
    }
  };

  const handleCancel = () => {
    if (currentProject) {
      form.setFieldsValue({
        milestones: currentProject.milestones || '',
        weeklyWork: currentProject.weeklyWork || '',
        nextWeekPlan: currentProject.nextWeekPlan || '',
      });
      setSelectedStatus(currentProject.status);
    }
    setIsEditing(false);
  };



  const handleBack = () => {
    navigate(`/projects/${id}`);
  };

  if (isLoading || !currentProject) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Spin size="large" />
      </div>
    );
  }

  // 权限检查：如果用户没有查看权限，显示无权限提示
  if (!projectAccess?.canView) {
    return (
      <div className="p-6">
        <Card>
          <div className="text-center py-8">
            <p className="text-gray-500 text-lg">您没有权限访问此项目</p>
            <Button type="primary" onClick={() => navigate('/projects')}>
              返回项目列表
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* 页面头部 */}
      <div className="mb-6">
        <Row justify="space-between" align="middle">
          <Col>
            <Space>
              <Button
                icon={<ArrowLeftOutlined />}
                onClick={handleBack}
              >
                返回项目详情
              </Button>
              <h1 className="text-2xl font-bold m-0">
                项目推动简报 - {currentProject.name}
              </h1>
            </Space>
          </Col>
          <Col>
            {/* 编辑功能已移至项目推动简报卡片 */}
          </Col>
        </Row>
      </div>

      {/* 项目基本信息 */}
      <Card title="项目基本信息" className="mb-6">
        <Descriptions column={2} bordered>
          <Descriptions.Item label="项目名称" span={2}>
            <strong>{currentProject.name}</strong>
          </Descriptions.Item>
          <Descriptions.Item label="项目预计金额（万元）">
              {formatAmountToWan(currentProject.budget)}
            </Descriptions.Item>
            <Descriptions.Item label="项目经理">
              {currentProject.projectManager?.name || '-'}
            </Descriptions.Item>
          <Descriptions.Item label="市场人员">
            {currentProject.marketStaff || '未指定'}
          </Descriptions.Item>
          <Descriptions.Item label="合同金额（万元）">
            {formatAmountToWan(currentProject.contractAmount)}
          </Descriptions.Item>
          <Descriptions.Item label="物料成本（万元）">
            {formatAmountToWan(currentProject.materialCost)}
          </Descriptions.Item>
          <Descriptions.Item label="交付成本（万元）">
            {formatAmountToWan(currentProject.deliveryCost)}
          </Descriptions.Item>
          <Descriptions.Item label="毛利（万元）">
            {formatAmountToWan(currentProject.grossProfit)}
          </Descriptions.Item>
          <Descriptions.Item label="项目阶段">
            <Tag color={getStatusColor(currentProject.status)}>
              {getStatusText(currentProject.status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="项目简介" span={2}>
            {currentProject.projectIntro || '暂无项目简介'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* 项目推动简报表单 */}
      <Card 
        title="项目推动简报"
        extra={
          projectAccess?.canEditProgress ? (
            <Space>
              {!isEditing ? (
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={() => setIsEditing(true)}
                >
                  编辑简报
                </Button>
              ) : (
                <>
                  <Button onClick={handleCancel}>
                    取消
                  </Button>
                  <Button
                    type="primary"
                    icon={<SaveOutlined />}
                    onClick={() => form.submit()}
                  >
                    保存
                  </Button>
                </>
              )}
            </Space>
          ) : null
        }
      >
        {/* 项目阶段显示区域 */}
         <div style={{ marginBottom: 24, padding: '16px', backgroundColor: '#fafafa', borderRadius: '6px' }}>
           <div style={{ display: 'flex', alignItems: 'center' }}>
             <span style={{ marginRight: 8, fontWeight: 500 }}>当前项目阶段：</span>
             {!isEditing ? (
               <Tag color={getStatusColor(currentProject.status)}>
                 {getStatusText(currentProject.status)}
               </Tag>
             ) : (
               <Select
                 value={selectedStatus}
                 onChange={setSelectedStatus}
                 style={{ width: 200 }}
                 size="small"
                 placeholder="请选择项目阶段"
               >
                 {Object.values(ProjectStatus).map((status) => (
                   <Select.Option key={status} value={status}>
                     <Tag color={getStatusColor(status)} style={{ margin: 0 }}>
                       {getStatusText(status)}
                     </Tag>
                   </Select.Option>
                 ))}
               </Select>
             )}
             {isEditing && (
               <span style={{ marginLeft: 8, color: '#666', fontSize: '12px' }}>
                 （可在编辑简报时同时更新项目阶段）
               </span>
             )}
           </div>
         </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
          disabled={!isEditing}
        >
          <Row gutter={24}>
            <Col span={24}>
              <Form.Item
                label="里程碑事件"
                name="milestones"
                rules={[
                  { required: false, message: '请输入里程碑事件' }
                ]}
              >
                <TextArea
                  rows={4}
                  placeholder="请输入项目的重要里程碑事件..."
                  style={{
                    backgroundColor: isEditing ? '#e6f3ff' : '#cce7ff',
                    border: isEditing ? '1px solid #1890ff' : '1px solid #69c0ff'
                  }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                label="本周工作"
                name="weeklyWork"
                rules={[
                  { required: false, message: '请输入本周工作内容' }
                ]}
              >
                <TextArea
                  rows={6}
                  placeholder="请输入本周的工作内容和完成情况..."
                  onChange={isEditing ? handleWeeklyWorkChange : undefined}
                  style={{
                    backgroundColor: isEditing ? '#e6f3ff' : '#cce7ff',
                    border: isEditing ? '1px solid #1890ff' : '1px solid #69c0ff'
                  }}
                />
              </Form.Item>
              <div className="mb-4">
                <Text type="secondary" className="flex items-center gap-1">
                  <ClockCircleOutlined />
                  最后编辑：{formatEditTime(weeklyWorkLastEditedAt)}
                </Text>
              </div>
            </Col>
            <Col span={12}>
              <Form.Item
                label="下周工作计划"
                name="nextWeekPlan"
                rules={[
                  { required: false, message: '请输入下周工作计划' }
                ]}
              >
                <TextArea
                  rows={6}
                  placeholder="请输入下周的工作计划和目标..."
                  onChange={isEditing ? handleNextWeekPlanChange : undefined}
                  style={{
                    backgroundColor: isEditing ? '#e6f3ff' : '#cce7ff',
                    border: isEditing ? '1px solid #1890ff' : '1px solid #69c0ff'
                  }}
                />
              </Form.Item>
              <div className="mb-4">
                <Text type="secondary" className="flex items-center gap-1">
                  <ClockCircleOutlined />
                  最后编辑：{formatEditTime(nextWeekPlanLastEditedAt)}
                </Text>
              </div>
            </Col>
          </Row>

          {isEditing && (
            <Row justify="center" className="mt-6">
              <Col>
                <Space size="large">
                  <Button size="large" onClick={handleCancel}>
                    取消
                  </Button>
                  <Button
                    type="primary"
                    size="large"
                    icon={<SaveOutlined />}
                    htmlType="submit"
                  >保存简报</Button>
                </Space>
              </Col>
            </Row>
          )}
        </Form>
      </Card>
    </div>
  );
};

export default ProjectProgressReport;