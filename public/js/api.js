/**
 * api.js — API请求封装模块
 * 提供与后端接口通信的统一方法
 * 所有函数挂载到全局命名空间 API
 */

const API = {
  /** 后端基础URL */
  BASE_URL: '',

  /**
   * 通用Fetch请求封装（支持超时 + 自动重试）
   * @param {string} url - 请求路径
   * @param {Object} options - Fetch选项
   * @param {number} [options.retries] - 重试次数（默认0，不重试）
   * @param {number} [options.retryDelay] - 基础重试延迟ms（默认1000）
   * @returns {Promise<Object>} 解析后的响应数据
   */
  async request(url, options = {}) {
    const { retries = 0, retryDelay = 1000, timeout = 30000, ...fetchOptions } = options;
    const defaultHeaders = { 'Content-Type': 'application/json' };

    // 如果用户已登录，自动附加 Authorization header
    if (typeof Auth !== 'undefined' && Auth.isLoggedIn()) {
      defaultHeaders['Authorization'] = `Bearer ${Auth.getToken()}`;
    }

    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      // 创建 AbortController 用于超时控制（默认30秒，可通过 options.timeout 自定义）
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const config = {
        headers: { ...defaultHeaders, ...fetchOptions.headers },
        signal: controller.signal,
        ...fetchOptions,
      };

      try {
        const response = await fetch(`${API.BASE_URL}${url}`, config);
        clearTimeout(timeoutId);

        const data = await response.json();

        // 业务错误：4xx 不重试，直接抛出
        if (!response.ok || !data.success) {
          const errorMsg = data.error?.message || `请求失败 (${response.status})`;
          const err = new Error(errorMsg);
          err.statusCode = response.status;
          // 5xx 服务端错误可重试，4xx 客户端错误不重试
          if (response.status >= 500 && attempt < retries) {
            lastError = err;
            await this._sleep(retryDelay * Math.pow(2, attempt));
            continue;
          }
          throw err;
        }

        return data;
      } catch (error) {
        clearTimeout(timeoutId);

        // 超时错误 → 可重试
        if (error.name === 'AbortError') {
          const timeoutSec = Math.round(timeout / 1000);
          lastError = new Error(`请求超时（${timeoutSec}秒），AI服务响应时间过长，请稍后重试`);
          lastError.statusCode = 408;
          if (attempt < retries) {
            await this._sleep(retryDelay * Math.pow(2, attempt));
            continue;
          }
          throw lastError;
        }

        // 网络错误（fetch失败）→ 可重试
        if (error.name === 'TypeError' && attempt < retries) {
          lastError = error;
          await this._sleep(retryDelay * Math.pow(2, attempt));
          continue;
        }

        throw error;
      }
    }

    // 所有重试已用尽
    throw lastError;
  },

  /**
   * 延迟工具函数（仅内部使用）
   * @param {number} ms - 延迟毫秒数
   * @returns {Promise<void>}
   */
  _sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  /**
   * GET请求
   * @param {string} url
   * @returns {Promise<Object>}
   */
  get(url) {
    return API.request(url, { method: 'GET' });
  },

  /**
   * POST请求
   * @param {string} url
   * @param {Object} body - 请求体
   * @returns {Promise<Object>}
   */
  post(url, body, extraOptions = {}) {
    return API.request(url, {
      method: 'POST',
      body: JSON.stringify(body),
      ...extraOptions,
    });
  },

  /**
   * PUT请求
   * @param {string} url
   * @param {Object} body - 请求体
   * @returns {Promise<Object>}
   */
  put(url, body) {
    return API.request(url, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  /**
   * DELETE请求
   * @param {string} url
   * @returns {Promise<Object>}
   */
  delete(url) {
    return API.request(url, { method: 'DELETE' });
  },

  // ═══════ 对话相关API ═══════

  /**
   * 发送对话消息
   * @param {string} message - 用户消息
   * @param {string|null} conversationId - 对话ID（可选）
   * @returns {Promise<Object>}
   */
  sendMessage(message, conversationId = null) {
    return API.post('/api/chat/send', { message, conversationId }, { retries: 2 });
  },

  // ═══════ 代码生成相关API ═══════

  /**
   * 生成游戏代码
   * @param {string} requirement - 功能需求描述
   * @returns {Promise<Object>}
   */
  generateCode(requirement) {
    return API.post('/api/code/generate', { requirement }, { retries: 2 });
  },

  // ═══════ 历史记录相关API ═══════

  /**
   * 获取对话历史列表
   * @returns {Promise<Object>}
   */
  getHistory() {
    return API.get('/api/history');
  },

  /**
   * 获取单条对话详情
   * @param {string} id - 对话ID
   * @returns {Promise<Object>}
   */
  getConversation(id) {
    return API.get(`/api/history/${id}`);
  },

  /**
   * 删除对话记录
   * @param {string} id - 对话ID
   * @returns {Promise<Object>}
   */
  deleteConversation(id) {
    return API.delete(`/api/history/${id}`);
  },

  // ═══════ 项目管理相关API ═══════

  /**
   * 获取项目列表
   * @returns {Promise<Object>}
   */
  getProjects() {
    return API.get('/api/projects');
  },

  /**
   * 创建新项目
   * @param {Object} data - 项目数据
   * @returns {Promise<Object>}
   */
  createProject(data) {
    return API.post('/api/projects', data);
  },

  /**
   * 更新项目
   * @param {string} id - 项目ID
   * @param {Object} data - 更新数据
   * @returns {Promise<Object>}
   */
  updateProject(id, data) {
    return API.put(`/api/projects/${id}`, data);
  },

  /**
   * 删除项目
   * @param {string} id - 项目ID
   * @returns {Promise<Object>}
   */
  deleteProject(id) {
    return API.delete(`/api/projects/${id}`);
  },

  // ═══════ 认证相关API ═══════

  /**
   * 用户注册
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object>}
   */
  register(username, password) {
    return API.post('/api/auth/register', { username, password });
  },

  /**
   * 用户登录
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object>}
   */
  login(username, password) {
    return API.post('/api/auth/login', { username, password });
  },

  /**
   * 退出登录
   * @returns {Promise<Object>}
   */
  logout() {
    return API.post('/api/auth/logout', {});
  },

  /**
   * 获取当前用户信息
   * @returns {Promise<Object>}
   */
  getMe() {
    return API.get('/api/auth/me');
  },

  // ═══════ 项目分析相关API ═══════

  /**
   * 分析Unity项目
   * @param {string} projectPath - 项目文件夹路径
   * @param {string} mode - 分析模式: 'test' | 'optimize' | 'full'
   * @returns {Promise<Object>}
   */
  analyzeProject(projectPath, mode = 'full') {
    const endpoint = mode === 'test' ? '/test-report'
      : mode === 'optimize' ? '/optimization'
      : '/full';
    return API.post(`/api/analysis${endpoint}`, { projectPath }, { retries: 1, timeout: 120000 });
  },
};
