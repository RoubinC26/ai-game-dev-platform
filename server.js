/**
 * server.js — Express 服务入口文件
 * 基于AI的游戏开发辅助平台
 * 负责：启动HTTP服务、挂载中间件、注册路由、托管静态资源
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// 加载环境变量（需最先执行）
require('dotenv').config();

// ─── 路由模块导入 ───────────────────────────────────────
const chatRoutes = require('./src/routes/chat');
const codeGenRoutes = require('./src/routes/code-gen');
const historyRoutes = require('./src/routes/history');
const projectRoutes = require('./src/routes/project');
const authRoutes = require('./src/routes/auth');
const analysisRoutes = require('./src/routes/analysis');

// ─── 中间件导入 ─────────────────────────────────────────
const errorHandler = require('./src/middleware/error-handler');
const { generalLimiter, aiLimiter } = require('./src/middleware/rate-limiter');
const { logger } = require('./src/utils/logger');

// ─── Express 实例创建 ───────────────────────────────────
const app = express();
const PORT = process.env.PORT || 3000;

// ─── 核心中间件注册 ─────────────────────────────────────
app.use(cors());                              // 跨域请求处理
app.use(express.json({ limit: '5mb' }));      // JSON请求体解析（限制5MB）
app.use(express.urlencoded({ extended: true })); // URL编码请求体解析

// ─── 请求日志中间件 ─────────────────────────────────────
app.use((req, res, next) => {
  logger(`${req.method} ${req.url}`);
  next();
});

// ─── 静态资源托管（前端文件） ────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── API 路由注册（AI 端点限流 20次/分，通用端点 60次/分） ───
app.use('/api/chat', aiLimiter, chatRoutes);
app.use('/api/code', aiLimiter, codeGenRoutes);
app.use('/api/history', generalLimiter, historyRoutes);
app.use('/api/projects', generalLimiter, projectRoutes);
app.use('/api/auth', generalLimiter, authRoutes);
app.use('/api/analysis', aiLimiter, analysisRoutes);

// ─── 全局错误处理中间件（必须放在路由之后） ──────────────
app.use(errorHandler);

// ─── 启动服务 ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log('═══════════════════════════════════════════');
  console.log('  🎮 AI游戏开发辅助平台 服务已启动');
  console.log(`  本地地址: http://localhost:${PORT}`);
  console.log('═══════════════════════════════════════════');
});
