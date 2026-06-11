/**
 * chat-service.js — 对话业务逻辑层
 * 处理对话的创建、消息追加、上下文管理等业务逻辑
 * 协调 ai-service 与 chat-store 之间的数据流转
 */

const { chatCompletion } = require('./ai-service');
const chatStore = require('../store/chat-store');
const { logger } = require('../utils/logger');

/**
 * 处理用户消息并获取AI回复
 * 每次请求可指定 conversationId 来延续已有对话，
 * 若不提供则创建新对话。
 *
 * @param {string} message - 用户输入的消息
 * @param {string| null} conversationId - 对话ID（可选，用于延续对话）
 * @param {string|null} userId - 用户ID（可选，用于数据隔离）
 * @returns {Promise<Object>} { conversationId, reply, conversation }
 */
async function handleChatMessage(message, conversationId = null, userId = null) {
  // 确定当前对话：复用已有或新建
  let conversation;
  if (conversationId) {
    conversation = chatStore.getConversationById(conversationId);
    if (!conversation) {
      const err = new Error('对话不存在或已被删除');
      err.statusCode = 404;
      throw err;
    }
    // 复用已有对话，追加用户消息
    chatStore.addMessage(conversationId, 'user', message);
  } else {
    // 创建新对话，关联用户
    conversation = chatStore.createConversation(message, userId);
    conversationId = conversation.id;
  }

  // 提取消息历史用于AI请求（role + content）
  const messageHistory = conversation.messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  logger(`处理对话 [${conversationId}], 消息历史长度: ${messageHistory.length}`);

  // 调用AI获取回复
  const reply = await chatCompletion(messageHistory);

  // 将AI回复存入对话
  chatStore.addMessage(conversationId, 'assistant', reply);

  // 返回最新状态的对话
  const updatedConversation = chatStore.getConversationById(conversationId);

  return {
    conversationId: conversationId,
    reply,
    conversation: updatedConversation,
  };
}

module.exports = { handleChatMessage };
