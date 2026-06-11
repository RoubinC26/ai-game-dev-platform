/**
 * auth.js — 用户认证路由模块
 * 处理 /api/auth/* 路径下的所有请求
 * 包含注册、登录、退出、获取当前用户信息
 */

const express = require('express');
const router = express.Router();
const userStore = require('../store/user-store');
const sessionStore = require('../store/session-store');
const { auth } = require('../middleware/auth');
const { requireFields, maxLength } = require('../middleware/validator');

/**
 * POST /api/auth/register
 * 注册新用户
 * Body: { username: string, password: string }
 * Returns: { success: true, data: { user, token } }
 */
router.post(
  '/register',
  requireFields('username', 'password'),
  maxLength({ username: 50, password: 128 }),
  (req, res, next) => {
    try {
      const { username, password } = req.body;

      // 用户名最短3个字符
      if (username.length < 3) {
        const err = new Error('用户名至少需要3个字符');
        err.statusCode = 400;
        return next(err);
      }
      // 密码最短4个字符
      if (password.length < 4) {
        const err = new Error('密码至少需要4个字符');
        err.statusCode = 400;
        return next(err);
      }

      const user = userStore.createUser(username, password);
      const token = sessionStore.createSession(user.id);

      res.status(201).json({
        success: true,
        data: { user, token },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/auth/login
 * 用户登录
 * Body: { username: string, password: string }
 * Returns: { success: true, data: { user, token } }
 */
router.post(
  '/login',
  requireFields('username', 'password'),
  (req, res, next) => {
    try {
      const { username, password } = req.body;

      const user = userStore.findByUsername(username);
      if (!user) {
        const err = new Error('用户名或密码错误');
        err.statusCode = 401;
        return next(err);
      }

      if (!userStore.validatePassword(user, password)) {
        const err = new Error('用户名或密码错误');
        err.statusCode = 401;
        return next(err);
      }

      const token = sessionStore.createSession(user.id);

      res.json({
        success: true,
        data: {
          user: { id: user.id, username: user.username, createdAt: user.createdAt },
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /api/auth/logout
 * 用户退出登录（需要已登录）
 * Headers: Authorization: Bearer <token>
 * Returns: { success: true, message: '...' }
 */
router.post('/logout', auth(), (req, res) => {
  const token = req.headers.authorization.slice(7);
  sessionStore.deleteSession(token);

  res.json({
    success: true,
    message: '已退出登录',
  });
});

/**
 * GET /api/auth/me
 * 获取当前登录用户信息（需要已登录）
 * Headers: Authorization: Bearer <token>
 * Returns: { success: true, data: { user } }
 */
router.get('/me', auth(), (req, res, next) => {
  const user = userStore.findById(req.userId);
  if (!user) {
    const err = new Error('用户不存在');
    err.statusCode = 404;
    return next(err);
  }

  res.json({
    success: true,
    data: {
      user: { id: user.id, username: user.username, createdAt: user.createdAt },
    },
  });
});

module.exports = router;
