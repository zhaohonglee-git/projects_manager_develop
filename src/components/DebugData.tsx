import React, { useEffect, useState } from 'react';
import { Card, Typography, Divider, Space, Button } from 'antd';
import { useProjectStore } from '../store/projectStore';
import { api } from '../lib/api';
import { Project } from '../types';

const { Title, Text, Paragraph } = Typography;

const DebugData: React.FC = () => {
  const { projects, fetchProjects } = useProjectStore();
  const [apiData, setApiData] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFetchFromStore = async () => {
    setLoading(true);
    setError(null);
    try {
      await fetchProjects();
    } catch (err) {
      setError('从Store获取数据失败: ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchFromAPI = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/projects');
      console.log('直接API调用响应:', response);
      console.log('响应数据:', response.data);
      
      if (response.data.success) {
        setApiData(response.data.data);
        console.log('设置API数据:', response.data.data);
      } else {
        setError('API返回失败: ' + response.data.message);
      }
    } catch (err) {
      console.error('API调用错误:', err);
      setError('直接API调用失败: ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleFetchFromStore();
    handleFetchFromAPI();
  }, []);

  const renderProjectData = (project: Project, source: string) => {
    return (
      <Card key={`${source}-${project.id}`} size="small" style={{ marginBottom: 8 }}>
        <Space direction="vertical" size="small" style={{ width: '100%' }}>
          <Text strong>项目名称: {project.name}</Text>
          <Text>ID: {project.id}</Text>
          <Text>状态: {project.status}</Text>
          <div>
            <Text>合同金额 (contractAmount): </Text>
            <Text code>{JSON.stringify(project.contractAmount)}</Text>
          </div>
          <div>
            <Text>contractAmount类型: </Text>
            <Text code>{typeof project.contractAmount}</Text>
          </div>
          <div>
            <Text>contractAmount真值判断: </Text>
            <Text code>{String(!!project.contractAmount)}</Text>
          </div>
          <div>
            <Text>contractAmount === null: </Text>
            <Text code>{String(project.contractAmount === null)}</Text>
          </div>
          <div>
            <Text>contractAmount === undefined: </Text>
            <Text code>{String(project.contractAmount === undefined)}</Text>
          </div>
          <div>
            <Text>格式化显示: </Text>
            <Text code>
              {project.contractAmount ? `¥${project.contractAmount.toLocaleString()}` : '-'}
            </Text>
          </div>
        </Space>
      </Card>
    );
  };

  return (
    <div style={{ padding: 24 }}>
      <Title level={2}>数据调试页面</Title>
      
      <Space style={{ marginBottom: 16 }}>
        <Button onClick={handleFetchFromStore} loading={loading}>
          重新从Store获取
        </Button>
        <Button onClick={handleFetchFromAPI} loading={loading}>
          重新从API获取
        </Button>
      </Space>

      {error && (
        <Card style={{ marginBottom: 16, borderColor: '#ff4d4f' }}>
          <Text type="danger">错误: {error}</Text>
        </Card>
      )}

      <Title level={3}>Zustand Store 数据 ({projects.length} 项)</Title>
      {projects.length === 0 ? (
        <Text>Store中无数据</Text>
      ) : (
        projects.map(project => renderProjectData(project, 'store'))
      )}

      <Divider />

      <Title level={3}>直接API调用数据 ({apiData.length} 项)</Title>
      {apiData.length === 0 ? (
        <Text>API数据为空</Text>
      ) : (
        apiData.map(project => renderProjectData(project, 'api'))
      )}
    </div>
  );
};

export default DebugData;