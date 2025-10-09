import React, { useEffect, useState } from 'react';
import { Card, Typography, Space, Divider } from 'antd';
import { useProjectStore } from '../store/projectStore';
import { api } from '../lib/api';

const { Title, Text, Paragraph } = Typography;

const DebugData: React.FC = () => {
  const { projects, fetchProjects } = useProjectStore();
  const [apiData, setApiData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const testDirectApi = async () => {
    setLoading(true);
    try {
      const response = await api.get('/projects');
      setApiData(response.data);
      console.log('直接API调用结果:', response.data);
    } catch (error) {
      console.error('API调用错误:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <Card>
        <Title level={2}>数据调试页面</Title>
        
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={4}>Store中的项目数据</Title>
            <Text>项目数量: {projects.length}</Text>
            {projects.length > 0 && (
              <div>
                <Paragraph>
                  <Text strong>第一个项目:</Text>
                  <br />
                  名称: {projects[0].name}
                  <br />
                  ID: {projects[0].id}
                  <br />
                  合同金额: {projects[0].contractAmount} (类型: {typeof projects[0].contractAmount})
                  <br />
                  合同金额是否为真值: {projects[0].contractAmount ? '是' : '否'}
                  <br />
                  完整项目对象: {JSON.stringify(projects[0], null, 2)}
                </Paragraph>
              </div>
            )}
          </div>

          <Divider />

          <div>
            <Title level={4}>直接API测试</Title>
            <button 
              onClick={testDirectApi} 
              disabled={loading}
              style={{ marginBottom: '16px', padding: '8px 16px' }}
            >
              {loading ? '测试中...' : '测试直接API调用'}
            </button>
            
            {apiData && (
              <div>
                <Text strong>API响应数据:</Text>
                <pre style={{ background: '#f5f5f5', padding: '16px', overflow: 'auto' }}>
                  {JSON.stringify(apiData, null, 2)}
                </pre>
                
                {apiData.data && apiData.data.length > 0 && (
                  <div>
                    <Text strong>第一个项目的合同金额:</Text>
                    <br />
                    值: {apiData.data[0].contractAmount}
                    <br />
                    类型: {typeof apiData.data[0].contractAmount}
                    <br />
                    是否为真值: {apiData.data[0].contractAmount ? '是' : '否'}
                  </div>
                )}
              </div>
            )}
          </div>
        </Space>
      </Card>
    </div>
  );
};

export default DebugData;