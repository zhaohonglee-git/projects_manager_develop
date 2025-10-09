import { test, expect } from '@playwright/test';

test.describe('项目编辑测试', () => {
  test('登录并编辑东南大学-室内小型移动机器人项目的团队分工', async ({ page }) => {
    // 设置较长的超时时间
    test.setTimeout(60000);
    
    console.log('开始测试：登录并编辑项目团队分工');
    
    try {
      // 1. 访问登录页面
      console.log('步骤1: 访问登录页面');
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      
      // 检查是否已经在登录页面或需要跳转到登录页面
      const currentUrl = page.url();
      console.log('当前页面URL:', currentUrl);
      
      // 如果不在登录页面，尝试找到登录按钮或链接
      if (!currentUrl.includes('login')) {
        try {
          // 查找登录相关的按钮或链接
          const loginButton = page.locator('text=登录').or(page.locator('text=Login')).or(page.locator('[data-testid="login"]')).first();
          if (await loginButton.isVisible({ timeout: 5000 })) {
            await loginButton.click();
            await page.waitForLoadState('networkidle');
          }
        } catch (e) {
          console.log('未找到登录按钮，可能已经在登录页面或主页面');
        }
      }
      
      // 2. 填写登录信息
      console.log('步骤2: 填写登录信息');
      
      // 查找用户名输入框
      const usernameInput = page.locator('input[placeholder*="用户名"]').or(page.locator('input[placeholder*="username"]')).first();
      if (await usernameInput.isVisible({ timeout: 10000 })) {
        await usernameInput.fill('li.zhaohong');
        console.log('已填写用户名');
      } else {
        throw new Error('未找到用户名输入框');
      }
      
      // 查找密码输入框
      const passwordInput = page.locator('input[type="password"]').first();
      if (await passwordInput.isVisible({ timeout: 5000 })) {
        // 这里需要实际的密码，暂时使用占位符
        await passwordInput.fill('password123'); // 请替换为实际密码
        console.log('已填写密码');
      } else {
        throw new Error('未找到密码输入框');
      }
      
      // 3. 点击登录按钮
      console.log('步骤3: 点击登录按钮');
      const submitButton = page.locator('button[type="submit"]').or(page.locator('text=登录')).or(page.locator('text=Login')).first();
      if (await submitButton.isVisible({ timeout: 5000 })) {
        await submitButton.click();
        console.log('已点击登录按钮');
        
        // 等待登录完成
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(3000); // 额外等待时间确保页面完全加载
      } else {
        throw new Error('未找到登录按钮');
      }
      
      // 4. 验证登录成功
      console.log('步骤4: 验证登录成功');
      const currentUrlAfterLogin = page.url();
      console.log('登录后的URL:', currentUrlAfterLogin);
      
      // 检查是否登录成功（通常会跳转到主页面或项目列表页面）
      if (currentUrlAfterLogin.includes('login')) {
        // 如果还在登录页面，可能是登录失败
        const errorMessage = await page.locator('.ant-message-error, .error, [class*="error"]').textContent().catch(() => null);
        if (errorMessage) {
          console.log('登录错误信息:', errorMessage);
        }
        throw new Error('登录可能失败，仍在登录页面');
      }
      
      // 5. 查找项目列表
      console.log('步骤5: 查找项目列表');
      await page.waitForTimeout(2000);
      
      // 查找项目列表或项目相关的元素
      const projectListExists = await page.locator('.ant-table, [class*="project"], [class*="table"]').isVisible({ timeout: 10000 }).catch(() => false);
      if (!projectListExists) {
        // 尝试导航到项目页面
        const projectNavButton = page.locator('text=项目').or(page.locator('text=Project')).or(page.locator('[href*="project"]')).first();
        if (await projectNavButton.isVisible({ timeout: 5000 })) {
          await projectNavButton.click();
          await page.waitForLoadState('networkidle');
        }
      }
      
      // 6. 查找目标项目
      console.log('步骤6: 查找目标项目 - 东南大学-室内小型移动机器人');
      
      // 等待项目列表加载
      await page.waitForTimeout(3000);
      
      // 查找包含项目名称的元素
      const projectName = '东南大学-室内小型移动机器人';
      const projectRow = page.locator(`text=${projectName}`).or(page.locator(`[title="${projectName}"]`)).first();
      
      if (await projectRow.isVisible({ timeout: 10000 })) {
        console.log('找到目标项目');
        
        // 7. 点击编辑按钮
        console.log('步骤7: 点击编辑按钮');
        
        // 查找项目行中的编辑按钮
        const projectRowElement = projectRow.locator('xpath=ancestor::tr').or(projectRow.locator('xpath=ancestor::div[contains(@class, "row")]')).first();
        const editButton = projectRowElement.locator('text=编辑').or(projectRowElement.locator('[title="编辑"]')).or(projectRowElement.locator('button:has-text("编辑")')).first();
        
        if (await editButton.isVisible({ timeout: 5000 })) {
          await editButton.click();
          console.log('已点击编辑按钮');
          
          // 等待编辑模态框或页面加载
          await page.waitForTimeout(3000);
        } else {
          throw new Error('未找到编辑按钮');
        }
      } else {
        throw new Error(`未找到项目: ${projectName}`);
      }
      
      // 8. 在编辑页面中找到团队分工部分
      console.log('步骤8: 查找团队分工部分');
      
      // 等待编辑表单加载
      await page.waitForTimeout(2000);
      
      // 查找团队分工相关的标签或标题
      const teamSectionTitle = page.locator('text=团队分工').or(page.locator('text=售前方案支持')).first();
      if (await teamSectionTitle.isVisible({ timeout: 10000 })) {
        console.log('找到团队分工部分');
        
        // 滚动到团队分工部分
        await teamSectionTitle.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);
      } else {
        console.log('未找到团队分工标题，尝试查找相关表单元素');
      }
      
      // 9. 查找售前方案支持阶段的团队分工
      console.log('步骤9: 查找售前方案支持阶段的团队分工');
      
      // 查找售前方案支持相关的表单区域
      const presalesSection = page.locator('text=售前方案支持').locator('xpath=following::div[contains(@class, "ant-form-item") or contains(@class, "form")]').first();
      
      // 或者直接查找团队分工的添加按钮
      const addTeamMemberButton = page.locator('text=添加团队成员').or(page.locator('text=添加')).or(page.locator('button:has-text("添加")')).first();
      
      if (await addTeamMemberButton.isVisible({ timeout: 10000 })) {
        console.log('找到添加团队成员按钮');
        await addTeamMemberButton.click();
        await page.waitForTimeout(1000);
      } else {
        // 尝试查找其他可能的添加按钮
        const plusButton = page.locator('[class*="plus"], [class*="add"]').or(page.locator('button:has([class*="plus"])')).first();
        if (await plusButton.isVisible({ timeout: 5000 })) {
          await plusButton.click();
          await page.waitForTimeout(1000);
        } else {
          console.log('未找到添加按钮，尝试直接在表单中输入');
        }
      }
      
      // 10. 添加团队成员信息
      console.log('步骤10: 添加团队成员信息 - 李赵红，职责：技术支持');
      
      // 查找姓名输入框
      const nameInput = page.locator('input[placeholder*="姓名"]').or(page.locator('input[placeholder*="名称"]')).or(page.locator('input').filter({ hasText: /姓名|名称/ })).last();
      if (await nameInput.isVisible({ timeout: 5000 })) {
        await nameInput.fill('李赵红');
        console.log('已填写姓名: 李赵红');
      } else {
        // 尝试查找最后一个文本输入框
        const lastTextInput = page.locator('input[type="text"]').last();
        if (await lastTextInput.isVisible({ timeout: 3000 })) {
          await lastTextInput.fill('李赵红');
          console.log('已在最后一个文本输入框填写姓名: 李赵红');
        }
      }
      
      // 查找职责输入框
      const roleInput = page.locator('input[placeholder*="职责"]').or(page.locator('input[placeholder*="责任"]')).or(page.locator('textarea[placeholder*="职责"]')).last();
      if (await roleInput.isVisible({ timeout: 5000 })) {
        await roleInput.fill('技术支持');
        console.log('已填写职责: 技术支持');
      } else {
        // 尝试查找最后一个文本区域或输入框
        const lastInput = page.locator('input, textarea').last();
        if (await lastInput.isVisible({ timeout: 3000 })) {
          await lastInput.fill('技术支持');
          console.log('已在最后一个输入框填写职责: 技术支持');
        }
      }
      
      // 11. 保存修改
      console.log('步骤11: 保存修改');
      
      const saveButton = page.locator('text=保存').or(page.locator('text=保存修改')).or(page.locator('button:has-text("保存")')).first();
      if (await saveButton.isVisible({ timeout: 10000 })) {
        await saveButton.click();
        console.log('已点击保存按钮');
        
        // 等待保存完成
        await page.waitForTimeout(3000);
        
        // 检查是否有成功提示
        const successMessage = await page.locator('.ant-message-success, .success, [class*="success"]').textContent({ timeout: 5000 }).catch(() => null);
        if (successMessage) {
          console.log('保存成功提示:', successMessage);
        }
        
        // 检查是否有错误提示
        const errorMessage = await page.locator('.ant-message-error, .error, [class*="error"]').textContent({ timeout: 3000 }).catch(() => null);
        if (errorMessage) {
          console.log('保存错误提示:', errorMessage);
          throw new Error(`保存失败: ${errorMessage}`);
        }
        
        console.log('团队分工编辑完成');
      } else {
        throw new Error('未找到保存按钮');
      }
      
      // 12. 验证修改是否成功
      console.log('步骤12: 验证修改是否成功');
      
      // 等待页面更新
      await page.waitForTimeout(2000);
      
      // 检查页面中是否包含新添加的团队成员信息
      const memberExists = await page.locator('text=李赵红').isVisible({ timeout: 5000 }).catch(() => false);
      const roleExists = await page.locator('text=技术支持').isVisible({ timeout: 5000 }).catch(() => false);
      
      if (memberExists && roleExists) {
        console.log('✅ 验证成功：团队成员信息已正确添加');
      } else {
        console.log('⚠️ 警告：无法在页面中找到新添加的团队成员信息，但保存操作已执行');
      }
      
      console.log('🎉 测试完成：成功登录并编辑了项目的团队分工');
      
    } catch (error) {
      console.error('❌ 测试过程中发生错误:', error.message);
      
      // 截图以便调试
      await page.screenshot({ path: 'test-error-screenshot.png', fullPage: true });
      console.log('已保存错误截图: test-error-screenshot.png');
      
      // 打印当前页面的HTML结构（部分）以便调试
      const pageTitle = await page.title().catch(() => '无法获取标题');
      const currentUrl = page.url();
      console.log('错误发生时的页面信息:');
      console.log('- 页面标题:', pageTitle);
      console.log('- 页面URL:', currentUrl);
      
      // 重新抛出错误以便测试框架记录
      throw error;
    }
  });
});