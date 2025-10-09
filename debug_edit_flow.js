// 项目编辑数据流调试脚本
// 在浏览器控制台中运行此脚本来调试编辑项目后数据不更新的问题

console.log('🔍 开始调试项目编辑数据流...');

// 1. 监听所有网络请求
const originalFetch = window.fetch;
window.fetch = function(...args) {
  const [url, options] = args;
  
  if (url.includes('/api/projects/')) {
    console.log('📡 API请求:', {
      url,
      method: options?.method || 'GET',
      body: options?.body ? JSON.parse(options.body) : null,
      timestamp: new Date().toISOString()
    });
  }
  
  return originalFetch.apply(this, args).then(response => {
    if (url.includes('/api/projects/')) {
      response.clone().json().then(data => {
        console.log('📥 API响应:', {
          url,
          status: response.status,
          data,
          timestamp: new Date().toISOString()
        });
      }).catch(() => {
        console.log('📥 API响应 (非JSON):', {
          url,
          status: response.status,
          timestamp: new Date().toISOString()
        });
      });
    }
    return response;
  });
};

// 2. 监听store状态变化
function monitorStoreChanges() {
  // 获取当前store状态
  const getStoreState = () => {
    try {
      // 尝试从window获取store实例
      const store = window.__PROJECT_STORE__ || 
                   window.useProjectStore?.getState?.() ||
                   (window.React && window.React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED?.ReactCurrentOwner?.current?.memoizedState);
      
      return store;
    } catch (e) {
      console.warn('⚠️ 无法获取store状态:', e);
      return null;
    }
  };
  
  let previousState = getStoreState();
  
  setInterval(() => {
    const currentState = getStoreState();
    if (currentState && JSON.stringify(currentState) !== JSON.stringify(previousState)) {
      console.log('🔄 Store状态变化:', {
        previous: previousState,
        current: currentState,
        timestamp: new Date().toISOString()
      });
      previousState = currentState;
    }
  }, 500);
}

// 3. 监听DOM变化
function monitorTableChanges() {
  const tableContainer = document.querySelector('.ant-table-tbody');
  if (tableContainer) {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' || mutation.type === 'characterData') {
          console.log('🔄 表格DOM变化:', {
            type: mutation.type,
            target: mutation.target,
            addedNodes: mutation.addedNodes.length,
            removedNodes: mutation.removedNodes.length,
            timestamp: new Date().toISOString()
          });
        }
      });
    });
    
    observer.observe(tableContainer, {
      childList: true,
      subtree: true,
      characterData: true
    });
    
    console.log('👀 开始监听表格DOM变化');
  } else {
    console.warn('⚠️ 未找到表格容器');
  }
}

// 4. 检查当前表格数据
function checkCurrentTableData() {
  const tableRows = document.querySelectorAll('.ant-table-tbody tr');
  const tableData = Array.from(tableRows).map((row, index) => {
    const cells = row.querySelectorAll('td');
    return {
      rowIndex: index,
      cells: Array.from(cells).map(cell => cell.textContent?.trim()),
      timestamp: new Date().toISOString()
    };
  });
  
  console.log('📊 当前表格数据:', tableData);
  return tableData;
}

// 5. 模拟编辑操作并跟踪数据流
function simulateEditFlow() {
  console.log('🎭 模拟编辑流程...');
  
  // 记录编辑前的表格数据
  const beforeEdit = checkCurrentTableData();
  console.log('📋 编辑前表格数据:', beforeEdit);
  
  // 监听表单提交
  const forms = document.querySelectorAll('form');
  forms.forEach((form, index) => {
    form.addEventListener('submit', (e) => {
      console.log(`📝 表单${index}提交:`, {
        formData: new FormData(form),
        timestamp: new Date().toISOString()
      });
      
      // 延迟检查表格数据变化
      setTimeout(() => {
        const afterEdit = checkCurrentTableData();
        console.log('📋 编辑后表格数据:', afterEdit);
        
        // 比较前后数据
        const hasChanged = JSON.stringify(beforeEdit) !== JSON.stringify(afterEdit);
        console.log('🔍 数据是否变化:', hasChanged);
        
        if (!hasChanged) {
          console.error('❌ 表格数据未更新！');
        } else {
          console.log('✅ 表格数据已更新');
        }
      }, 1000);
    });
  });
}

// 6. 检查React组件重新渲染
function monitorReactRenders() {
  // 尝试hook React的渲染过程
  if (window.React && window.React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED) {
    const ReactInternals = window.React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
    
    // 监听组件更新
    const originalScheduleUpdateOnFiber = ReactInternals.ReactFiberWorkLoop?.scheduleUpdateOnFiber;
    if (originalScheduleUpdateOnFiber) {
      ReactInternals.ReactFiberWorkLoop.scheduleUpdateOnFiber = function(...args) {
        console.log('⚛️ React组件更新:', {
          fiber: args[0],
          timestamp: new Date().toISOString()
        });
        return originalScheduleUpdateOnFiber.apply(this, args);
      };
    }
  }
}

// 7. 主函数
function startDebugging() {
  console.log('🚀 启动调试监听器...');
  
  monitorStoreChanges();
  monitorTableChanges();
  simulateEditFlow();
  monitorReactRenders();
  
  // 定期检查表格数据
  setInterval(() => {
    checkCurrentTableData();
  }, 5000);
  
  console.log('✅ 调试监听器已启动');
  console.log('💡 提示: 现在可以进行编辑操作，所有数据流将被记录');
}

// 8. 清理函数
function stopDebugging() {
  window.fetch = originalFetch;
  console.log('🛑 调试已停止');
}

// 导出调试函数到全局
window.debugEditFlow = {
  start: startDebugging,
  stop: stopDebugging,
  checkTable: checkCurrentTableData,
  checkStore: () => {
    try {
      return window.useProjectStore?.getState?.() || null;
    } catch (e) {
      return null;
    }
  }
};

// 自动启动
startDebugging();

console.log('📖 使用说明:');
console.log('- window.debugEditFlow.start() - 开始调试');
console.log('- window.debugEditFlow.stop() - 停止调试');
console.log('- window.debugEditFlow.checkTable() - 检查当前表格数据');
console.log('- window.debugEditFlow.checkStore() - 检查store状态');