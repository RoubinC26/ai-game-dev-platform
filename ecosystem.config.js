/**
 * PM2 Ecosystem 配置文件
 * AI游戏开发辅助平台
 */
module.exports = {
  apps: [
    {
      name: 'ai-game-dev-platform',
      script: 'server.js',
      cwd: __dirname,
      // 自动重启配置
      autorestart: true,
      max_restarts: 10,
      restart_delay: 1000,
      // 日志
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      // 环境变量
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
