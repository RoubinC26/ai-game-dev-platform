/**
 * session-store.js — 会话数据存储模块
 * 使用Map存储登录会话（token → userId），服务重启后清空
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

/** @type {Map<string, { userId: string, createdAt: string }>} token → session info */
const sessions = new Map();

/**
 * 创建新会话（用户登录后调用）
 * @param {string} userId - 用户ID
 * @returns {string} 生成的会话token
 */
function createSession(userId) {
  const token = uuidv4();
  sessions.set(token, {
    userId,
    createdAt: new Date().toISOString(),
  });
  logger(`会话已创建: userId=${userId}`);
  return token;
}

/**
 * 验证会话token是否有效
 * @param {string} token
 * @returns {boolean}
 */
function validateSession(token) {
  return sessions.has(token);
}

/**
 * 通过token获取用户ID
 * @param {string} token
 * @returns {string|null} 用户ID，token无效则返回null
 */
function getUserId(token) {
  const session = sessions.get(token);
  return session ? session.userId : null;
}

/**
 * 删除会话（用户退出登录时调用）
 * @param {string} token
 * @returns {boolean} 是否删除成功
 */
function deleteSession(token) {
  const existed = sessions.delete(token);
  if (existed) {
    logger(`会话已删除`);
  }
  return existed;
}

module.exports = {
  createSession,
  validateSession,
  getUserId,
  deleteSession,
};
