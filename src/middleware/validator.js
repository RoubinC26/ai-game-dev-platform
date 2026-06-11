/**
 * validator.js — 请求参数校验中间件
 * 提供常用的请求参数校验工具函数
 */

/**
 * 校验请求体是否包含指定字段
 * @param {...string} fields - 需要校验的字段名列表
 * @returns {Function} Express中间件
 */
function requireFields(...fields) {
  return (req, res, next) => {
    const missing = fields.filter((field) => {
      const value = req.body[field];
      // 字段不存在、为null、为空字符串均视为缺失
      return value === undefined || value === null || value === '';
    });

    if (missing.length > 0) {
      const err = new Error(`缺少必要参数: ${missing.join(', ')}`);
      err.statusCode = 400;
      return next(err);
    }

    next();
  };
}

/**
 * 限制请求体中的字符串字段长度
 * @param {Object} rules - { 字段名: 最大长度 }
 * @returns {Function} Express中间件
 */
function maxLength(rules) {
  return (req, res, next) => {
    for (const [field, max] of Object.entries(rules)) {
      if (req.body[field] && req.body[field].length > max) {
        const err = new Error(`字段 "${field}" 超出最大长度限制 (${max}字符)`);
        err.statusCode = 400;
        return next(err);
      }
    }
    next();
  };
}

module.exports = { requireFields, maxLength };
