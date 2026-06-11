/**
 * rate-limiter.js — 请求限流中间件
 * 基于 IP 地址的滑动窗口限流，防止恶意高频请求
 *
 * 使用方式：
 *   const { generalLimiter, aiLimiter } = require('./middleware/rate-limiter');
 *   app.use('/api/chat', aiLimiter, chatRoutes);
 */

const { logger } = require('../utils/logger');

/** @type {Map<string, number[]>} IP -> 请求时间戳数组 */
const stores = new Map();

/** 定期清理过期记录的间隔（毫秒） */
const CLEANUP_INTERVAL = 5 * 60 * 1000; // 每5分钟

/**
 * 创建限流中间件
 * @param {Object} options
 * @param {number} options.windowMs - 时间窗口（毫秒）
 * @param {number} options.maxRequests - 窗口内最大请求数
 * @param {string} options.name - 限流器名称（用于日志）
 * @returns {Function} Express 中间件
 */
function createRateLimiter({ windowMs, maxRequests, name }) {
  const store = new Map();

  // 注册到全局 stores 以便统一清理
  stores.set(name, null);
  stores.set(name, store);

  return function rateLimiter(req, res, next) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    // 获取或初始化该 IP 的时间戳队列
    let timestamps = store.get(ip);
    if (!timestamps) {
      timestamps = [];
      store.set(ip, timestamps);
    }

    // 移除窗口外的旧记录（滑动窗口清理）
    while (timestamps.length > 0 && timestamps[0] <= windowStart) {
      timestamps.shift();
    }

    // 判断是否超限
    if (timestamps.length >= maxRequests) {
      const retryAfterSec = Math.ceil((timestamps[0] + windowMs - now) / 1000);
      logger(`限流触发 [${name}]: ${ip}, 当前计数 ${timestamps.length}/${maxRequests}`, 'warn');

      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: {
          message: `请求过于频繁，请 ${retryAfterSec} 秒后再试`,
          retryAfter: retryAfterSec,
        },
      });
    }

    // 记录本次请求
    timestamps.push(now);
    next();
  };
}

// ─── 预定义限流器 ────────────────────────────────────────

/** 通用端点限流：每分钟 60 次 */
const generalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  name: 'general',
});

/** AI 端点限流：每分钟 20 次（AI 调用成本高） */
const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  name: 'ai',
});

// ─── 定期清理过期 IP 记录，防止内存泄漏 ─────────────────

setInterval(() => {
  const now = Date.now();
  let cleaned = 0;

  stores.forEach((store) => {
    if (!store) return;
    for (const [ip, timestamps] of store.entries()) {
      // 移除窗口外的记录
      while (timestamps.length > 0 && timestamps[0] <= now - 60 * 1000) {
        timestamps.shift();
      }
      // 如果该 IP 已无记录，删除条目
      if (timestamps.length === 0) {
        store.delete(ip);
        cleaned++;
      }
    }
  });

  if (cleaned > 0) {
    logger(`限流器清理: ${cleaned} 条过期 IP 记录已释放`);
  }
}, CLEANUP_INTERVAL);

module.exports = { generalLimiter, aiLimiter };
