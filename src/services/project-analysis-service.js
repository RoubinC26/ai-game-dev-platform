/**
 * project-analysis-service.js — Unity项目分析服务
 * 扫描本地Unity项目文件夹，提取关键文件内容，调用AI生成分析报告
 */

const fs = require('fs');
const path = require('path');
const { callAI } = require('./ai-service');
const {
  TEST_REPORT_SYSTEM_PROMPT,
  OPTIMIZATION_SYSTEM_PROMPT,
  FULL_ANALYSIS_SYSTEM_PROMPT,
} = require('./analysis-prompts');
const { logger, logError } = require('../utils/logger');

/** 需要扫描的文件扩展名 */
const TARGET_EXTENSIONS = ['.cs', '.unity', '.prefab', '.asset', '.shader', '.cginc', '.hlsl'];

/** 总读取字节数上限（防止向AI发送过多内容） */
const MAX_TOTAL_BYTES = 60000;

/** 单个文件最大字节数 */
const MAX_FILE_BYTES = 15000;

/**
 * 递归扫描目录，收集目标文件信息
 * @param {string} dir - 目录路径
 * @param {string} baseDir - 项目根目录（用于计算相对路径）
 * @returns {Array<{ fullPath: string, relativePath: string, ext: string, size: number }>}
 */
function scanDirectory(dir, baseDir) {
  const results = [];
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      // 跳过常见的非代码目录
      if (entry.isDirectory()) {
        const skipDirs = ['Library', 'Temp', 'Obj', 'Build', 'Builds', 'Logs', '.git', 'node_modules', 'Packages'];
        if (skipDirs.includes(entry.name)) continue;
        results.push(...scanDirectory(fullPath, baseDir));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (TARGET_EXTENSIONS.includes(ext)) {
          results.push({
            fullPath,
            relativePath: path.relative(baseDir, fullPath),
            ext,
            size: fs.statSync(fullPath).size,
          });
        }
      }
    }
  } catch (error) {
    logError(`扫描目录失败: ${dir} — ${error.message}`);
  }
  return results;
}

/**
 * 读取文件内容（限制大小）
 * @param {string} filePath
 * @returns {string}
 */
function readFileContent(filePath, maxBytes = MAX_FILE_BYTES) {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(Math.min(maxBytes, fs.statSync(filePath).size));
    fs.readSync(fd, buffer, 0, buffer.length, 0);
    fs.closeSync(fd);
    let content = buffer.toString('utf-8');
    if (fs.statSync(filePath).size > maxBytes) {
      content += '\n... (文件过大，已截断)';
    }
    return content;
  } catch (error) {
    return `[读取失败: ${error.message}]`;
  }
}

/**
 * 构建发送给AI的分析请求
 * @param {Array} files - 扫描结果
 * @param {string} projectPath - 项目路径
 * @returns {string} 格式化的项目摘要
 */
function buildProjectSummary(files, projectPath) {
  const byExt = {};
  for (const f of files) {
    byExt[f.ext] = (byExt[f.ext] || 0) + 1;
  }

  let summary = `## 项目路径: ${projectPath}\n\n`;
  summary += `### 文件统计\n`;
  summary += `- 总文件数: ${files.length}\n`;
  for (const [ext, count] of Object.entries(byExt)) {
    const labels = {
      '.cs': 'C#脚本',
      '.unity': '场景文件',
      '.prefab': '预制体',
      '.asset': '资源文件',
      '.shader': '着色器',
      '.cginc': '着色器包含',
      '.hlsl': 'HLSL着色器',
    };
    summary += `- ${labels[ext] || ext}: ${count}个\n`;
  }

  // 列出关键脚本文件
  const scripts = files.filter((f) => f.ext === '.cs');
  if (scripts.length > 0) {
    summary += `\n### C#脚本列表\n`;
    scripts.forEach((s) => {
      summary += `- ${s.relativePath} (${(s.size / 1024).toFixed(1)}KB)\n`;
    });
  }

  return summary;
}

/**
 * 分析Unity项目
 * @param {string} projectPath - 项目文件夹路径
 * @param {string} mode - 分析模式: 'test' | 'optimize' | 'full'
 * @returns {Promise<Object>} 分析结果
 */
