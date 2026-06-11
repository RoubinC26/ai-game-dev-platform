/**
 * chat.js — AI对话模块逻辑
 * 负责消息发送、接收、渲染、多轮对话上下文管理
 * 所有函数挂载到全局命名空间 Chat
 */

const Chat = {
  /** 当前对话ID（多轮对话时使用，null=新建对话） */
  currentConversationId: null,

  /** 是否正在等待AI回复 */
  isLoading: false,

  /** DOM元素缓存 */
  elements: {},

  /**
   * 初始化对话模块
   * 绑定事件监听器
   */
  init() {
    this.elements = {
      messages: AppUtils.$('chatMessages'),
      input: AppUtils.$('chatInput'),
      btnSend: AppUtils.$('btnSend'),
      loading: AppUtils.$('chatLoading'),
      btnNewChat: AppUtils.$('btnNewChat'),
      btnScrollBottom: AppUtils.$('btnScrollBottom'),
      quickQuestions: AppUtils.qsa('.quick-q'),
    };

    // 发送按钮点击事件
    this.elements.btnSend.addEventListener('click', () => this.sendMessage());

    // 输入框键盘事件（Enter发送，Shift+Enter换行）
    this.elements.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // 输入框自动调整高度
    this.elements.input.addEventListener('input', () => this.autoResizeInput());

    // 新建对话按钮
    this.elements.btnNewChat.addEventListener('click', () => this.startNewChat());

    // 滚动到底部按钮
    this.elements.btnScrollBottom.addEventListener('click', () => this.scrollToBottom());

    // 监听消息列表滚动，显示/隐藏"回到底部"按钮
    this.elements.messages.addEventListener('scroll', () => this.toggleScrollButton());

    // 快捷问题点击事件（委托给消息区）
    this.elements.messages.addEventListener('click', (e) => {
      const quickQ = e.target.closest('.quick-q');
      if (quickQ) {
        const question = quickQ.dataset.question;
        if (question) {
          this.elements.input.value = question;
          this.sendMessage();
        }
      }
    });
  },

  /**
   * 自动调整输入框高度
   */
  autoResizeInput() {
    const input = this.elements.input;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  },

  /**
   * 发送用户消息
   */
  async sendMessage() {
    // 防止重复请求
    if (this.isLoading) return;

    const message = this.elements.input.value.trim();
    if (!message) return;

    // 清空输入框
    this.elements.input.value = '';
    this.autoResizeInput();

    // 隐藏空状态
    const emptyEl = this.elements.messages.querySelector('.chat-empty');
    if (emptyEl) emptyEl.remove();

    // 显示用户消息
    this.appendMessage('user', message);

    // 显示加载状态
    this.setLoading(true);

    try {
      // 请求后端AI接口
      const result = await API.sendMessage(message, this.currentConversationId);

      // 保存对话ID用于后续多轮对话
      this.currentConversationId = result.data.conversationId;

      // 显示AI回复
      this.appendMessage('assistant', result.data.reply);
    } catch (error) {
      // 显示错误提示
      this.appendMessage('assistant', `❌ 抱歉，请求出错了：${error.message}`);
      console.error('对话请求失败:', error);
    } finally {
      this.setLoading(false);
    }
  },

  /**
   * 向消息列表追加一条消息
   * @param {string} role - 'user' | 'assistant'
   * @param {string} content - 消息内容
   */
  appendMessage(role, content) {
    const messageEl = AppUtils.createEl('div', { className: `message ${role}` });
    const bubbleEl = AppUtils.createEl('div', { className: 'message-bubble' });

    // 对AI消息做简单的Markdown转换处理（代码块等）
    if (role === 'assistant') {
      bubbleEl.innerHTML = this.formatContent(content);
    } else {
      bubbleEl.textContent = content;
    }

    messageEl.appendChild(bubbleEl);
    this.elements.messages.appendChild(messageEl);

    // 滚动到底部
    this.scrollToBottom();
  },

  /**
   * 格式化消息内容（简单Markdown处理）
   * 处理代码块、行内代码等
   * @param {string} content - 原始内容
   * @returns {string} HTML内容
   */
  formatContent(content) {
    // 先转义HTML，防止XSS
    let html = AppUtils.escapeHtml(content);

    // ⚠️ 顺序很重要：先处理行内代码，再处理代码块
    // 因为行内代码 `` `...` `` 不会匹配到 ``` 三反引号，
    // 反之代码块替换后内部可能残留反引号被误匹配

    // 1. 处理行内代码（`code`）
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 2. 处理代码块（```language\ncode\n```）
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      return `<pre><code>${code.trim()}</code></pre>`;
    });

    // 3. 处理换行
    html = html.replace(/\n/g, '<br>');

    return html;
  },

  /**
   * 设置加载状态
   * @param {boolean} loading - 是否正在加载
   */
  setLoading(loading) {
    this.isLoading = loading;
    this.elements.btnSend.disabled = loading;
    AppUtils.toggle(this.elements.loading, loading);
    if (loading) {
      this.elements.input.disabled = true;
    } else {
      this.elements.input.disabled = false;
      this.elements.input.focus();
    }
  },

  /**
   * 开始新建对话
   */
  startNewChat() {
    if (this.isLoading) return;

    // 重置对话ID
    this.currentConversationId = null;

    // 清空消息区
    this.elements.messages.innerHTML = `
      <div class="chat-empty">
        <div class="empty-icon">🤖</div>
        <h3>欢迎使用AI游戏开发助手</h3>
        <p>你可以问我任何关于游戏开发的问题：</p>
        <div class="quick-questions">
          <button class="quick-q" data-question="Unity中如何实现角色移动？">Unity中如何实现角色移动？</button>
          <button class="quick-q" data-question="如何检测两个物体之间的碰撞？">如何检测两个物体之间的碰撞？</button>
          <button class="quick-q" data-question="Unity中如何实现场景切换？">Unity中如何实现场景切换？</button>
          <button class="quick-q" data-question="游戏中的状态机模式如何实现？">游戏中的状态机模式如何实现？</button>
        </div>
      </div>
    `;

    // 聚焦输入框
    this.elements.input.focus();
  },

  /**
   * 滚动消息列表到底部
   */
  scrollToBottom() {
    this.elements.messages.scrollTop = this.elements.messages.scrollHeight;
    AppUtils.hide(this.elements.btnScrollBottom);
  },

  /**
   * 根据滚动位置显示/隐藏"回到底部"按钮
   */
  toggleScrollButton() {
    const el = this.elements.messages;
    // 距离底部超过 200px 时显示按钮
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom > 200) {
      AppUtils.show(this.elements.btnScrollBottom);
    } else {
      AppUtils.hide(this.elements.btnScrollBottom);
    }
  },

  /**
   * 恢复历史对话（从历史记录模块调用）
   * @param {Object} conversation - 对话对象
   */
  restoreConversation(conversation) {
    // 切换到对话Tab
    Router.navigateTo('chat');

    // 设置当前对话ID
    this.currentConversationId = conversation.id;

    // 清空消息区
    this.elements.messages.innerHTML = '';

    // 渲染历史消息
    conversation.messages.forEach((msg) => {
      this.appendMessage(msg.role, msg.content);
    });

    this.scrollToBottom();
  },
};
