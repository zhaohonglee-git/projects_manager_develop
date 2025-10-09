// 调试合同金额显示问题的脚本
const axios = require('axios');

async function debugContractAmount() {
  try {
    console.log('=== 开始调试合同金额问题 ===');
    
    // 1. 登录获取token
    console.log('\n1. 登录获取token...');
    const loginResponse = await axios.post('http://localhost:3001/api/auth/login', {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    const token = loginResponse.data.data.token;
    console.log('Token获取成功:', token.substring(0, 20) + '...');
    
    // 2. 获取项目列表
    console.log('\n2. 获取项目列表...');
    const projectsResponse = await axios.get('http://localhost:3001/api/projects', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    const projects = projectsResponse.data.data;
    console.log('项目数量:', projects.length);
    
    // 3. 检查每个项目的contractAmount
    console.log('\n3. 检查每个项目的contractAmount:');
    projects.forEach((project, index) => {
      console.log(`\n项目 ${index + 1}: ${project.name}`);
      console.log('  contractAmount值:', project.contractAmount);
      console.log('  contractAmount类型:', typeof project.contractAmount);
      console.log('  是否为null:', project.contractAmount === null);
      console.log('  是否为undefined:', project.contractAmount === undefined);
      console.log('  是否为0:', project.contractAmount === 0);
      console.log('  布尔值判断:', !!project.contractAmount);
      console.log('  格式化显示:', project.contractAmount ? `¥${project.contractAmount.toLocaleString()}` : '-');
    });
    
    // 4. 检查JSON序列化是否有问题
    console.log('\n4. 检查JSON序列化:');
    const jsonString = JSON.stringify(projects[0]);
    console.log('第一个项目JSON:', jsonString);
    const parsed = JSON.parse(jsonString);
    console.log('重新解析后的contractAmount:', parsed.contractAmount, typeof parsed.contractAmount);
    
  } catch (error) {
    console.error('调试过程中出错:', error.message);
    if (error.response) {
      console.error('响应状态:', error.response.status);
      console.error('响应数据:', error.response.data);
    }
  }
}

debugContractAmount();