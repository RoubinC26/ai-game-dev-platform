/**
 * code-gen.js — 代码生成路由模块
 * 处理 /api/code/* 路径下的所有请求
 */

const express = require('express');
const router = express.Router();
const codeService = require('../services/code-service');
const { requireFields, maxLength } = require('../middleware/validator');

/**
 * POST /api/code/generate
 * 生成游戏开发代码
 * Body: { requirement: string }
 * Returns: { success: true, data: { requirement, code, timestamp } }
 */
router.post('/generate', requireFields('requirement'), maxLength({ requirement: 1500 }), async (req, res, next) => {
  try {
    const { requirement } = req.body;
    const result = await codeService.handleCodeGeneration(requirement);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
