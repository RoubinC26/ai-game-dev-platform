/**
 * project-store.js — 项目数据存储模块
 * 使用内存数组存储项目信息，服务重启后数据清空
 */

const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

/** @type {Array<Object>} 项目数组 */
const projects = [];

/**
 * 创建新项目
 * @param {Object} data - 项目数据 { name, description, genre }
 * @param {string|null} userId - 所属用户ID（可选）
 * @returns {Object} 新创建的项目对象
 */
function createProject(data, userId = null) {
  const project = {
    id: uuidv4(),
    name: data.name,
    description: data.description || '',
    genre: data.genre || 'other', // 游戏类型: 2D/3D/other
    userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  projects.unshift(project);
  logger(`项目已创建: ${project.id} - ${project.name}`);
  return project;
}

/**
 * 获取所有项目列表
 * @param {string|null} userId - 可选，按用户过滤
 * @returns {Array<Object>}
 */
function getAllProjects(userId = null) {
  let filtered = projects;
  if (userId) {
    filtered = projects.filter((p) => p.userId === userId);
  }
  return [...filtered];
}

/**
 * 根据ID查找项目
 * @param {string} id - 项目ID
 * @returns {Object|undefined}
 */
function getProjectById(id) {
  return projects.find((p) => p.id === id);
}

/**
 * 更新项目信息
 * @param {string} id - 项目ID
 * @param {Object} data - 要更新的字段
 * @returns {Object|null} 更新后的项目对象
 */
function updateProject(id, data) {
  const project = projects.find((p) => p.id === id);
  if (!project) return null;

  const allowedFields = ['name', 'description', 'genre'];
  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      project[field] = data[field];
    }
  }
  project.updatedAt = new Date().toISOString();
  logger(`项目已更新: ${id}`);
  return project;
}

/**
 * 删除指定项目
 * @param {string} id - 项目ID
 * @returns {boolean} 是否删除成功
 */
function deleteProject(id) {
  const index = projects.findIndex((p) => p.id === id);
  if (index === -1) return false;
  projects.splice(index, 1);
  logger(`项目已删除: ${id}`);
  return true;
}

module.exports = {
  createProject,
  getAllProjects,
  getProjectById,
  updateProject,
  deleteProject,
};
