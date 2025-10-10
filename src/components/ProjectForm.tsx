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
      console.log('=== 表单提交开始 ===');
      console.log('1. 原始表单数据 values:', JSON.stringify(values, null, 2));
      
      // 检查表单验证状态
      try {
        await form.validateFields();
        console.log('2. 表单验证通过');
      } catch (validationError) {
        console.error('表单验证失败:', validationError);
        message.error('表单校验不通过');
        return;
      }
      
      // 提取日期范围，保留其他所有字段
      const { dateRange, ...otherValues } = values;
      
      console.log('3. 解构后的数据:');
      console.log('   - dateRange:', dateRange);
      console.log('   - otherValues:', JSON.stringify(otherValues, null, 2));
      console.log('   - otherValues.name:', otherValues.name);
      console.log('   - typeof otherValues.name:', typeof otherValues.name);
      console.log('   - otherValues.name length:', otherValues.name?.length);
      
      // 构建最终提交数据 - 确保name字段不被覆盖
      const formData = {
        // 首先设置所有原始字段（除了dateRange）
        ...otherValues,
        // 然后处理日期字段
        startDate: dateRange?.[0]?.format('YYYY-MM-DD'),
        endDate: dateRange?.[1]?.format('YYYY-MM-DD'),
        // 最后处理需要转换的数值字段，但要确保不覆盖name字段
        ...(values.budget !== undefined && { budget: Number(values.budget) }),
        ...(values.contractAmount !== undefined && { contractAmount: Number(values.contractAmount) }),
        ...(values.materialCost !== undefined && { materialCost: Number(values.materialCost) }),
        ...(values.deliveryCost !== undefined && { deliveryCost: Number(values.deliveryCost) }),
        ...(values.grossProfit !== undefined && { grossProfit: Number(values.grossProfit) }),
        ...(values.grossProfitMargin !== undefined && { grossProfitMargin: Number(values.grossProfitMargin) }),
        // 转换毛利率：从百分比数值转换为小数形式
        ...(values.grossProfitRate !== undefined && { grossProfitRate: Number(values.grossProfitRate) / 100 }),
      };
      
      console.log('4. 最终提交数据 formData:', JSON.stringify(formData, null, 2));
      console.log('5. formData.name 详细信息:');
      console.log('   - formData.name:', formData.name);
      console.log('   - typeof formData.name:', typeof formData.name);
      console.log('   - formData.name length:', formData.name?.length);
      console.log('   - formData.name trimmed:', formData.name?.trim());
      
      // 验证必要字段
      if (!formData.name || !formData.name.trim()) {
        console.error('6. 错误：项目名称为空');
        message.error('项目名称不能为空');
        return;
      }
      
      console.log('7. 准备调用 onSubmit 函数');
      console.log('   - onSubmit 类型:', typeof onSubmit);
      console.log('   - onSubmit 是否为函数:', typeof onSubmit === 'function');
      
      if (typeof onSubmit !== 'function') {
        console.error('8. 错误：onSubmit 不是函数');
        message.error('提交函数配置错误');
        return;
      }
      
      console.log('9. 调用 onSubmit 函数...');
      await onSubmit(formData);
      console.log('10. onSubmit 调用成功');
      
      // 重置表单
      form.resetFields();
      console.log('11. 表单重置完成');
      console.log('=== 表单提交结束 ===');
    } catch (error) {
      console.error('表单提交过程中发生错误:', error);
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
                  {
                    validator: (_, value) => {
                      if (!value) {
                        return Promise.reject(new Error('请输入项目名称'));
                      }
                      if (!value.trim()) {
                        return Promise.reject(new Error('项目名称不能为空格'));
                      }
                      return Promise.resolve();
                    }
                  },
                  // 临时注释掉异步验证器以排查问题
                  // {
                  //   validator: async (_, value) => {
                  //     // 只有当字段有值且不为空时才执行异步验证
                  //     // 如果字段为空或只有空格，让前面的验证规则处理，这里直接跳过
                  //     if (!value || !value.trim()) {
                  //       return Promise.resolve();
                  //     }

                  //     // 创建带超时的fetch请求
                  //     const fetchWithTimeout = async (url: string, options: RequestInit, timeout: number = 5000) => {
                  //       const controller = new AbortController();
                  //       const timeoutId = setTimeout(() => controller.abort(), timeout);
                        
                  //       try {
                  //         const response = await fetch(url, {
                  //           ...options,
                  //           signal: controller.signal,
                  //         });
                  //         clearTimeout(timeoutId);
                  //         return response;
                  //       } catch (error) {
                  //         clearTimeout(timeoutId);
                  //         throw error;
                  //       }
                  //     };

                  //     // 重试机制
                  //     const maxRetries = 2;
                  //     let lastError: Error | null = null;

                  //     for (let attempt = 0; attempt <= maxRetries; attempt++) {
                  //       try {
                  //         // 获取token用于认证
                  //         const token = localStorage.getItem('token');
                  //         const headers: Record<string, string> = {
                  //           'Content-Type': 'application/json',
                  //         };
                          
                  //         if (token) {
                  //           headers.Authorization = `Bearer ${token}`;
                  //         }

                  //         const response = await fetchWithTimeout('/api/projects/check-name', {
                  //           method: 'POST',
                  //           headers,
                  //           body: JSON.stringify({
                  //             name: value.trim(),
                  //             excludeId: isEdit ? initialValues?.id : undefined,
                  //           }),
                  //         }, 5000);

                  //         if (!response.ok) {
                  //           throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                  //         }

                  //         const data = await response.json();
                  //         if (data.isDuplicate) {
                  //           return Promise.reject(new Error(data.message || '项目名称已存在'));
                  //         }
                  //         return Promise.resolve();
                  //       } catch (error: any) {
                  //         lastError = error;
                          
                  //         // 如果是最后一次尝试，处理错误
                  //         if (attempt === maxRetries) {
                  //           console.warn('项目名称验证失败:', error.message);
                            
                  //           // 区分不同类型的错误
                  //           if (error.name === 'AbortError') {
                  //             console.warn('项目名称验证超时，允许提交');
                  //             return Promise.resolve(); // 超时时不阻止提交
                  //           } else if (error.message.includes('HTTP 4')) {
                  //             // 4xx错误可能是真正的验证错误，显示给用户
                  //             return Promise.reject(new Error('项目名称验证失败，请稍后重试'));
                  //           } else {
                  //             // 网络错误等其他错误不阻止提交
                  //             console.warn('网络错误，允许提交:', error.message);
                  //             return Promise.resolve();
                  //           }
                  //         }
                          
                  //         // 重试前等待一小段时间
                  //         await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
                  //       }
                  //     }

                  //     // 理论上不会到达这里，但为了类型安全
                  //     return Promise.resolve();
                  //   },
                  // },
                ]}>
                <Input
                  placeholder="请输入项目名称"
                  maxLength={40}
                  showCount
                  allowClear
                />
              </Form.Item>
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
        console.log('=== 表单验证失败详情 ===');
        console.log('完整错误信息:', errorInfo);
        console.log('验证失败的字段:', errorInfo.errorFields);
        
        // 提取具体的错误信息
        const failedFields = errorInfo.errorFields?.map(field => ({
          field: field.name?.join('.') || '未知字段',
          errors: field.errors || []
        })) || [];
        
        console.log('失败字段详情:', failedFields);
        
        // 构建详细的错误提示
        if (failedFields.length > 0) {
          const firstError = failedFields[0];
          const errorMessage = `表单提交失败 - ${firstError.field}: ${firstError.errors[0] || '验证失败'}`;
          console.log('显示错误信息:', errorMessage);
          message.error(errorMessage);
        } else {
          console.log('显示通用错误信息');
          message.error('表单提交失败 - 请检查必填项');
        }
        console.log('========================');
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