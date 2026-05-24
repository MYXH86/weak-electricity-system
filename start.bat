@echo off
chcp 65001 >nul
echo =========================================
echo   弱电智能化方案系统
echo =========================================
echo.

REM 检查Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到Node.js，请先安装Node.js 14+
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
echo [OK] Node.js %NODE_VER%

REM 检查npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未找到npm
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm --version') do set NPM_VER=%%i
echo [OK] npm %NPM_VER%
echo.

echo =========================================
echo   选择启动方式
echo =========================================
echo 1. 仅启动后端 API 服务
echo 2. 仅启动前端 Web 应用
echo 3. 启动后端 + 前端（推荐）
echo 4. 初始化数据库
echo 5. 退出
echo =========================================
set /p choice=请选择 [1-5]: 

if "%choice%"=="1" goto start_backend
if "%choice%"=="2" goto start_frontend
if "%choice%"=="3" goto start_all
if "%choice%"=="4" goto init_db
if "%choice%"=="5" goto end
goto invalid

:start_backend
echo.
echo [启动] 后端服务...
cd server
if not exist "node_modules" (
    echo [安装] 正在安装依赖...
    npm install
)
npm start
goto end

:start_frontend
echo.
echo [启动] 前端应用...
cd web
if not exist "node_modules" (
    echo [安装] 正在安装依赖...
    npm install
)
npm start
goto end

:start_all
echo.
echo [启动] 完整服务...

echo.
echo [1/2] 启动后端服务...
cd server
if not exist "node_modules" (
    echo [安装] 正在安装后端依赖...
    npm install
)
start "WeakElectricity-Backend" cmd /k "npm start"
timeout /t 3 >nul
echo [OK] 后端服务已启动

echo.
echo [2/2] 启动前端应用...
cd ..\web
if not exist "node_modules" (
    echo [安装] 正在安装前端依赖...
    npm install
)
start "WeakElectricity-Frontend" cmd /k "npm start"

echo.
echo =========================================
echo   [OK] 服务启动成功！
echo =========================================
echo   后端 API: http://localhost:3001
echo   前端 Web: http://localhost:3000
echo =========================================
echo.
echo   请查看新打开的窗口
pause
goto end

:init_db
echo.
echo [初始化] 数据库...
cd server
if not exist "node_modules" (
    echo [安装] 正在安装依赖...
    npm install
)
node scripts/init-db.js
pause
goto end

:invalid
echo.
echo [错误] 无效的选择
pause
goto end

:end
