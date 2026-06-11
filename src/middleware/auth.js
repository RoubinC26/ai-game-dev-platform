/**
 * auth.js — 身份认证中间件
 * 从请求头中读取 Bearer Token，验证会话有效性
 * 验证通过后将 userId 挂载到 req 对象上
 */

const sessionStore = require('../store/session-store');

/**
 * 认证中间件工厂函数
 * @param {boolean} required - 是否强制要求登录（默认true）
 *   - true: 未登录返回401
 *   - false: 未登录不拦截，但 req.userId 为 null
 * @returns {Function} Express中间件
 */
function auth(required = true) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (required) {
        const err = new Error('请先登录后再操作');
        err.statusCode = 401;
        return next(err);
      }
      // 不强制要求登录，继续但 userId 为 null
      req.userId = null;
      return next();
    }

    const token = authHeader.slice(7); // 去掉 "Bearer " 前缀

    if (!sessionStore.validateSession(token)) {
      if (required) {
        const err = new Error('登录已过期，请重新登录');
        err.statusCode = 401;
        return next(err);
      }
      req.userId = null;
      return next();
    }

    req.userId = sessionStore.getUserId(token);
    next();
  };
}

module.exports = { auth };
