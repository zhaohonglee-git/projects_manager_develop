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
} from 'antd';
import {
  ArrowLeftOutlined,
  SaveOutlined,
  EditOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { useProjectStore } from '../store/projectStore';
import { Project } from '../types';
import { formatAmountToWan } from '../utils/formatAmount';

const { TextArea } = Input;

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

  const [form] = Form.useForm();
  const [isEditing, setIsEditing] = useState(false);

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
    }
  }, [currentProject, form]);

  const handleSave = async (values: any) => {
    if (!currentProject) return;

    try {
      await updateProject(currentProject.id, {
        milestones: values.milestones,
        weeklyWork: values.weeklyWork,
        nextWeekPlan: values.nextWeekPlan,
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
            {currentProject.marketStaff?.name || '未指定'}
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
          <Descriptions.Item label="项目状态">
            {currentProject.status}
          </Descriptions.Item>
          <Descriptions.Item label="项目简介" span={2}>
            {currentProject.description || '暂无项目简介'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {/* 项目推动简报表单 */}
      <Card title="项目推动简报">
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
                  style={{
                    backgroundColor: isEditing ? '#e6f3ff' : '#cce7ff',
                    border: isEditing ? '1px solid #1890ff' : '1px solid #69c0ff'
                  }}
                />
              </Form.Item>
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
                  style={{
                    backgroundColor: isEditing ? '#e6f3ff' : '#cce7ff',
                    border: isEditing ? '1px solid #1890ff' : '1px solid #69c0ff'
                  }}
                />
              </Form.Item>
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
                  >
                    保存简报
                  </Button>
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