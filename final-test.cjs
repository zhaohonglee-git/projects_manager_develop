const axios = require('axios');

const baseURL = 'http://localhost:3001/api';

async function finalTest() {
  console.log('=== 最终测试：验证项目列表显示 ===\n');
  
  try {
    // 1. 使用管理员账户登录
    console.log('1. 管理员登录...');
    const loginResponse = await axios.post(`${baseURL}/auth/login`, {
      email: 'admin@example.com',
      password: 'admin123'
    });
    
    if (loginResponse.data.success) {
      console.log('✅ 管理员登录成功');
      console.log(`用户: ${loginResponse.data.data.user.email} (${loginResponse.data.data.user.role})`);
      
      const token = loginResponse.data.data.token;
      
      // 2. 获取项目列表
      console.log('\n2. 获取项目列表...');
      const projectsResponse = await axios.get(`${baseURL}/projects`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (projectsResponse.data.success) {
        console.log('✅ 获取项目列表成功');
        console.log(`项目数量: ${projectsResponse.data.data.length}`);
        
        if (projectsResponse.data.data.length > 0) {
          console.log('\n项目详情:');
          projectsResponse.data.data.forEach((project, index) => {
            console.log(`${index + 1}. ${project.name}`);
            console.log(`   - 状态: ${project.status || '未设置'}`);
            console.log(`   - 优先级: ${project.priority || '未设置'}`);
            console.log(`   - 进度: ${project.progress || 0}%`);
            console.log(`   - 创建时间: ${new Date(project.createdAt).toLocaleString()}`);
            console.log('');
          });
          
          console.log('🎉 测试成功！管理员可以看到所有项目数据。');
          console.log('\n📋 前端应该能够正确显示这些项目信息。');
          
        } else {
          console.log('⚠️  项目列表为空，请检查数据库中是否有项目数据。');
        }
        
        // 3. 测试分页信息
        if (projectsResponse.data.pagination) {
          console.log('\n分页信息:');
          console.log(`- 当前页: ${projectsResponse.data.pagination.page}`);
          console.log(`- 每页数量: ${projectsResponse.data.pagination.limit}`);
          console.log(`- 总数: ${projectsResponse.data.pagination.total}`);
          console.log(`- 总页数: ${projectsResponse.data.pagination.totalPages}`);
        }
        
      } else {
        console.log('❌ 获取项目列表失败:', projectsResponse.data.message);
      }
      
    } else {
      console.log('❌ 管理员登录失败:', loginResponse.data.message);
    }
    
  } catch (error) {
    console.log('❌ 测试失败:', error.response?.data?.error || error.message);
  }
}

finalTest();