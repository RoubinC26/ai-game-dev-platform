/**
 * error-handler.js — 全局错误处理中间件
 * 捕获所有路由中抛出的错误，返回统一格式的错误响应
 */

const { logError } = require('../utils/logger');

/**
 * 全局错误处理中间件
 * Express 通过 err 参数识别错误处理中间件（4参数）
 */
function errorHandler(err, req, res, _next) {
  logError(`服务器错误: ${err.message}`);

  // 确定HTTP状态码（默认500）
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    error: {
      message: err.message || '服务器内部错误',
      // 仅在开发环境返回堆栈信息
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
}

module.exports = errorHandler;
