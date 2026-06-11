/**
 * project.js — 项目管理模块逻辑
 * 负责项目列表加载、新建/编辑/删除项目操作
 * 所有函数挂载到全局命名空间 Project
 */

const Project = {
  /** DOM元素缓存 */
  elements: {},

  /** 当前编辑的项目ID（null=新建模式） */
  editingId: null,

  /**
   * 初始化项目管理模块
   */
  init() {
    this.elements = {
      list: AppUtils.$('projectList'),
      btnAdd: AppUtils.$('btnAddProject'),
      modal: AppUtils.$('projectModal'),
      modalTitle: AppUtils.$('modalTitle'),
      form: AppUtils.$('projectForm'),
      projectId: AppUtils.$('projectId'),
      projectName: AppUtils.$('projectName'),
      projectGenre: AppUtils.$('projectGenre'),
      projectDesc: AppUtils.$('projectDesc'),
      btnCloseModal: AppUtils.$('btnCloseModal'),
      btnCancelModal: AppUtils.$('btnCancelModal'),
    };

    // 新建项目按钮 -> 打开空表单弹窗
    this.elements.btnAdd.addEventListener('click', () => this.openModal());

    // 关闭弹窗
    this.elements.btnCloseModal.addEventListener('click', () => this.closeModal());
    this.elements.btnCancelModal.addEventListener('click', () => this.closeModal());

    // 点击遮罩层关闭
    AppUtils.qs('.modal-overlay', this.elements.modal).addEventListener('click', () => this.closeModal());

    // 表单提交
    this.elements.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveProject();
    });

    // 委托项目列表中的编辑/删除事件
    this.elements.list.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.btn-edit');
      const deleteBtn = e.target.closest('.btn-card-delete');

      if (editBtn) {
        this.editProject(editBtn.dataset.id);
      } else if (deleteBtn) {
        this.deleteProject(deleteBtn.dataset.id);
      }
    });
  },

  /**
   * 加载项目列表
   */
  async loadProjects() {
    try {
      const result = await API.getProjects();
      this.renderList(result.data);
    } catch (error) {
      console.error('加载项目列表失败:', error);
    }
  },

  /**
   * 渲染项目卡片列表
   * @param {Array} projects - 项目数组
   */
  renderList(projects) {
    if (!projects || projects.length === 0) {
      this.elements.list.innerHTML = `
        <div class="project-empty">
          <p>暂无项目，点击上方按钮创建你的第一个游戏项目</p>
        </div>
      `;
      return;
    }

    const genreLabels = { '2D': '🎮 2D游戏', '3D': '🎯 3D游戏', other: '🎲 其他' };

    this.elements.list.innerHTML = projects
      .map(
        (p) => `
      <div class="project-card">
        <div class="project-card-header">
          <div>
            <div class="project-card-name">${AppUtils.escapeHtml(p.name)}</div>
          </div>
          <span class="project-card-genre">${genreLabels[p.genre] || p.genre}</span>
        </div>
        <div class="project-card-desc">${AppUtils.escapeHtml(p.description || '暂无描述')}</div>
        <div class="project-card-footer">
          <span class="project-card-date">${AppUtils.formatDate(p.updatedAt)}</span>
          <div class="project-card-actions">
            <button class="btn-edit" data-id="${p.id}">编辑</button>
            <button class="btn-card-delete" data-id="${p.id}">删除</button>
          </div>
        </div>
      </div>
    `
      )
      .join('');
  },

  /**
   * 打开弹窗（新建模式或编辑模式）
   * @param {Object|null} project - 编辑时传入项目数据
   */
  openModal(project = null) {
    this.editingId = project ? project.id : null;
    this.elements.modalTitle.textContent = project ? '编辑项目' : '新建项目';
    this.elements.projectId.value = project ? project.id : '';
    this.elements.projectName.value = project ? project.name : '';
    this.elements.projectGenre.value = project ? project.genre : '2D';
    this.elements.projectDesc.value = project ? (project.description || '') : '';
    AppUtils.show(this.elements.modal);
  },

  /**
   * 关闭弹窗
   */
  closeModal() {
    AppUtils.hide(this.elements.modal);
    this.editingId = null;
    this.elements.form.reset();
  },

  /**
   * 编辑项目（先获取数据再打开弹窗）
   * @param {string} id - 项目ID
   */
  async editProject(id) {
    // 从当前列表中查找项目数据
    try {
      const result = await API.getProjects();
      const project = result.data.find((p) => p.id === id);
      if (project) {
        this.openModal(project);
      }
    } catch (error) {
      alert(`获取项目信息失败：${error.message}`);
    }
  },

  /**
   * 保存项目（新建/更新）
   */
  async saveProject() {
    const data = {
      name: this.elements.projectName.value.trim(),
      genre: this.elements.projectGenre.value,
      description: this.elements.projectDesc.value.trim(),
    };

    if (!data.name) {
      alert('请输入项目名称');
      this.elements.projectName.focus();
      return;
    }

    try {
      if (this.editingId) {
        await API.updateProject(this.editingId, data);
      } else {
        await API.createProject(data);
      }
      this.closeModal();
      this.loadProjects();
    } catch (error) {
      alert(`保存失败：${error.message}`);
    }
  },

  /**
   * 删除项目
   * @param {string} id - 项目ID
   */
  async deleteProject(id) {
    if (!confirm('确定要删除这个项目吗？此操作不可撤销。')) return;

    try {
      await API.deleteProject(id);
      this.loadProjects();
    } catch (error) {
      alert(`删除失败：${error.message}`);
    }
  },
};
