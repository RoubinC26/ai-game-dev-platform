/**
 * history.js — 历史记录模块逻辑
 * 负责对话历史列表加载、详情查看、删除操作
 * 所有函数挂载到全局命名空间 History
 */

const History = {
  /** DOM元素缓存 */
  elements: {},

  /** 当前查看详情的对话ID */
  currentDetailId: null,

  /**
   * 初始化历史记录模块
   */
  init() {
    this.elements = {
      list: AppUtils.$('historyList'),
      listContainer: AppUtils.$('historyListContainer'),
      detail: AppUtils.$('historyDetail'),
      detailContent: AppUtils.$('historyDetailContent'),
      btnBack: AppUtils.$('btnBackToList'),
      btnRefresh: AppUtils.$('btnRefreshHistory'),
      linkToChat: AppUtils.$('linkToChat'),
    };

    // 返回列表按钮
    this.elements.btnBack.addEventListener('click', () => this.showList());

    // 刷新按钮
    this.elements.btnRefresh.addEventListener('click', () => this.loadList());

    // "开始对话"链接 -> 切换到对话Tab
    if (this.elements.linkToChat) {
      this.elements.linkToChat.addEventListener('click', (e) => {
        e.preventDefault();
        Router.navigateTo('chat');
      });
    }
  },

  /**
   * 加载历史对话列表
   */
  async loadList() {
    try {
      const result = await API.getHistory();
      this.renderList(result.data);
    } catch (error) {
      console.error('加载历史记录失败:', error);
      this.elements.list.innerHTML = `<div class="history-empty"><p>加载失败：${error.message}</p></div>`;
    }
  },

  /**
   * 渲染对话列表
   * @param {Array} conversations - 对话摘要数组
   */
  renderList(conversations) {
    if (!conversations || conversations.length === 0) {
      this.elements.list.innerHTML = `
        <div class="history-empty">
          <p>暂无对话记录，去 <a class="link" id="linkToChat">开始一段对话</a> 吧</p>
        </div>
      `;
      // 重新绑定链接事件
      const link = AppUtils.qs('#linkToChat');
      if (link) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          Router.navigateTo('chat');
        });
      }
      return;
    }

    // 根据日期分组
    this.elements.list.innerHTML = conversations
      .map(
        (conv) => `
        <div class="history-item" data-id="${conv.id}">
          <div class="history-item-info" data-action="view" data-id="${conv.id}">
            <div class="history-item-title">${AppUtils.escapeHtml(conv.title)}</div>
            <div class="history-item-meta">
              <span>💬 ${conv.messageCount} 条消息</span>
              <span>🕐 ${AppUtils.formatDate(conv.updatedAt)}</span>
            </div>
          </div>
          <div class="history-item-actions">
            <button class="btn-delete" data-action="delete" data-id="${conv.id}">删除</button>
          </div>
        </div>
      `
      )
      .join('');

    // 委托事件：查看详情 / 删除
    this.elements.list.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const id = target.dataset.id;

      if (action === 'view') {
        this.showDetail(id);
      } else if (action === 'delete') {
        this.deleteConversation(id);
      }
    });
  },

  /**
   * 显示对话详情
   * @param {string} id - 对话ID
   */
  async showDetail(id) {
    try {
      const result = await API.getConversation(id);
      const conversation = result.data;
      this.currentDetailId = id;

      // 渲染详情内容
      this.elements.detailContent.innerHTML = `
        <div class="detail-title">${AppUtils.escapeHtml(conversation.title)}</div>
        <div class="detail-meta">
          创建时间: ${AppUtils.formatDate(conversation.createdAt)} |
          共 ${conversation.messages.length} 条消息
        </div>
        <div class="detail-messages">
          ${conversation.messages
            .map(
              (msg) => {
                // AI消息使用 formatContent 处理代码块等格式，用户消息纯文本转义
                const bodyContent = msg.role === 'assistant'
                  ? Chat.formatContent(msg.content)
                  : AppUtils.escapeHtml(msg.content).replace(/\n/g, '<br>');
                return `
            <div class="message ${msg.role}">
              <div class="message-bubble">${bodyContent}</div>
            </div>
          `;
              }
            )
            .join('')}
        </div>
        <div style="margin-top: 20px; display: flex; gap: 10px;">
          <button class="btn btn-outline btn-sm" id="btnContinueChat">💬 继续此对话</button>
        </div>
      `;

      // 切换到详情视图
      AppUtils.hide(this.elements.listContainer);
      AppUtils.show(this.elements.detail);

      // 绑定"继续对话"按钮
      const btnContinue = AppUtils.$('btnContinueChat');
      if (btnContinue) {
        btnContinue.addEventListener('click', () => {
          if (typeof Chat !== 'undefined' && Chat.restoreConversation) {
            Chat.restoreConversation(conversation);
          }
        });
      }
    } catch (error) {
      alert(`加载对话详情失败：${error.message}`);
    }
  },

  /**
   * 返回列表视图
   */
  showList() {
    AppUtils.show(this.elements.listContainer);
    AppUtils.hide(this.elements.detail);
    this.currentDetailId = null;
    this.loadList();
  },

  /**
   * 删除对话记录
   * @param {string} id - 对话ID
   */
  async deleteConversation(id) {
    if (!confirm('确定要删除这条对话记录吗？此操作不可撤销。')) return;

    try {
      await API.deleteConversation(id);
      // 如果当前正在看这个对话的详情，返回列表
      if (this.currentDetailId === id) {
        this.showList();
      } else {
        this.loadList();
      }
    } catch (error) {
      alert(`删除失败：${error.message}`);
    }
  },
};
