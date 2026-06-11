/**
 * analysis.js — Unity项目分析模块逻辑
 * 负责项目路径输入、分析请求、报告渲染
 * 所有函数挂载到全局命名空间 Analysis
 */

const Analysis = {
  /** 是否正在分析中 */
  isLoading: false,

  /** DOM元素缓存 */
  elements: {},

  /**
   * 初始化项目分析模块
   */
  init() {
    this.elements = {
      projectPath: AppUtils.$('analysisProjectPath'),
      modeTest: AppUtils.$('analysisModeTest'),
      modeOptimize: AppUtils.$('analysisModeOptimize'),
      modeFull: AppUtils.$('analysisModeFull'),
      btnAnalyze: AppUtils.$('btnAnalyze'),
      loading: AppUtils.$('analysisLoading'),
      loadingText: AppUtils.$('analysisLoadingText'),
      resultArea: AppUtils.$('analysisResult'),
      reportContent: AppUtils.$('reportContent'),
      summaryInfo: AppUtils.$('summaryInfo'),
    };

    // 开始分析按钮
    this.elements.btnAnalyze.addEventListener('click', () => this.startAnalysis());

    // 输入框回车触发分析
    this.elements.projectPath.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.startAnalysis();
      }
    });
  },

  /**
   * 开始分析
   */
  async startAnalysis() {
    if (this.isLoading) return;

    const projectPath = this.elements.projectPath.value.trim();
    if (!projectPath) {
      alert('请输入Unity项目文件夹路径');
      this.elements.projectPath.focus();
      return;
    }

    // 确定分析模式
    let mode = 'full';
    if (this.elements.modeTest.checked) {
      mode = 'test';
    } else if (this.elements.modeOptimize.checked) {
      mode = 'optimize';
    }

    const modeLabels = { test: '测试报告', optimize: '优化方案', full: '综合分析' };
    this.setLoading(true, `正在扫描项目文件并生成${modeLabels[mode]}...`);

    try {
      const result = await API.analyzeProject(projectPath, mode);

      // 渲染摘要信息
      this.renderSummary(result.data.summary);

      // 渲染报告内容
      this.renderReport(result.data, mode);

      // 显示结果区域
      AppUtils.show(this.elements.resultArea);
      this.elements.resultArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (error) {
      alert(`项目分析失败：${error.message}`);
      console.error('项目分析失败:', error);
    } finally {
      this.setLoading(false);
    }
  },

  /**
   * 渲染文件统计摘要
   */
  renderSummary(summary) {
    this.elements.summaryInfo.innerHTML = `
      <div class="summary-cards">
        <div class="summary-card">
          <div class="summary-card-value">${summary.totalFiles}</div>
          <div class="summary-card-label">总文件数</div>
        </div>
        <div class="summary-card">
          <div class="summary-card-value">${summary.scriptCount}</div>
          <div class="summary-card-label">C#脚本</div>
        </div>
        <div class="summary-card">
          <div class="summary-card-value">${summary.sceneCount}</div>
          <div class="summary-card-label">场景文件</div>
        </div>
        <div class="summary-card">
          <div class="summary-card-value">${summary.prefabCount}</div>
          <div class="summary-card-label">预制体</div>
        </div>
      </div>
    `;
  },

  /**
   * 渲染分析报告
   */
  renderReport(data, mode) {
    // 对Markdown做简单格式化
    let html = AppUtils.escapeHtml(data.report);

    // 处理标题
    html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^# (.+)$/gm, '<h2>$1</h2>');

    // 处理加粗
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // 处理行内代码
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 处理代码块
    html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
      return `<pre><code>${code.trim()}</code></pre>`;
    });

    // 处理无序列表
    html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // 处理换行
    html = html.replace(/\n/g, '<br>');

    // 处理分隔线（综合分析中分离两部分）
    html = html.replace(/---/g, '<hr>');

    this.elements.reportContent.innerHTML = html;
  },

  /**
   * 设置加载状态
   */
  setLoading(loading, text = '') {
    this.isLoading = loading;
    this.elements.btnAnalyze.disabled = loading;
    this.elements.btnAnalyze.textContent = loading ? '分析中...' : '开始分析';
    AppUtils.toggle(this.elements.loading, loading);
    if (loading) {
      this.elements.loadingText.textContent = text;
      AppUtils.hide(this.elements.resultArea);
    }
  },
};
