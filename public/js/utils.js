/**
 * utils.js — 通用工具函数模块
 * 提供DOM操作、文本处理、时间格式化等常用函数
 * 所有函数挂载到全局命名空间 AppUtils
 */

const AppUtils = {

  /**
   * 通过ID获取DOM元素（简写）
   * @param {string} id - 元素ID
   * @returns {HTMLElement}
   */
  $: (id) => document.getElementById(id),

  /**
   * 通过CSS选择器获取DOM元素
   * @param {string} selector - CSS选择器
   * @param {HTMLElement} parent - 父元素（默认document）
   * @returns {HTMLElement}
   */
  qs: (selector, parent = document) => parent.querySelector(selector),

  /**
   * 通过CSS选择器获取所有匹配的DOM元素
   * @param {string} selector - CSS选择器
   * @param {HTMLElement} parent - 父元素（默认document）
   * @returns {NodeList}
   */
  qsa: (selector, parent = document) => parent.querySelectorAll(selector),

  /**
   * 创建DOM元素
   * @param {string} tag - 标签名
   * @param {Object} attrs - 属性对象 { className, id, ... }
   * @param {...(string|HTMLElement)} children - 子节点
   * @returns {HTMLElement}
   */
  createEl: (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'className') {
        el.className = value;
      } else if (key === 'dataset') {
        Object.assign(el.dataset, value);
      } else if (key.startsWith('on')) {
        el.addEventListener(key.slice(2).toLowerCase(), value);
      } else {
        el.setAttribute(key, value);
      }
    }
    children.forEach((child) => {
      el.append(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return el;
  },

  /**
   * HTML特殊字符转义，防止XSS攻击
   * @param {string} str - 原始字符串
   * @returns {string} 转义后的字符串
   */
  escapeHtml: (str) => {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return String(str).replace(/[&<>"']/g, (c) => map[c]);
  },

  /**
   * 格式化ISO时间戳为可读日期
   * @param {string} isoString - ISO 8601时间字符串
   * @returns {string} 格式化后的日期时间
   */
  formatDate: (isoString) => {
    const date = new Date(isoString);
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  },

  /**
   * 显示元素
   * @param {HTMLElement} el
   */
  show: (el) => el.classList.remove('hidden'),

  /**
   * 隐藏元素
   * @param {HTMLElement} el
   */
  hide: (el) => el.classList.add('hidden'),

  /**
   * 切换元素可见性
   * @param {HTMLElement} el
   * @param {boolean} visible
   */
  toggle: (el, visible) => {
    if (visible) {
      AppUtils.show(el);
    } else {
      AppUtils.hide(el);
    }
  },

  /**
   * 防抖函数
   * @param {Function} fn - 要防抖的函数
   * @param {number} delay - 延迟时间（毫秒）
   * @returns {Function}
   */
  debounce: (fn, delay = 300) => {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  /**
   * 复制文本到剪贴板
   * @param {string} text - 要复制的文本
   * @returns {Promise<boolean>} 是否成功
   */
  copyToClipboard: async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 降级方案：使用textarea
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    }
  },
};
