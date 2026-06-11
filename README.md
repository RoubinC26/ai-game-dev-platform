# 🎮 AI 游戏开发辅助平台

基于 AI 大模型的游戏开发辅助 Web 平台，为游戏开发学习者和独立开发者提供智能问答、代码自动生成、开发记录管理等一站式服务。

## 功能模块

| 模块 | 说明 |
|------|------|
| 💬 **AI 对话问答** | 多轮对话，覆盖 Unity 开发、C# 脚本、2D/3D 游戏逻辑等主题 |
| ⚡ **AI 代码生成** | 根据需求描述自动生成 Unity C# 脚本代码 |
| 📋 **历史记录** | 对话自动保存、历史查看、继续对话、删除管理 |
| 📁 **项目管理** | 游戏项目信息的创建、编辑、删除管理 |

## 技术栈

**前端：** HTML5 + CSS3 + Vanilla JavaScript (ES6+)  
**后端：** Node.js ≥ 18.x + Express  
**AI 接口：** OpenAI API / 兼容接口  
**存储：** 服务端内存（重启后数据清空）

> 前端不使用任何框架或 UI 库，全部采用原生技术实现。

## 快速开始

### 1. 环境要求

- Node.js ≥ 18.x
- npm ≥ 9.x

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

编辑项目根目录下的 `.env` 文件：

```env
PORT=3000
OPENAI_API_KEY=your-api-key-here
OPENAI_API_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o
```

### 4. 启动服务

```bash
node server.js
```

服务启动后访问 **http://localhost:3000**

## API 接口

所有接口前缀 `/api`，统一返回格式：

```json
{ "success": true, "data": {...} }
{ "success": false, "error": { "message": "..." } }
```

### 对话 (Chat)

| 方法 | 路径 | 说明 | 限流 |
|------|------|------|------|
| POST | `/api/chat/send` | 发送对话消息 | 20 次/分 |

请求体：
```json
{ "message": "Unity中如何实现角色移动？", "conversationId": "可选，继续已有对话" }
```

### 代码生成 (Code)

| 方法 | 路径 | 说明 | 限流 |
|------|------|------|------|
| POST | `/api/code/generate` | 生成游戏代码 | 20 次/分 |

请求体：
```json
{ "requirement": "实现一个2D平台跳跃的玩家控制脚本..." }
```

### 历史记录 (History)

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/history` | 获取对话历史列表（摘要） |
| GET | `/api/history/:id` | 获取单条对话完整详情 |
| DELETE | `/api/history/:id` | 删除指定对话记录 |

### 项目管理 (Projects)

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/projects` | 获取所有项目列表 |
| POST | `/api/projects` | 创建新项目 |
| PUT | `/api/projects/:id` | 更新项目信息 |
| DELETE | `/api/projects/:id` | 删除项目 |

## 项目结构

```
ai-game-dev-platform/
├── .env                          # 环境变量（API Key）
├── package.json
├── server.js                     # Express 服务入口
├── public/                       # 前端静态资源
│   ├── index.html                # 主页面
│   ├── css/                      # 样式文件
│   │   ├── global.css            # 全局样式 + CSS 变量
│   │   ├── layout.css            # 页面布局
│   │   ├── chat.css              # 对话模块
│   │   ├── code-gen.css          # 代码生成模块
│   │   ├── history.css           # 历史记录模块
│   │   └── project.css           # 项目管理模块
│   └── js/                       # 脚本文件
│       ├── app.js                # 应用入口
│       ├── router.js             # 前端路由/Tab切换
│       ├── api.js                # API 请求封装
│       ├── chat.js               # 对话模块逻辑
│       ├── code-gen.js           # 代码生成模块逻辑
│       ├── history.js            # 历史记录模块逻辑
│       ├── project.js            # 项目管理模块逻辑
│       └── utils.js              # 工具函数
├── src/                          # 后端源码
│   ├── routes/                   # 路由模块
│   │   ├── chat.js               # /api/chat/*
│   │   ├── code-gen.js           # /api/code/*
│   │   ├── history.js            # /api/history/*
│   │   └── project.js            # /api/projects/*
│   ├── services/                 # 业务逻辑层
│   │   ├── ai-service.js         # AI 接口调用
│   │   ├── chat-service.js       # 对话业务逻辑
│   │   └── code-service.js       # 代码生成业务逻辑
│   ├── store/                    # 数据存储层
│   │   ├── chat-store.js         # 对话数据（内存）
│   │   └── project-store.js      # 项目数据（内存）
│   ├── middleware/               # 中间件
│   │   ├── error-handler.js      # 全局错误处理
│   │   ├── rate-limiter.js       # 请求限流
│   │   └── validator.js          # 参数校验
│   └── utils/
│       └── logger.js             # 日志工具
└── docs/
    └── PROJECT_DEVELOPMENT_PLAN.md  # 开发计划文档
```

## 特性

- ✅ 多轮 AI 对话（上下文保持）
- ✅ 代码块高亮 + 一键复制
- ✅ 对话历史自动保存与回溯
- ✅ 可配置请求超时（常规 30 秒、分析 120 秒）+ 自动重试（最多 2 次）
- ✅ API 请求限流保护（AI 端点 20 次/分钟，通用端点 60 次/分钟）
- ✅ XSS 防护（输入转义）
- ✅ 响应式布局（桌面端 1280×720+）
- ✅ 统一错误处理与友好中文提示

## 开发文档

详见 [PROJECT_DEVELOPMENT_PLAN.md](docs/PROJECT_DEVELOPMENT_PLAN.md)
