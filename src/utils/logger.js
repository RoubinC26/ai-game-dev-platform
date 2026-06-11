/**
 * logger.js — 日志工具模块
 * 提供带时间戳的控制台日志输出
 */

/**
 * 格式化输出带时间戳的日志
 * @param {string} message - 日志消息
 * @param {string} level - 日志级别（info/warn/error）
 */
function logger(message, level = 'info') {
  const timestamp = new Date().toLocaleString('zh-CN', { hour12: false });
  const prefix = {
    info: 'ℹ️',
    warn: '⚠️',
    error: '❌',
  };
  console.log(`[${timestamp}] ${prefix[level] || ''} ${message}`);
}

/**
 * 错误日志快捷方法
 * @param {string} message - 错误消息
 */
function logError(message) {
  logger(message, 'error');
}

module.exports = { logger, logError };
