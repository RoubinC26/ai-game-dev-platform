@echo off
chcp 65001 >nul
title AI游戏开发平台 - 公网隧道
setlocal enabledelayedexpansion

:: =============================================
:: 自动定位 cloudflared.exe
:: =============================================
set "CF_EXE="

:: 1) 先找项目目录下的
if exist "F:\ai-game-dev-platform\cloudflared\cloudflared.exe" (
    set "CF_EXE=F:\ai-game-dev-platform\cloudflared\cloudflared.exe"
)

:: 2) 再找 F:\cloudeflared\
if "%CF_EXE%"=="" (
    if exist "F:\cloudeflared\cloudflared.exe" (
        set "CF_EXE=F:\cloudeflared\cloudflared.exe"
    )
)

:: 3) 尝试 PATH 中的
if "%CF_EXE%"=="" (
    where cloudflared >nul 2>&1
    if !errorlevel! equ 0 set "CF_EXE=cloudflared"
)

if "%CF_EXE%"=="" (
    echo [错误] 找不到 cloudflared.exe
    echo 请下载: https://github.com/cloudflare/cloudflared/releases
    echo 放到项目的 cloudflared\ 目录下
    pause
    exit /b 1
)

echo ==========================================
echo   🎮 AI游戏开发辅助平台 - 公网隧道
echo ==========================================
echo.
echo  cloudflared: %CF_EXE%
echo.

:: =============================================
:: [1/2] 启动 Express 服务
:: =============================================
echo [1/2] 启动 Express 服务 (localhost:3000)...

:: 检查端口是否已被占用
netstat -ano 2>nul | findstr ":3000 " | findstr "LISTENING" >nul
if !errorlevel! equ 0 (
    echo   端口 3000 已在使用中，跳过启动
) else (
    start "AI-Server" /MIN cmd /c "node F:\ai-game-dev-platform\server.js"
    echo   等待服务就绪...
    timeout /t 4 /nobreak >nul
)

:: 再次检查端口
netstat -ano 2>nul | findstr ":3000 " | findstr "LISTENING" >nul
if !errorlevel! neq 0 (
    echo   [警告] 端口 3000 未检测到监听，请确认 server.js 是否正常启动
)

echo.
echo [2/2] 启动 Cloudflare 公网隧道...
echo.
echo ╔════════════════════════════════════════════════╗
echo ║  公网地址将在下方显示（约 5-10 秒后出现）：  ║
echo ║  格式: https://xxx.trycloudflare.com           ║
echo ║  按 Ctrl+C 即可停止隧道                        ║
echo ╚════════════════════════════════════════════════╝
echo.

:: 启动隧道
"%CF_EXE%" tunnel --url http://localhost:3000

pause
