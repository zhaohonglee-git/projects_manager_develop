import React, { useState } from 'react';
import {
  Card,
  Upload,
  Button,
  Steps,
  Table,
  Alert,
  Progress,
  Typography,
  Space,
  Divider,
  Tag,
  Modal,
  List,
  message,
  Row,
  Col,
  Statistic
} from 'antd';
import {
  UploadOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  FileExcelOutlined,
  InfoCircleOutlined
} from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd';
import { useAuthStore } from '../store/authStore';
import { api } from '../lib/api';

const { Title, Text, Paragraph } = Typography;
const { Step } = Steps;

interface ImportPreviewData {
  totalRows: number;
  validRows: number;
  errorRows: number;
  validData: any[];
  errors: any[];
  hasMore: {
    validData: boolean;
    errors: boolean;
  };
}

interface ImportResult {
  totalProcessed: number;
  successful: number;
  failed: number;
  validationErrors: number;
  importErrors: any[];
}

const DataImport: React.FC = () => {
  const { user } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(0);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previewData, setPreviewData] = useState<ImportPreviewData | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [importing, setImporting] = useState(false);

  // 检查权限
  if (user?.role !== 'ADMIN') {
    return (
      <Card>
        <Alert
          message="权限不足"
          description="只有管理员可以访问数据导入功能"
          type="warning"
          showIcon
        />
      </Card>
    );
  }

  // 下载模板
  const downloadTemplate = async () => {
    try {
      const response = await fetch('/api/import/template', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('下载模板失败');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '项目导入模板.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      message.success('模板下载成功');
    } catch (error) {
      console.error('下载模板失败:', error);
      message.error('下载模板失败');
    }
  };

  // 文件上传配置
  const uploadProps: UploadProps = {
    accept: '.xlsx,.xls,.csv',
    fileList,
    beforeUpload: (file) => {
      const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
                     file.type === 'application/vnd.ms-excel' ||
                     file.type === 'text/csv';
      if (!isExcel) {
        message.error('只能上传Excel文件(.xlsx, .xls)或CSV文件!');
        return false;
      }
      const isLt10M = file.size / 1024 / 1024 < 10;
      if (!isLt10M) {
        message.error('文件大小不能超过10MB!');
        return false;
      }
      return false; // 阻止自动上传
    },
    onChange: (info) => {
      setFileList(info.fileList.slice(-1)); // 只保留最新的一个文件
    },
    onRemove: () => {
      setFileList([]);
      setPreviewData(null);
      setImportResult(null);
      setCurrentStep(0);
    }
  };

  // 预览数据
  const previewImportData = async () => {
    if (fileList.length === 0) {
      message.error('请先选择文件');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', fileList[0].originFileObj as File);

      const response = await api.post('/import/preview', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setPreviewData(response.data.data);
        setCurrentStep(1);
        message.success('数据预览成功');
      } else {
        message.error(response.data.error?.message || '预览失败');
      }
    } catch (error: any) {
      console.error('预览数据失败:', error);
      message.error(error.response?.data?.error?.message || '预览数据失败');
    } finally {
      setUploading(false);
    }
  };

  // 执行导入
  const executeImport = async () => {
    if (fileList.length === 0) {
      message.error('请先选择文件');
      return;
    }

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', fileList[0].originFileObj as File);

      const response = await api.post('/import/execute', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setImportResult(response.data.data);
        setCurrentStep(2);
        message.success(response.data.message || '导入完成');
      } else {
        message.error(response.data.error?.message || '导入失败');
      }
    } catch (error: any) {
      console.error('执行导入失败:', error);
      message.error(error.response?.data?.error?.message || '执行导入失败');
    } finally {
      setImporting(false);
    }
  };

  // 重新开始
  const resetImport = () => {
    setFileList([]);
    setPreviewData(null);
    setImportResult(null);
    setCurrentStep(0);
  };

  // 预览数据表格列
  const previewColumns = [
    {
      title: '项目名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (status: string) => (
        <Tag color={status === 'LV1' ? 'blue' : status === 'LV2' ? 'green' : 'orange'}>
          {status}
        </Tag>
      )
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: 80,
      render: (priority: string) => {
        const colors = {
          LOW: 'default',
          MEDIUM: 'blue',
          HIGH: 'orange',
          URGENT: 'red'
        };
        return <Tag color={colors[priority as keyof typeof colors]}>{priority}</Tag>;
      }
    },
    {
      title: '预算',
      dataIndex: 'budget',
      key: 'budget',
      width: 100,
      render: (budget: number) => budget ? `¥${budget.toLocaleString()}` : '-'
    },
    {
      title: '合同金额',
      dataIndex: 'contractAmount',
      key: 'contractAmount',
      width: 120,
      render: (amount: number) => amount ? `¥${amount.toLocaleString()}` : '-'
    },
    {
      title: '项目经理邮箱',
      dataIndex: 'projectManagerEmail',
      key: 'projectManagerEmail',
      width: 180,
    },
    {
      title: '项目类别',
      dataIndex: 'category',
      key: 'category',
      width: 100,
      render: (category: string) => {
        const colors = {
          INACTIVE: 'default',
          ACTIVE: 'green',
          KEY: 'gold',
          CLOSED: 'red'
        };
        return <Tag color={colors[category as keyof typeof colors]}>{category}</Tag>;
      }
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Card>
        <Title level={2}>
          <FileExcelOutlined /> 数据导入
        </Title>
        <Paragraph type="secondary">
          支持从Excel文件批量导入项目数据。请先下载模板，按照模板格式填写数据后上传。
        </Paragraph>

        <Steps current={currentStep} style={{ marginBottom: '32px' }}>
          <Step title="上传文件" description="选择Excel文件" />
          <Step title="预览数据" description="验证数据格式" />
          <Step title="导入完成" description="查看导入结果" />
        </Steps>

        {/* 步骤1: 文件上传 */}
        {currentStep === 0 && (
          <Card title="第一步：上传Excel文件" style={{ marginBottom: '24px' }}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Alert
                message="使用说明"
                description={
                  <div>
                    <p>1. 请先下载Excel模板，按照模板格式填写项目数据</p>
                    <p>2. 支持的文件格式：.xlsx, .xls, .csv</p>
                    <p>3. 文件大小限制：10MB以内</p>
                    <p>4. 项目经理邮箱必须是系统中已存在的用户邮箱</p>
                  </div>
                }
                type="info"
                showIcon
              />
              
              <Space>
                <Button 
                  type="primary" 
                  icon={<DownloadOutlined />} 
                  onClick={downloadTemplate}
                >下载Excel模板</Button>
              </Space>

              <Upload.Dragger {...uploadProps} style={{ padding: '40px' }}>
                <p className="ant-upload-drag-icon">
                  <FileExcelOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
                </p>
                <p className="ant-upload-text">点击或拖拽Excel文件到此区域上传</p>
                <p className="ant-upload-hint">
                  支持单个文件上传，文件格式：.xlsx, .xls, .csv
                </p>
              </Upload.Dragger>

              {fileList.length > 0 && (
                <Space>
                  <Button 
                    type="primary" 
                    icon={<UploadOutlined />}
                    loading={uploading}
                    onClick={previewImportData}
                  >
                    预览数据
                  </Button>
                </Space>
              )}
            </Space>
          </Card>
        )}

        {/* 步骤2: 数据预览 */}
        {currentStep === 1 && previewData && (
          <Card title="第二步：数据预览与验证" style={{ marginBottom: '24px' }}>
            <Row gutter={16} style={{ marginBottom: '24px' }}>
              <Col span={6}>
                <Statistic title="总行数" value={previewData.totalRows} />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="有效数据" 
                  value={previewData.validRows} 
                  valueStyle={{ color: '#3f8600' }}
                  prefix={<CheckCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="错误数据" 
                  value={previewData.errorRows} 
                  valueStyle={{ color: '#cf1322' }}
                  prefix={<ExclamationCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="成功率" 
                  value={((previewData.validRows / previewData.totalRows) * 100).toFixed(1)} 
                  suffix="%"
                  valueStyle={{ 
                    color: previewData.validRows / previewData.totalRows > 0.8 ? '#3f8600' : '#cf1322' 
                  }}
                />
              </Col>
            </Row>

            {previewData.errorRows > 0 && (
              <Alert
                message={`发现 ${previewData.errorRows} 行数据存在错误`}
                description="请检查错误详情，修正后重新上传"
                type="warning"
                showIcon
                action={
                  <Button size="small" onClick={() => setShowErrorModal(true)}>
                    查看错误详情
                  </Button>
                }
                style={{ marginBottom: '16px' }}
              />
            )}

            {previewData.validRows > 0 && (
              <>
                <Title level={4}>有效数据预览（前10条）</Title>
                <Table
                  columns={previewColumns}
                  dataSource={previewData.validData}
                  pagination={false}
                  scroll={{ x: 1200 }}
                  size="small"
                  style={{ marginBottom: '24px' }}
                />
                {previewData.hasMore.validData && (
                  <Text type="secondary">还有更多数据未显示...</Text>
                )}
              </>
            )}

            <Space>
              <Button onClick={() => setCurrentStep(0)}>返回上一步</Button>
              <Button 
                type="primary" 
                disabled={previewData.validRows === 0}
                loading={importing}
                onClick={executeImport}
              >
                确认导入 ({previewData.validRows} 条)
              </Button>
            </Space>
          </Card>
        )}

        {/* 步骤3: 导入结果 */}
        {currentStep === 2 && importResult && (
          <Card title="第三步：导入完成" style={{ marginBottom: '24px' }}>
            <Row gutter={16} style={{ marginBottom: '24px' }}>
              <Col span={6}>
                <Statistic title="处理总数" value={importResult.totalProcessed} />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="成功导入" 
                  value={importResult.successful} 
                  valueStyle={{ color: '#3f8600' }}
                  prefix={<CheckCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="导入失败" 
                  value={importResult.failed} 
                  valueStyle={{ color: '#cf1322' }}
                  prefix={<ExclamationCircleOutlined />}
                />
              </Col>
              <Col span={6}>
                <Statistic 
                  title="成功率" 
                  value={((importResult.successful / importResult.totalProcessed) * 100).toFixed(1)} 
                  suffix="%"
                  valueStyle={{ 
                    color: importResult.successful / importResult.totalProcessed > 0.8 ? '#3f8600' : '#cf1322' 
                  }}
                />
              </Col>
            </Row>

            {importResult.successful > 0 && (
              <Alert
                message="导入成功"
                description={`成功导入 ${importResult.successful} 个项目到数据库`}
                type="success"
                showIcon
                style={{ marginBottom: '16px' }}
              />
            )}

            {importResult.failed > 0 && (
              <Alert
                message={`${importResult.failed} 个项目导入失败`}
                description="请检查失败详情，修正后重新导入"
                type="error"
                showIcon
                action={
                  <Button size="small" onClick={() => setShowErrorModal(true)}>
                    查看失败详情
                  </Button>
                }
                style={{ marginBottom: '16px' }}
              />
            )}

            <Space>
              <Button type="primary" onClick={resetImport}>
                重新导入
              </Button>
              <Button onClick={() => window.location.href = '/projects'}>
                查看项目列表
              </Button>
            </Space>
          </Card>
        )}

        {/* 错误详情弹窗 */}
        <Modal
          title="错误详情"
          open={showErrorModal}
          onCancel={() => setShowErrorModal(false)}
          footer={[
            <Button key="close" onClick={() => setShowErrorModal(false)}>
              关闭
            </Button>
          ]}
          width={800}
        >
          {previewData?.errors && previewData.errors.length > 0 && (
            <>
              <Title level={5}>数据验证错误</Title>
              <List
                dataSource={previewData.errors}
                renderItem={(error: any) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />}
                      title={`第 ${error.rowIndex} 行`}
                      description={
                        <div>
                          {error.errors.map((err: any, index: number) => (
                            <div key={index}>
                              <Text strong>{err.field}:</Text> {err.message}
                              {err.value && <Text type="secondary"> (当前值: {err.value})</Text>}
                            </div>
                          ))}
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />
              {previewData.hasMore.errors && (
                <Text type="secondary">还有更多错误未显示...</Text>
              )}
            </>
          )}

          {importResult?.importErrors && importResult.importErrors.length > 0 && (
            <>
              <Divider />
              <Title level={5}>导入错误</Title>
              <List
                dataSource={importResult.importErrors}
                renderItem={(error: any) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />}
                      title={`第 ${error.rowIndex} 行 - ${error.projectName}`}
                      description={error.error}
                    />
                  </List.Item>
                )}
              />
            </>
          )}
        </Modal>
      </Card>
    </div>
  );
};

export default DataImport;