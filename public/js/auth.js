/**
 * auth.js — 用户登录认证模块
 * 负责登录、注册、退出、状态管理
 * 所有函数挂载到全局命名空间 Auth
 */

const Auth = {
  /** 当前登录的token */
  token: null,

  /** 当前用户信息 */
  user: null,

  /** DOM元素缓存 */
  elements: {},

  /**
   * 初始化认证模块
   */
  init() {
    this.elements = {
      loginForm: AppUtils.$('loginForm'),
      registerForm: AppUtils.$('registerForm'),
      loginUsername: AppUtils.$('loginUsername'),
      loginPassword: AppUtils.$('loginPassword'),
      regUsername: AppUtils.$('regUsername'),
      regPassword: AppUtils.$('regPassword'),
      regPasswordConfirm: AppUtils.$('regPasswordConfirm'),
      btnLogin: AppUtils.$('btnLogin'),
      btnRegister: AppUtils.$('btnRegister'),
      authStatus: AppUtils.$('authStatus'),
      linkToRegister: AppUtils.$('linkToRegister'),
      linkToLogin: AppUtils.$('linkToLogin'),
      userInfo: AppUtils.$('userInfo'),
      displayUsername: AppUtils.$('displayUsername'),
      btnLogout: AppUtils.$('btnLogout'),
    };

    // 登录表单提交
    this.elements.loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.login();
    });

    // 注册表单提交
    this.elements.registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.register();
    });

    // 切换登录/注册表单
    this.elements.linkToRegister.addEventListener('click', (e) => {
      e.preventDefault();
      AppUtils.hide(this.elements.loginForm);
      AppUtils.show(this.elements.registerForm);
      this.clearStatus();
    });

    this.elements.linkToLogin.addEventListener('click', (e) => {
      e.preventDefault();
      AppUtils.show(this.elements.loginForm);
      AppUtils.hide(this.elements.registerForm);
      this.clearStatus();
    });

    // 退出登录按钮
    this.elements.btnLogout.addEventListener('click', () => this.logout());

    // 从localStorage恢复登录状态
    this.restoreSession();
  },

  /**
   * 从localStorage恢复登录状态
   */
  restoreSession() {
    const savedToken = localStorage.getItem('auth_token');
    const savedUser = localStorage.getItem('auth_user');
    if (savedToken && savedUser) {
      try {
        this.token = savedToken;
        this.user = JSON.parse(savedUser);
        this.updateUI();
      } catch {
        // 数据损坏，清除
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      }
    }
  },

  /**
   * 用户登录
   */
  async login() {
    const username = this.elements.loginUsername.value.trim();
    const password = this.elements.loginPassword.value;

    if (!username || !password) {
      this.showStatus('请输入用户名和密码', 'error');
      return;
    }

    this.setLoading(true);
    try {
      const result = await API.login(username, password);
      this.saveSession(result.data);
      this.showStatus('登录成功', 'success');
      this.elements.loginForm.reset();
      setTimeout(() => AppUtils.hide(this.elements.authStatus), 1500);
    } catch (error) {
      this.showStatus(error.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  /**
   * 用户注册
   */
  async register() {
    const username = this.elements.regUsername.value.trim();
    const password = this.elements.regPassword.value;
    const confirm = this.elements.regPasswordConfirm.value;

    if (!username || !password) {
      this.showStatus('请输入用户名和密码', 'error');
      return;
    }
    if (username.length < 3) {
      this.showStatus('用户名至少需要3个字符', 'error');
      return;
    }
    if (password.length < 4) {
      this.showStatus('密码至少需要4个字符', 'error');
      return;
    }
    if (password !== confirm) {
      this.showStatus('两次输入的密码不一致', 'error');
      return;
    }

    this.setLoading(true);
    try {
      const result = await API.register(username, password);
      this.saveSession(result.data);
      this.showStatus('注册成功', 'success');
      this.elements.registerForm.reset();
      setTimeout(() => AppUtils.hide(this.elements.authStatus), 1500);
    } catch (error) {
      this.showStatus(error.message, 'error');
    } finally {
      this.setLoading(false);
    }
  },

  /**
   * 保存登录状态
   */
  saveSession(data) {
    this.token = data.token;
    this.user = data.user;
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('auth_user', JSON.stringify(data.user));
    this.updateUI();
  },

  /**
   * 退出登录
   */
  async logout() {
    try {
      if (this.token) {
        await API.logout();
      }
    } catch {
      // 即使服务端退出失败，也清理本地状态
    }
    this.token = null;
    this.user = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    this.updateUI();
  },

  /**
   * 是否已登录
   */
  isLoggedIn() {
    return !!this.token;
  },

  /**
   * 获取当前token（供api.js使用）
   */
  getToken() {
    return this.token;
  },

  /**
   * 更新界面上的用户状态显示
   */
  updateUI() {
    if (this.user) {
      // 已登录：显示用户名和退出按钮
      this.elements.displayUsername.textContent = this.user.username;
      AppUtils.show(this.elements.userInfo);
    } else {
      // 未登录：隐藏用户信息
      AppUtils.hide(this.elements.userInfo);
    }
  },

  /**
   * 显示状态消息
   */
  showStatus(message, type) {
    const el = this.elements.authStatus;
    el.textContent = message;
    el.className = `auth-status auth-status-${type}`;
    AppUtils.show(el);
  },

  /**
   * 清除状态消息
   */
  clearStatus() {
    AppUtils.hide(this.elements.authStatus);
  },

  /**
   * 设置加载状态
   */
  setLoading(loading) {
    const btn = AppUtils.hide(this.elements.registerForm) ? this.elements.btnLogin : this.elements.btnLogin;
    // 哪个表单可见就用哪个按钮
    if (!this.elements.loginForm.classList.contains('hidden')) {
      this.elements.btnLogin.disabled = loading;
      this.elements.btnLogin.textContent = loading ? '登录中...' : '登录';
    } else {
      this.elements.btnRegister.disabled = loading;
      this.elements.btnRegister.textContent = loading ? '注册中...' : '注册';
    }
  },
};
