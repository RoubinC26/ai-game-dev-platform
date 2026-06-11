/**
 * code-service.js — 代码生成业务逻辑层
 * 处理游戏代码生成请求，调用AI接口返回代码
 */

const { generateCode } = require('./ai-service');
const { logger } = require('../utils/logger');

/**
 * 根据用户需求生成游戏开发代码
 * @param {string} requirement - 游戏功能需求描述
 * @returns {Promise<Object>} { requirement, code, timestamp }
 */
async function handleCodeGeneration(requirement) {
  logger(`代码生成请求: ${requirement.substring(0, 50)}...`);

  const code = await generateCode(requirement);

  return {
    requirement,
    code,
    timestamp: new Date().toISOString(),
  };
}

module.exports = { handleCodeGeneration };