async function analyzeProject(projectPath, mode = 'full') {
  // 1. 验证路径
  if (!projectPath || typeof projectPath !== 'string') {
    const err = new Error('请提供有效的项目文件夹路径');
    err.statusCode = 400;
    throw err;
  }

  const resolvedPath = path.resolve(projectPath);
  if (!fs.existsSync(resolvedPath)) {
    const err = new Error(`项目文件夹不存在: ${resolvedPath}`);
    err.statusCode = 400;
    throw err;
  }

  const stat = fs.statSync(resolvedPath);
  if (!stat.isDirectory()) {
    const err = new Error('提供的路径不是文件夹，请输入Unity项目的根目录路径');
    err.statusCode = 400;
    throw err;
  }

  logger(`开始分析项目: ${resolvedPath}`);

  // 2. 扫描目录
  const files = scanDirectory(resolvedPath, resolvedPath);
  if (files.length === 0) {
    const err = new Error('未在指定目录中找到Unity项目文件（.cs/.unity/.prefab等），请确认路径是否正确');
    err.statusCode = 400;
    throw err;
  }

  logger(`扫描完成: ${files.length}个文件`);

  // 3. 构建项目摘要
  const summary = buildProjectSummary(files, resolvedPath);

  // 4. 读取关键文件内容（总量控制在MAX_TOTAL_BYTES以内）
  let fileContents = '';
  let totalBytes = 0;
  const keyFiles = files
    .filter((f) => f.ext === '.cs') // 优先读取C#脚本
    .sort((a, b) => b.size - a.size); // 大文件优先（通常更重要）

  for (const file of keyFiles) {
    if (totalBytes >= MAX_TOTAL_BYTES) break;
    const content = readFileContent(file.fullPath);
    fileContents += `\n### ${file.relativePath}\n\`\`\`csharp\n${content}\n\`\`\`\n`;
    totalBytes += Buffer.byteLength(content, 'utf-8');
  }

  logger(`读取文件内容: ${totalBytes}字节`);

  // 5. 根据模式选择System Prompt并构建用户消息
  let systemPrompt;
  let reportType;
  switch (mode) {
    case 'test':
      systemPrompt = TEST_REPORT_SYSTEM_PROMPT;
      reportType = '测试报告';
      break;
    case 'optimize':
      systemPrompt = OPTIMIZATION_SYSTEM_PROMPT;
      reportType = '优化方案';
      break;
    case 'full':
    default:
      systemPrompt = FULL_ANALYSIS_SYSTEM_PROMPT;
      reportType = '综合分析';
      break;
  }

  const userMessage = `请根据以下Unity项目信息生成${reportType}：\n\n${summary}\n\n### 关键脚本内容\n${fileContents}`;

  // 6. 调用AI（使用analysis-prompts中的System Prompt替换默认System Prompt）
  // 直接构建请求，因为需要自定义System Prompt
  const { default: aiServiceModule } = await Promise.resolve().then(() => {
    // 直接使用ai-service中 callAI 的底层逻辑——这里我们使用一种简洁的方式
    return { default: null };
  });

  // 调用AI分析（需要特殊处理：用analysis的prompt替代默认chat prompt）
  const result = await callAIForAnalysis(userMessage, systemPrompt);

  return {
    mode,
    projectPath: resolvedPath,
    summary: {
      totalFiles: files.length,
      scriptCount: files.filter((f) => f.ext === '.cs').length,
      sceneCount: files.filter((f) => f.ext === '.unity').length,
      prefabCount: files.filter((f) => f.ext === '.prefab').length,
    },
    report: result,
    timestamp: new Date().toISOString(),
  };
}

/**
 * 调用AI进行项目分析（使用自定义System Prompt）
 * 复用 ai-service.js 中的 fetch 逻辑但使用 analysis 专用 prompt
 */
async function callAIForAnalysis(userMessage, systemPrompt) {
  const API_KEY = process.env.OPENAI_API_KEY;
  const API_BASE_URL = process.env.OPENAI_API_BASE_URL || 'https://api.openai.com/v1';
  const MODEL = process.env.OPENAI_MODEL || 'deepseek-v4-pro';
  const AI_TIMEOUT = parseInt(process.env.AI_ANALYSIS_TIMEOUT || '150000', 10); // 默认150秒

  const url = `${API_BASE_URL}/chat/completions`;

  logger(`发起项目分析AI请求, 内容长度: ${userMessage.length}字符, 超时: ${AI_TIMEOUT}ms`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.5,
        max_tokens: 4096,
      }),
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

    logger(`项目分析AI响应成功, 内容长度: ${content.length}字符`);
    return content;
  } catch (error) {
    clearTimeout(timeoutId);

    // 超时错误 → 转换为友好的中文提示
    if (error.name === 'AbortError') {
      const timeoutSec = Math.round(AI_TIMEOUT / 1000);
      const timeoutError = new Error(`项目分析AI请求超时（${timeoutSec}秒），请稍后重试`);
      logError(`项目分析AI请求超时: ${AI_TIMEOUT}ms`);
      throw timeoutError;
    }

    logError(`项目分析AI请求失败: ${error.message}`);
    throw error;
  }
}

module.exports = { analyzeProject };
