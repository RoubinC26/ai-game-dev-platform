/**
 * analysis.js — 项目分析路由模块
 * 处理 /api/analysis/* 路径下的所有请求
 */

const express = require('express');
const router = express.Router();
const { analyzeProject } = require('../services/project-analysis-service');
const { requireFields } = require('../middleware/validator');

/**
 * POST /api/analysis/test-report
 * 生成Unity项目测试报告
 * Body: { projectPath: string }
 * Returns: { success: true, data: { report, summary } }
 */
router.post('/test-report', requireFields('projectPath'), async (req, res, next) => {
  try {
    const { projectPath } = req.body;
    const result = await analyzeProject(projectPath, 'test');
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/analysis/optimization
 * 生成Unity项目优化方案
 * Body: { projectPath: string }
 * Returns: { success: true, data: { report, summary } }
 */
router.post('/optimization', requireFields('projectPath'), async (req, res, next) => {
  try {
    const { projectPath } = req.body;
    const result = await analyzeProject(projectPath, 'optimize');
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/analysis/full
 * 生成完整分析报告（测试报告 + 优化方案）
 * Body: { projectPath: string }
 * Returns: { success: true, data: { report, summary } }
 */
router.post('/full', requireFields('projectPath'), async (req, res, next) => {
  try {
    const { projectPath } = req.body;
    const result = await analyzeProject(projectPath, 'full');
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
