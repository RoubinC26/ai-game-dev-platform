/**
 * code-gen.js — AI代码生成模块逻辑
 * 负责代码生成请求、代码展示、复制功能
 * 所有函数挂载到全局命名空间 CodeGen
 */

const CodeGen = {
  /** 是否正在生成代码 */
  isLoading: false,

  /** DOM元素缓存 */
  elements: {},

  /**
   * 初始化代码生成模块
   */
  init() {
    this.elements = {
      requirement: AppUtils.$('codeRequirement'),
      btnGenerate: AppUtils.$('btnGenerate'),
      output: AppUtils.$('codeOutput'),
      content: AppUtils.$('codeContent'),
      loading: AppUtils.$('codeGenLoading'),
      btnCopy: AppUtils.$('btnCopyCode'),
      charCount: AppUtils.$('codeCharCount'),
    };

    // 生成按钮
    this.elements.btnGenerate.addEventListener('click', () => this.generate());

    // 复制按钮
    this.elements.btnCopy.addEventListener('click', () => this.copyCode());

    // 字数统计
    this.elements.requirement.addEventListener('input', () => this.updateCharCount());

    // 初始化字数统计
    this.updateCharCount();
  },

  /**
   * 更新需求输入的字数统计
   */
  updateCharCount() {
    const count = this.elements.requirement.value.length;
    const max = 1500;
    this.elements.charCount.textContent = `${count} / ${max}`;
    if (count > max * 0.9) {
      this.elements.charCount.style.color = '#ef4444';
    } else {
      this.elements.charCount.style.color = '';
    }
  },

  /**
   * 生成代码
   */
  async generate() {
    if (this.isLoading) return;

    const requirement = this.elements.requirement.value.trim();
    if (!requirement) {
      alert('请输入游戏功能需求描述');
      this.elements.requirement.focus();
      return;
    }

    // 显示加载状态
    this.setLoading(true);

    try {
      const result = await API.generateCode(requirement);

      // 显示生成的代码
      this.elements.content.textContent = result.data.code;
      AppUtils.show(this.elements.output);

      // 滚动到代码展示区
      this.elements.output.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      alert(`代码生成失败：${error.message}`);
      console.error('代码生成失败:', error);
    } finally {
      this.setLoading(false);
    }
  },

  /**
   * 复制生成的代码到剪贴板
   */
  async copyCode() {
    const code = this.elements.content.textContent;
    if (!code) return;

    const success = await AppUtils.copyToClipboard(code);
    if (success) {
      const btn = this.elements.btnCopy;
      const originalText = btn.textContent;
      btn.textContent = '✅ 已复制';
      setTimeout(() => {
        btn.textContent = originalText;
      }, 2000);
    } else {
      alert('复制失败，请手动复制');
    }
  },

  /**
   * 设置加载状态
   * @param {boolean} loading
   */
  setLoading(loading) {
    this.isLoading = loading;
    this.elements.btnGenerate.disabled = loading;
    AppUtils.toggle(this.elements.loading, loading);
    if (loading) {
      AppUtils.hide(this.elements.output);
    }
  },
};
