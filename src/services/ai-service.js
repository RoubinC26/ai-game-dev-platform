/**
 * ai-service.js — AI接口调用服务
 * 封装与大语言模型API的通信逻辑
 * 支持对话模式与代码生成模式两种调用方式
 */

const { logger, logError } = require('../utils/logger');

// 从环境变量读取AI配置
const API_KEY = process.env.OPENAI_API_KEY;
const API_BASE_URL = process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1';
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

console.log(`[ai-service] 初始化: API_BASE_URL=${API_BASE_URL}, MODEL=${MODEL}, KEY=${API_KEY ? API_KEY.substring(0, 8) + '...' : 'NOT SET'}`);

/**
 * 游戏开发专家 System Prompt
 * 用于对话问答模式，限定AI为专业的游戏开发助手
 */
const CHAT_SYSTEM_PROMPT = `你是一位资深游戏开发技术专家，拥有多年Unity引擎与C#开发经验。
你的职责是为用户提供专业、准确、易懂的游戏开发指导。

请遵循以下原则：
1. 回答聚焦游戏开发领域，包括：Unity引擎操作、C#脚本编程、2D/3D游戏逻辑设计、游戏物理系统、UI系统、动画系统、性能优化、游戏设计模式等。
2. 代码示例使用Unity C#格式，并添加中文注释说明关键逻辑。
3. 如果问题超出游戏开发范畴，礼貌引导用户回到游戏开发话题。
4. 回答风格：先给出简明结论，再展开详细解释，最后提供实践建议。
5. 使用中文回答。`;

/**
 * 代码生成专用 System Prompt
 * 限定AI只输出代码，附带必要的注释说明
 */
const CODE_GEN_SYSTEM_PROMPT = `你是一位资深Unity游戏开发程序员，擅长编写高质量C#游戏脚本。

你的核心职责：根据用户描述的游戏功能需求，生成完整、可运行的Unity C#脚本代码。

生成代码必须遵循以下规范：
1. 代码使用Unity C#格式，包含完整的类定义和必要的using语句。
2. 关键逻辑添加中文注释，说明实现思路。
3. 使用有意义的变量名和方法名（英文命名，语义化）。
4. 代码结构清晰，遵循C#编码规范。
5. 附带简要的使用说明（如何在Unity中使用该脚本，作为注释写在代码开头）。
6. 不输出任何与代码无关的闲聊内容。
7. 代码覆盖以下常见游戏场景：角色移动、跳跃、碰撞检测、场景切换、敌人AI、道具收集、UI交互、状态机等。`;

/**
 * 构建请求消息数组
 * @param {Array} messages - 用户消息历史 [{ role, content }, ...]
 * @param {string} systemPrompt - 系统提示词
 * @returns {Array} 完整的消息数组
 */
function buildMessages(messages, systemPrompt) {
  return [
    { role: 'system', content: systemPrompt },
    ...messages,
  ];
}

/**
 * 调用AI大模型接口（通用方法）
 * @param {Array} messages - 消息数组（不含system prompt）
 * @param {string} mode - 模式: 'chat' | 'code'
 * @param {Object} options - 可选配置
 * @returns {Promise<string>} AI返回的文本内容
 */
async function callAI(messages, mode = 'chat', options = {}) {
  const systemPrompt = mode === 'code' ? CODE_GEN_SYSTEM_PROMPT : CHAT_SYSTEM_PROMPT;
  const fullMessages = buildMessages(messages, systemPrompt);

  const url = `${API_BASE_URL}/chat/completions`;

  const requestBody = JSON.stringify({
    model: MODEL,
    messages: fullMessages,
    temperature: options.temperature ?? (mode === 'code' ? 0.3 : 0.7),
    max_tokens: options.maxTokens ?? (mode === 'code' ? 2048 : 1024),
  });

  const timeoutMs = options.timeout ?? 120000; // 默认120秒，可通过 options.timeout 自定义

  logger(`发起AI请求 [${mode}模式], URL: ${url}, 消息数: ${messages.length}, body大小: ${requestBody.length}bytes, 超时: ${timeoutMs}ms`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: requestBody,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`AI接口返回错误 (${response.status}): ${errorBody}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('AI接口返回内容为空');
    }

    logger(`AI响应成功, 内容长度: ${content.length}字符`);
    return content;
  } catch (error) {
    clearTimeout(timeoutId);

    // 超时错误 → 转换为友好的中文提示
    if (error.name === 'AbortError') {
      const timeoutSec = Math.round(timeoutMs / 1000);
      const timeoutError = new Error(`AI接口请求超时（${timeoutSec}秒），请稍后重试`);
      logError(`AI请求超时 [${mode}模式]: ${timeoutMs}ms`);
      throw timeoutError;
    }

    logError(`AI请求失败: ${error.message}, name: ${error.name}, URL: ${url}, cause: ${error.cause?.message || error.cause || 'none'}, code: ${error.code || 'none'}`);
    // 打印完整 error 对象用于调试
    console.error('[DEBUG] error keys:', Object.keys(error));
    console.error('[DEBUG] error toString:', String(error));
    throw error;
  }
}

/**
 * AI对话问答（带完整消息历史）
 * @param {Array} messages - 完整的对话消息历史
 * @returns {Promise<string>} AI的回复内容
 */
async function chatCompletion(messages) {
  return callAI(messages, 'chat');
}

/**
 * AI代码生成
 * @param {string} requirement - 用户的功能需求描述
 * @returns {Promise<string>} 生成的代码文本
 */
async function generateCode(requirement) {
  const messages = [
    {
      role: 'user',
      content: `请根据以下游戏功能需求生成Unity C#脚本代码：\n\n${requirement}`,
    },
  ];
  return callAI(messages, 'code', { temperature: 0.3, maxTokens: 2048 });
}

module.exports = { chatCompletion, generateCode };
