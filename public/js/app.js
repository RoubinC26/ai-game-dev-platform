/**
 * app.js — 应用入口文件
 * 初始化所有功能模块，注册全局事件
 * 此文件必须最后加载（依赖其他所有模块）
 */

(function () {
  'use strict';

  /**
   * 应用初始化
   * 在DOM加载完成后执行，按顺序初始化各模块
   */
  function initApp() {
    console.log('🎮 AI游戏开发辅助平台 前端初始化...');

    try {
      // 1. 初始化路由（Tab切换，需最先执行）
      Router.init();
      console.log('  ✅ 路由模块初始化完成');

      // 2. 初始化认证模块（在其他模块之前，以便它们能使用token）
      Auth.init();
      console.log('  ✅ 认证模块初始化完成');

      // 3. 初始化对话模块
      Chat.init();
      console.log('  ✅ 对话模块初始化完成');

      // 4. 初始化代码生成模块
      CodeGen.init();
      console.log('  ✅ 代码生成模块初始化完成');

      // 5. 初始化历史记录模块
      History.init();
      console.log('  ✅ 历史记录模块初始化完成');

      // 6. 初始化项目管理模块
      Project.init();
      console.log('  ✅ 项目管理模块初始化完成');

      // 7. 初始化项目分析模块
      Analysis.init();
      console.log('  ✅ 项目分析模块初始化完成');

      console.log('🎉 所有模块初始化完成，平台就绪');
    } catch (error) {
      console.error('❌ 初始化失败:', error);
    }
  }

  // DOM加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    // DOM已经加载完成，直接初始化
    initApp();
  }
})();
