#!/bin/bash

# 弱电智能化方案系统 - 快速启动脚本

echo "========================================="
echo "  弱电智能化方案系统"
echo "========================================="
echo ""

# 检查Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js 14+"
    exit 1
fi

echo "✅ Node.js 版本: $(node -v)"

# 检查npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装"
    exit 1
fi

echo "✅ npm 版本: $(npm -v)"

# 检查MySQL
if ! command -v mysql &> /dev/null; then
    echo "⚠️  未检测到 MySQL 命令行工具"
    echo "   请确保 MySQL 服务已启动"
else
    echo "✅ MySQL 已安装"
fi

echo ""
echo "========================================="
echo "  选择启动方式"
echo "========================================="
echo "1. 仅启动后端 API 服务"
echo "2. 仅启动前端 Web 应用"
echo "3. 启动后端 + 前端（推荐）"
echo "4. 初始化数据库"
echo "5. 退出"
echo "========================================="
read -p "请选择 [1-5]: " choice

case $choice in
    1)
        echo ""
        echo "🚀 正在启动后端服务..."
        cd server
        if [ ! -d "node_modules" ]; then
            echo "📦 首次运行，正在安装依赖..."
            npm install
        fi
        npm start
        ;;

    2)
        echo ""
        echo "🚀 正在启动前端应用..."
        cd web
        if [ ! -d "node_modules" ]; then
            echo "📦 首次运行，正在安装依赖..."
            npm install
        fi
        npm start
        ;;

    3)
        echo ""
        echo "🚀 正在启动完整服务..."

        # 启动后端
        echo ""
        echo "[1/2] 启动后端服务..."
        cd server
        if [ ! -d "node_modules" ]; then
            echo "📦 正在安装后端依赖..."
            npm install
        fi
        npm start &
        BACKEND_PID=$!

        # 等待后端启动
        sleep 3
        echo "✅ 后端服务已启动 (PID: $BACKEND_PID)"

        # 启动前端
        echo ""
        echo "[2/2] 启动前端应用..."
        cd ../web
        if [ ! -d "node_modules" ]; then
            echo "📦 正在安装前端依赖..."
            npm install
        fi
        npm start &
        FRONTEND_PID=$!

        echo ""
        echo "========================================="
        echo "  ✅ 服务启动成功！"
        echo "========================================="
        echo "  后端 API: http://localhost:3001"
        echo "  前端 Web: http://localhost:3000"
        echo "========================================="
        echo ""
        echo "  按 Ctrl+C 停止服务"
        echo ""

        # 等待用户中断
        wait $BACKEND_PID $FRONTEND_PID
        ;;

    4)
        echo ""
        echo "🗄️  正在初始化数据库..."
        cd server
        if [ ! -d "node_modules" ]; then
            echo "📦 正在安装依赖..."
            npm install
        fi
        node scripts/init-db.js
        ;;

    5)
        echo ""
        echo "👋 再见！"
        exit 0
        ;;

    *)
        echo ""
        echo "❌ 无效的选择"
        exit 1
        ;;
esac
