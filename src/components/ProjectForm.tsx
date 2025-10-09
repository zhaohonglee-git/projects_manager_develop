import React, { useState, useEffect } from 'react';
import {
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Button,
  Space,
  Tabs,
  Row,
  Col,
  Card,
  Divider,
  message,
} from 'antd';
import { PlusOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { ProjectStatus, Priority, ProjectOwnership, ProjectCategory, CreateProjectRequest, TeamMember, User } from '../types';
import { formatAmountToWan } from '../utils/formatAmount';
import { getStatusText } from '../utils/statusUtils';
import { useAuthStore } from '../store/authStore';
import dayjs from 'dayjs';

const { TextArea } = Input;
const { Option } = Select;
const { RangePicker } = DatePicker;

interface ProjectFormProps {
  onSubmit: (values: CreateProjectRequest) => void;
  onCancel: () => void;
  loading?: boolean;
  initialValues?: Partial<CreateProjectRequest & {id: string}>;
  users?: User[]; // 用于选择项目经理和市场人员
  isEdit?: boolean; // 是否为编辑模式
}

const ProjectForm: React.FC<ProjectFormProps> = ({
  onSubmit,
  onCancel,
  loading = false,
  initialValues,
  users = [],
  isEdit = false,
}) => {
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState('basic');
  const { user: currentUser } = useAuthStore();

  useEffect(() => {
    if (initialValues) {
      const formValues = {
        ...initialValues,
        dateRange: initialValues.startDate && initialValues.endDate
          ? [dayjs(initialValues.startDate), dayjs(initialValues.endDate)]
          : undefined,
        // 数据库存储的是万元，直接使用
        budget: initialValues.budget,
        contractAmount: initialValues.contractAmount,
        materialCost: initialValues.materialCost,
        deliveryCost: initialValues.deliveryCost,
        grossProfit: initialValues.grossProfit,
        // 转换毛利率：从小数形式转换为百分比数值显示
        grossProfitRate: initialValues.grossProfitRate ? initialValues.grossProfitRate * 100 : undefined,
        // 确保团队分工字段被正确设置，处理JSON字符串格式
        firstStageTeam: Array.isArray(initialValues.firstStageTeam) 
          ? initialValues.firstStageTeam 
          : (typeof initialValues.firstStageTeam === 'string' 
              ? JSON.parse(initialValues.firstStageTeam || '[]') 
              : []),
        secondStageTeam: Array.isArray(initialValues.secondStageTeam) 
          ? initialValues.secondStageTeam 
          : (typeof initialValues.secondStageTeam === 'string' 
              ? JSON.parse(initialValues.secondStageTeam || '[]') 
              : []),
        thirdStageTeam: Array.isArray(initialValues.thirdStageTeam) 
          ? initialValues.thirdStageTeam 
          : (typeof initialValues.thirdStageTeam === 'string' 
              ? JSON.parse(initialValues.thirdStageTeam || '[]') 
              : []),
      };

      form.setFieldsValue(formValues);
    }
  }, [initialValues, form]);

  const handleSubmit = async (values: any) => {
    try {
      
      // 检查表单验证状态
      try {
        await form.validateFields();
      } catch (validationError) {
        message.error('请检查表单填写是否正确');
        return;
      }
      
      const { dateRange, ...otherValues } = values;
      

      
      const formData = {
        ...otherValues,
        startDate: dateRange?.[0]?.format('YYYY-MM-DD'),
        endDate: dateRange?.[1]?.format('YYYY-MM-DD'),
        // 转换金额字段
        budget: values.budget ? Number(values.budget) : undefined,
        contractAmount: values.contractAmount ? Number(values.contractAmount) : undefined,
        materialCost: values.materialCost ? Number(values.materialCost) : undefined,
        deliveryCost: values.deliveryCost ? Number(values.deliveryCost) : undefined,
        grossProfit: values.grossProfit ? Number(values.grossProfit) : undefined,
        grossProfitMargin: values.grossProfitMargin ? Number(values.grossProfitMargin) : undefined,
        // 转换毛利率：从百分比数值转换为小数形式
        grossProfitRate: values.grossProfitRate ? Number(values.grossProfitRate) / 100 : undefined,
      };
      
      if (typeof onSubmit !== 'function') {
        message.error('提交函数配置错误');
        return;
      }
      
      await onSubmit(formData);
      
      // 重置表单
      form.resetFields();
    } catch (error) {
      message.error(`提交失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  };

  const tabItems = [
    {
      key: 'basic',
      label: '项目基础信息',
      children: (
        <div className="space-y-4">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="项目名称"
                rules={[
                  { required: true, message: '请输入项目名称' },
                  {
                    validator: async (_, value) => {
                      if (!value || !value.trim()) {
                        return Promise.resolve();
                      }

                      try {
                        const response = await fetch('/api/projects/check-name', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            name: value.trim(),
                            excludeId: isEdit ? initialValues?.id : undefined,
                          }),
                        });

                        if (!response.ok) {
                          throw new Error('网络请求失败');
                        }

                        const data = await response.json();
                        if (data.isDuplicate) {
                          return Promise.reject(new Error(data.message));
                        }
                        return Promise.resolve();
                      } catch (error) {
                        // 网络错误时不阻止提交，只在控制台记录错误
                        return Promise.resolve();
                      }
                    },
                  },
                ]}
              >                <Input
              placeholder="请输入项目名称"
              maxLength={40}
              showCount
              allowClear
            />              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="budget"
                label="项目预计金额（万元）"
              >
                <InputNumber
                  className="w-full"
                  placeholder="请输入项目金额"
                  min={0}
                  precision={2}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="projectIntro"
            label="项目简介"
          >
            <TextArea rows={4} placeholder="请输入项目简介" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="projectManagerId"
                label="项目经理"
              >
                <Select
                  placeholder="请选择项目经理"
                  showSearch
                  optionFilterProp="children"
                  allowClear
                >
                  {users.map(user => (
                    <Option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="marketStaff"
                label="市场人员"
              >
                <Input
                  placeholder="请输入市场人员姓名"
                />
              </Form.Item>
            </Col>
          </Row>

          {/* 项目分类字段 - 只对项目经理或管理员显示 */}
          {(currentUser?.role === 'ADMIN' || 
            (initialValues?.projectManagerId && currentUser?.id === initialValues.projectManagerId) ||
            (!isEdit && currentUser?.role === 'USER')) && (
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="category"
                  label="项目分类"
                  initialValue={ProjectCategory.ACTIVE}
                >
                  <Select placeholder="请选择项目分类">
                    <Option value={ProjectCategory.INACTIVE}>不活跃</Option>
                    <Option value={ProjectCategory.ACTIVE}>活跃</Option>
                    <Option value={ProjectCategory.KEY}>重点</Option>
                    <Option value={ProjectCategory.CLOSED}>已成交</Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          )}
        </div>
      ),
    },
    // 只在非编辑模式下显示项目推动汇报
    ...(!isEdit ? [{
      key: 'progress',
      label: '项目推动汇报',
      children: (
        <div className="space-y-4">
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="status"
                label="项目状态"
                initialValue={ProjectStatus.LV2}
              >
                <Select>
                  <Option value={ProjectStatus.LV2}>{getStatusText(ProjectStatus.LV2)}</Option>
                  <Option value={ProjectStatus.LV3}>{getStatusText(ProjectStatus.LV3)}</Option>
                  <Option value={ProjectStatus.LV4}>{getStatusText(ProjectStatus.LV4)}</Option>
                  <Option value={ProjectStatus.LV5}>{getStatusText(ProjectStatus.LV5)}</Option>
                  <Option value={ProjectStatus.LV6}>{getStatusText(ProjectStatus.LV6)}</Option>
                  <Option value={ProjectStatus.LV7}>{getStatusText(ProjectStatus.LV7)}</Option>
                  <Option value={ProjectStatus.LV8}>{getStatusText(ProjectStatus.LV8)}</Option>
                  <Option value={ProjectStatus.LV9}>{getStatusText(ProjectStatus.LV9)}</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="priority"
                label="项目优先级"
                initialValue={Priority.MEDIUM}
              >
                <Select>
                  <Option value={Priority.LOW}>低</Option>
                  <Option value={Priority.MEDIUM}>中</Option>
                  <Option value={Priority.HIGH}>高</Option>
                  <Option value={Priority.URGENT}>紧急</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="projectOwnership"
                label="项目归属"
              >
                <Select placeholder="请选择项目归属">
                  <Option value={ProjectOwnership.EQUIPMENT_SALES}>设备销售</Option>
                  <Option value={ProjectOwnership.OPERATION}>运营</Option>
                  <Option value={ProjectOwnership.INDUSTRY_SERVICE}>产业服务</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="milestones"
            label="里程碑事件"
          >
            <TextArea
              rows={3}
              placeholder="请输入里程碑事件"
            />
          </Form.Item>

          <Form.Item
            name="weeklyWork"
            label="本周工作"
          >
            <TextArea
              rows={3}
              placeholder="请输入本周工作内容"
            />
          </Form.Item>

          <Form.Item
            name="nextWeekPlan"
            label="下周工作计划"
          >
            <TextArea
              rows={3}
              placeholder="请输入下周工作计划"
            />
          </Form.Item>
        </div>
      ),
    }] : []),

     {
       key: 'financial',
      label: '经济测算',
      children: (
        <div className="space-y-4">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="materialCost"
                label="物料成本（万元）"
              >
                <InputNumber
                  className="w-full"
                  placeholder="请输入物料成本"
                  min={0}
                  precision={2}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deliveryCost"
                label="交付成本（万元）"
              >
                <InputNumber
                  className="w-full"
                  placeholder="请输入交付成本"
                  min={0}
                  precision={2}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="contractAmount"
                label="合同金额（万元）"
              >
                <InputNumber
                  className="w-full"
                  placeholder="请输入合同金额"
                  min={0}
                  precision={2}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="grossProfit"
                label="毛利（万元）"
              >
                <InputNumber
                  className="w-full"
                  placeholder="请输入毛利"
                  precision={2}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="grossProfitRate"
            label="毛利率（%）"
          >
            <InputNumber
              className="w-full"
              placeholder="请输入毛利率"
              min={0}
              max={100}
              precision={2}
            />
          </Form.Item>
        </div>
      ),
    },
    {
      key: 'team',
      label: '团队分工',
      children: (
        <div className="space-y-6">
          {/* 第一阶段团队 */}
          <Card title="售前方案支持阶段" size="small">
            <Form.List name="firstStageTeam">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row key={key} gutter={16} align="middle">
                      <Col span={10}>
                        <Form.Item
                          {...restField}
                          name={[name, 'userId']}
                          label="团队成员"
                        >
                          <Select placeholder="选择团队成员">
                            {users.map(user => (
                              <Option key={user.id} value={user.id}>
                                {user.name}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          {...restField}
                          name={[name, 'responsibilities']}
                          label="职责"
                        >
                          <Input placeholder="职责描述" />
                        </Form.Item>
                      </Col>
                      <Col span={2}>
                        <MinusCircleOutlined onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      block
                      icon={<PlusOutlined />}
                    >
                      添加售前方案支持阶段成员
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Card>

          {/* 第二阶段团队 */}
          <Card title="招投标支持阶段" size="small">
            <Form.List name="secondStageTeam">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row key={key} gutter={16} align="middle">
                      <Col span={10}>
                        <Form.Item
                          {...restField}
                          name={[name, 'userId']}
                          label="团队成员"
                        >
                          <Select placeholder="选择团队成员">
                            {users.map(user => (
                              <Option key={user.id} value={user.id}>
                                {user.name}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          {...restField}
                          name={[name, 'responsibilities']}
                          label="职责"
                        >
                          <Input placeholder="职责描述" />
                        </Form.Item>
                      </Col>
                      <Col span={2}>
                        <MinusCircleOutlined onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      block
                      icon={<PlusOutlined />}
                    >
                      添加招投标支持阶段成员
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Card>

          {/* 第三阶段团队 */}
          <Card title="细化设计阶段" size="small">
            <Form.List name="thirdStageTeam">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }) => (
                    <Row key={key} gutter={16} align="middle">
                      <Col span={10}>
                        <Form.Item
                          {...restField}
                          name={[name, 'userId']}
                          label="团队成员"
                        >
                          <Select placeholder="选择团队成员">
                            {users.map(user => (
                              <Option key={user.id} value={user.id}>
                                {user.name}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          {...restField}
                          name={[name, 'responsibilities']}
                          label="职责"
                        >
                          <Input placeholder="职责描述" />
                        </Form.Item>
                      </Col>
                      <Col span={2}>
                        <MinusCircleOutlined onClick={() => remove(name)} />
                      </Col>
                    </Row>
                  ))}
                  <Form.Item>
                    <Button
                      type="dashed"
                      onClick={() => add()}
                      block
                      icon={<PlusOutlined />}
                    >
                      添加细化设计阶段成员
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Card>
        </div>
      ),
    },
  ];

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      onFinishFailed={(errorInfo) => {
        message.error('请检查表单填写是否正确');
      }}
      className="project-form"
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        className="mb-6"
      />

      <Divider />

      <Form.Item className="mb-0 text-right">
        <Space>
          <Button onClick={onCancel}>
            取消
          </Button>
          <Button 
            type="primary" 
            htmlType="submit" 
            loading={loading}

          >
            {isEdit ? '保存修改' : '创建项目'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default ProjectForm;