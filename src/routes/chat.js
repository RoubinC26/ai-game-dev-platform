/**
 * chat.js — 对话路由模块
 * 处理 /api/chat/* 路径下的所有请求
 */

const express = require('express');
const router = express.Router();
const chatService = require('../services/chat-service');
const { requireFields, maxLength } = require('../middleware/validator');
const { auth } = require('../middleware/auth');

/**
 * POST /api/chat/send
 * 发送对话消息，获取AI回复
 * Body: { message: string, conversationId?: string }
 * Headers (可选): Authorization: Bearer <token>
 * Returns: { success: true, data: { conversationId, reply, conversation } }
 */
router.post('/send', requireFields('message'), maxLength({ message: 2000 }), auth(false), async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;
    const result = await chatService.handleChatMessage(message, conversationId || null, req.userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
