/**
 * router.js — 前端路由 / Tab切换管理模块
 * 负责页面模块无刷新切换、导航高亮状态管理
 * 所有函数挂载到全局命名空间 Router
 */

const Router = {
  /** 当前激活的Tab名称 */
  currentTab: 'chat',

  /** Tab配置映射 */
  tabMap: {
    chat: { panel: 'panel-chat', nav: null },
    codeGen: { panel: 'panel-codeGen', nav: null },
    history: { panel: 'panel-history', nav: null },
    project: { panel: 'panel-project', nav: null },
    analysis: { panel: 'panel-analysis', nav: null },
    auth: { panel: 'panel-auth', nav: null },
  },

  /**
   * 初始化路由
   * 绑定导航Tab点击事件，缓存DOM引用
   */
  init() {
    // 缓存所有Tab按钮和面板的DOM引用
    const navTabs = AppUtils.qsa('.nav-tab');

    navTabs.forEach((tab) => {
      const tabName = tab.dataset.tab;
      if (this.tabMap[tabName]) {
        this.tabMap[tabName].nav = tab;
      }
      // 绑定点击事件
      tab.addEventListener('click', () => this.navigateTo(tabName));
    });

    // 默认激活chat Tab
    this.navigateTo('chat');
  },

  /**
   * 导航到指定Tab
   * @param {string} tabName - Tab名称: 'chat' | 'codeGen' | 'history' | 'project'
   */
  navigateTo(tabName) {
    if (!this.tabMap[tabName]) return;
    if (this.currentTab === tabName) return;

    // 切换导航高亮
    Object.values(this.tabMap).forEach(({ nav }) => {
      if (nav) nav.classList.remove('active');
    });
    if (this.tabMap[tabName].nav) {
      this.tabMap[tabName].nav.classList.add('active');
    }

    // 切换面板显示
    Object.values(this.tabMap).forEach(({ panel }) => {
      const el = AppUtils.$(panel);
      if (el) el.classList.remove('active');
    });
    const targetPanel = AppUtils.$(this.tabMap[tabName].panel);
    if (targetPanel) targetPanel.classList.add('active');

    this.currentTab = tabName;

    // Tab切换后的回调
    this.onTabChanged(tabName);
  },

  /**
   * Tab切换后的钩子函数
   * 各模块可在此触发数据刷新等操作
   * @param {string} tabName - 切换到的Tab名称
   */
  onTabChanged(tabName) {
    switch (tabName) {
      case 'history':
        // 切换到历史记录时自动刷新列表
        if (typeof History !== 'undefined' && History.loadList) {
          History.loadList();
        }
        break;
      case 'project':
        // 切换到项目管理时自动刷新列表
        if (typeof Project !== 'undefined' && Project.loadProjects) {
          Project.loadProjects();
        }
        break;
    }
  },
};
