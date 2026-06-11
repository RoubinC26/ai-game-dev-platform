/**
 * chat-store.js — 对话数据存储模块
 * 使用内存数组存储对话记录，服务重启后数据清空
 * 每条对话记录包含完整的消息历史
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

/** @type {Array<Object>} 对话记录数组 */
const conversations = [];

/**
 * 从首条消息自动截取对话标题
 * @param {string} message - 首条用户消息
 * @returns {string} 截取后的标题（最长30字符）
 */
function generateTitle(message) {
  return message.length > 30 ? message.substring(0, 30) + '...' : message;
}

/**
 * 创建新对话
 * @param {string} firstMessage - 首条用户消息
 * @param {string|null} userId - 所属用户ID（可选）
 * @returns {Object} 新创建的对话对象
 */
function createConversation(firstMessage, userId = null) {
  const conversation = {
    id: uuidv4(),
    title: generateTitle(firstMessage),
    userId,
    messages: [
      {
        role: 'user',
        content: firstMessage,
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  conversations.unshift(conversation); // 最新对话放在最前面
  logger(`对话已创建: ${conversation.id}`);
  return conversation;
}

/**
 * 向指定对话追加消息
 * @param {string} id - 对话ID
 * @param {string} role - 消息角色（'user' | 'assistant'）
 * @param {string} content - 消息内容
 * @returns {Object|null} 更新后的对话对象，未找到返回null
 */
function addMessage(id, role, content) {
  const conversation = conversations.find((c) => c.id === id);
  if (!conversation) return null;

  conversation.messages.push({
    role,
    content,
    timestamp: new Date().toISOString(),
  });
  conversation.updatedAt = new Date().toISOString();
  return conversation;
}

/**
 * 根据ID查找对话
 * @param {string} id - 对话ID
 * @returns {Object|undefined}
 */
function getConversationById(id) {
  return conversations.find((c) => c.id === id);
}

/**
 * 获取所有对话列表（仅返回摘要信息，不含完整消息）
 * @param {string|null} userId - 可选，按用户过滤
 * @returns {Array<Object>}
 */
function getAllConversations(userId = null) {
  let filtered = conversations;
  if (userId) {
    filtered = conversations.filter((c) => c.userId === userId);
  }
  return filtered.map(({ id, title, createdAt, updatedAt, messages }) => ({
    id,
    title,
    createdAt,
    updatedAt,
    messageCount: messages.length,
  }));
}

/**
 * 删除指定对话
 * @param {string} id - 对话ID
 * @returns {boolean} 是否删除成功
 */
function deleteConversation(id) {
  const index = conversations.findIndex((c) => c.id === id);
  if (index === -1) return false;
  conversations.splice(index, 1);
  logger(`对话已删除: ${id}`);
  return true;
}

module.exports = {
  createConversation,
  addMessage,
  getConversationById,
  getAllConversations,
  deleteConversation,
};
