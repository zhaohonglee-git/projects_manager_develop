import React, { useState } from 'react';
import { Card, Button, Space, Typography, Alert, Divider, Input, message } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

interface ApiTestResult {
  endpoint: string;
  status: 'success' | 'error' | 'loading';
  response?: any;
  error?: string;
  duration?: number;
}

const DebugApi: React.FC = () => {
  const [testResults, setTestResults] = useState<ApiTestResult[]>([]);
  const [testProjectName, setTestProjectName] = useState('测试项目名称');
  const [isTestingAll, setIsTestingAll] = useState(false);

  const updateTestResult = (endpoint: string, result: Partial<ApiTestResult>) => {
    setTestResults(prev => {
      const existing = prev.find(r => r.endpoint === endpoint);
      if (existing) {
        return prev.map(r => r.endpoint === endpoint ? { ...r, ...result } : r);
      } else {
        return [...prev, { endpoint, ...result } as ApiTestResult];
      }
    });
  };

  const testApiEndpoint = async (endpoint: string, options: RequestInit = {}) => {
    const startTime = Date.now();
    updateTestResult(endpoint, { status: 'loading' });
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(endpoint, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          ...options.headers,
        },
        ...options,
      });
      
      const duration = Date.now() - startTime;
      const responseData = await response.json();
      
      if (response.ok) {
        updateTestResult(endpoint, {
          status: 'success',
          response: responseData,
          duration,
        });
      } else {
        updateTestResult(endpoint, {
          status: 'error',
          error: `HTTP ${response.status}: ${responseData.error || responseData.message || '未知错误'}`,
          duration,
        });
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      updateTestResult(endpoint, {
        status: 'error',
        error: error instanceof Error ? error.message : '网络错误',
        duration,
      });
    }
  };

  const testProjectNameCheck = async () => {
    await testApiEndpoint('/api/projects/check-name', {
      method: 'POST',
      body: JSON.stringify({
        name: testProjectName,
        excludeId: undefined,
      }),
    });
  };

  const testAllEndpoints = async () => {
    setIsTestingAll(true);
    setTestResults([]);
    
    try {
      // 测试基础API端点
      await testApiEndpoint('/api/health');
      await testApiEndpoint('/api/auth/me');
      await testApiEndpoint('/api/projects');
      await testApiEndpoint('/api/users');
      
      // 测试项目名称检查
      await testProjectNameCheck();
      
      message.success('所有API测试完成');
    } catch (error) {
      message.error('API测试过程中出现错误');
    } finally {
      setIsTestingAll(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  const renderTestResult = (result: ApiTestResult) => {
    const getStatusIcon = () => {
      switch (result.status) {
        case 'success':
          return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
        case 'error':
          return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
        case 'loading':
          return <LoadingOutlined style={{ color: '#1890ff' }} />;
        default:
          return null;
      }
    };

    return (
      <Card key={result.endpoint} size="small" style={{ marginBottom: 8 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space>
            {getStatusIcon()}
            <Text strong>{result.endpoint}</Text>
            {result.duration && (
              <Text type="secondary">({result.duration}ms)</Text>
            )}
          </Space>
          
          {result.status === 'error' && result.error && (
            <Alert
              message="错误信息"
              description={result.error}
              type="error"
            />
          )}
          
          {result.status === 'success' && result.response && (
            <Alert
              message="响应成功"
              description={
                <pre style={{ margin: 0, fontSize: '12px', maxHeight: '200px', overflow: 'auto' }}>
                  {JSON.stringify(result.response, null, 2)}
                </pre>
              }
              type="success"
            />
          )}
        </Space>
      </Card>
    );
  };

  return (
    <div className="p-6">
      <Card>
        <Title level={2}>API 调试工具</Title>
        <Paragraph>
          此页面用于测试生产环境中的API连接状态，特别是项目创建表单中的API调用。
        </Paragraph>
        
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={4}>环境信息</Title>
            <Space direction="vertical">
              <Text>当前域名: {window.location.origin}</Text>
              <Text>API基础URL: {import.meta.env.VITE_API_URL || '/api'}</Text>
              <Text>认证Token: {localStorage.getItem('token') ? '已设置' : '未设置'}</Text>
            </Space>
          </div>
          
          <Divider />
          
          <div>
            <Title level={4}>快速测试</Title>
            <Space wrap>
              <Button 
                type="primary" 
                onClick={testAllEndpoints}
                loading={isTestingAll}
              >
                测试所有API端点
              </Button>
              <Button onClick={() => testApiEndpoint('/api/health')}>
                测试健康检查
              </Button>
              <Button onClick={() => testApiEndpoint('/api/auth/me')}>
                测试用户认证
              </Button>
              <Button onClick={() => testApiEndpoint('/api/projects')}>
                测试项目列表
              </Button>
              <Button onClick={clearResults} danger>
                清空结果
              </Button>
            </Space>
          </div>
          
          <Divider />
          
          <div>
            <Title level={4}>项目名称检查测试</Title>
            <Space>
              <Input
                value={testProjectName}
                onChange={(e) => setTestProjectName(e.target.value)}
                placeholder="输入要测试的项目名称"
                style={{ width: 200 }}
              />
              <Button onClick={testProjectNameCheck}>
                测试项目名称检查
              </Button>
            </Space>
            <Paragraph type="secondary" style={{ marginTop: 8 }}>
              这是导致"请检查表单是否正确"错误的关键API调用
            </Paragraph>
          </div>
          
          <Divider />
          
          <div>
            <Title level={4}>测试结果</Title>
            {testResults.length === 0 ? (
              <Alert
                message="暂无测试结果"
                description="点击上方按钮开始测试API端点"
                type="info"
              />
            ) : (
              <div>
                {testResults.map(renderTestResult)}
              </div>
            )}
          </div>
        </Space>
      </Card>
    </div>
  );
};

export default DebugApi;