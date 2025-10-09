// 在浏览器控制台中运行此脚本来调试前端数据

// 1. 检查localStorage中的token
console.log('=== 检查认证状态 ===');
const token = localStorage.getItem('token');
console.log('Token存在:', !!token);
if (token) {
  console.log('Token长度:', token.length);
}

// 2. 直接调用API检查数据
const checkApiData = async () => {
  try {
    console.log('=== 直接调用API ===');
    const response = await fetch('/api/projects', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const data = await response.json();
    console.log('API响应状态:', response.status);
    console.log('API响应数据:', data);
    
    if (data.success && data.data) {
      console.log('项目数量:', data.data.length);
      if (data.data.length > 0) {
        const firstProject = data.data[0];
        console.log('第一个项目:', firstProject);
        console.log('第一个项目的contractAmount:', firstProject.contractAmount);
        console.log('contractAmount类型:', typeof firstProject.contractAmount);
      }
    }
  } catch (error) {
    console.error('API调用错误:', error);
  }
};

// 3. 检查Zustand store状态
const checkStoreState = () => {
  console.log('=== 检查Store状态 ===');
  // 尝试访问store（需要根据实际的store导出方式调整）
  if (window.__ZUSTAND_STORE__) {
    console.log('Store状态:', window.__ZUSTAND_STORE__.getState());
  } else {
    console.log('无法直接访问store状态');
  }
};

// 执行检查
checkApiData();
checkStoreState();

console.log('=== 调试脚本执行完成 ===');
console.log('请检查上面的输出，特别关注contractAmount字段的值和类型');