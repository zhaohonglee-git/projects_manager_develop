// 调试前端项目数据的脚本
// 在浏览器控制台中运行此脚本来检查项目数据

console.log('=== 调试项目数据 ===');

// 检查项目store中的数据
if (window.useProjectStore) {
  const store = window.useProjectStore.getState();
  console.log('项目store状态:', store);
  console.log('项目列表:', store.projects);
  
  if (store.projects && store.projects.length > 0) {
    store.projects.forEach((project, index) => {
      console.log(`项目 ${index + 1}:`, {
        id: project.id,
        name: project.name,
        contractAmount: project.contractAmount,
        contractAmountType: typeof project.contractAmount,
        contractAmountValue: project.contractAmount
      });
    });
  } else {
    console.log('没有找到项目数据');
  }
} else {
  console.log('未找到项目store');
}

// 检查localStorage中的数据
console.log('localStorage数据:', localStorage);

// 检查网络请求
console.log('请在Network标签页中检查/projects API的响应数据');