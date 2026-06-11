/**
 * history.js — 历史记录路由模块
 * 处理 /api/history/* 路径下的所有请求
 */

const express = require('express');
const router = express.Router();
const chatStore = require('../store/chat-store');
const { auth } = require('../middleware/auth');

/**
 * GET /api/history
 * 获取所有对话历史列表（摘要）
 * Headers (可选): Authorization: Bearer <token>
 * Returns: { success: true, data: [{ id, title, createdAt, updatedAt, messageCount }] }
 */
router.get('/', auth(false), (req, res) => {
  const conversations = chatStore.getAllConversations(req.userId || null);
  res.json({
    success: true,
    data: conversations,
  });
});

/**
 * GET /api/history/:id
 * 获取单条对话的完整详情
 * Params: id - 对话ID
 * Returns: { success: true, data: { id, title, messages, createdAt, updatedAt } }
 */
router.get('/:id', (req, res, next) => {
  const conversation = chatStore.getConversationById(req.params.id);
  if (!conversation) {
    const err = new Error('对话记录不存在');
    err.statusCode = 404;
    return next(err);
  }

  res.json({
    success: true,
    data: conversation,
  });
});

/**
 * DELETE /api/history/:id
 * 删除指定对话记录
 * Params: id - 对话ID
 * Returns: { success: true, message: '...' }
 */
router.delete('/:id', (req, res, next) => {
  const deleted = chatStore.deleteConversation(req.params.id);
  if (!deleted) {
    const err = new Error('对话记录不存在');
    err.statusCode = 404;
    return next(err);
  }

  res.json({
    success: true,
    message: '对话记录已删除',
  });
});

module.exports = router;
