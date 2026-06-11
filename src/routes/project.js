/**
 * project.js — 项目管理路由模块
 * 处理 /api/projects/* 路径下的所有请求
 */

const express = require('express');
const router = express.Router();
const projectStore = require('../store/project-store');
const { requireFields, maxLength } = require('../middleware/validator');
const { auth } = require('../middleware/auth');

/**
 * GET /api/projects
 * 获取所有项目列表
 * Headers (可选): Authorization: Bearer <token>
 * Returns: { success: true, data: [...] }
 */
router.get('/', auth(false), (req, res) => {
  const projects = projectStore.getAllProjects(req.userId || null);
  res.json({
    success: true,
    data: projects,
  });
});

/**
 * POST /api/projects
 * 创建新项目
 * Body: { name: string, description?: string, genre?: string }
 * Headers (可选): Authorization: Bearer <token>
 * Returns: { success: true, data: {...} }
 */
router.post('/', requireFields('name'), maxLength({ name: 100, description: 500 }), auth(false), (req, res, next) => {
  try {
    const project = projectStore.createProject(req.body, req.userId);
    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/projects/:id
 * 更新项目信息
 * Body: { name?, description?, genre? }
 * Returns: { success: true, data: {...} }
 */
router.put('/:id', (req, res, next) => {
  const project = projectStore.updateProject(req.params.id, req.body);
  if (!project) {
    const err = new Error('项目不存在');
    err.statusCode = 404;
    return next(err);
  }

  res.json({
    success: true,
    data: project,
  });
});

/**
 * DELETE /api/projects/:id
 * 删除项目
 * Returns: { success: true, message: '...' }
 */
router.delete('/:id', (req, res, next) => {
  const deleted = projectStore.deleteProject(req.params.id);
  if (!deleted) {
    const err = new Error('项目不存在');
    err.statusCode = 404;
    return next(err);
  }

  res.json({
    success: true,
    message: '项目已删除',
  });
});

module.exports = router;
