/**
 * user-store.js — 用户数据存储模块
 * 使用内存数组存储用户信息，服务重启后数据清空
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

/** @type {Array<Object>} 用户数组 */
const users = [];

/**
 * 创建新用户
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @returns {Object} 新创建的用户对象（不含密码）
 */
function createUser(username, password) {
  // 检查用户名是否已存在
  if (users.find((u) => u.username === username)) {
    const err = new Error('用户名已存在');
    err.statusCode = 409;
    throw err;
  }

  const user = {
    id: uuidv4(),
    username,
    password, // MVP版本使用明文存储
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  logger(`用户已注册: ${user.username} (${user.id})`);
  return { id: user.id, username: user.username, createdAt: user.createdAt };
}

/**
 * 根据用户名查找用户
 * @param {string} username
 * @returns {Object|undefined}
 */
function findByUsername(username) {
  return users.find((u) => u.username === username);
}

/**
 * 根据ID查找用户
 * @param {string} id
 * @returns {Object|undefined}
 */
function findById(id) {
  return users.find((u) => u.id === id);
}

/**
 * 验证用户密码
 * @param {Object} user - 用户对象
 * @param {string} password - 待验证的密码
 * @returns {boolean}
 */
function validatePassword(user, password) {
  return user.password === password;
}

module.exports = {
  createUser,
  findByUsername,
  findById,
  validatePassword,
};
