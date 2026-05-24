#!/bin/bash
# 弱电智能化方案系统 - 一键自动更新脚本
# 使用方法: bash auto-update.sh

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}============================================${NC}"
echo -e "${BLUE}   弱电智能化方案系统 - 自动更新${NC}"
echo -e "${BLUE}============================================${NC}"
echo ""

# 检查部署包位置
DEPLOY_DIR=${1:-"./deployment-package"}

if [ ! -d "$DEPLOY_DIR" ]; then
    echo -e "${RED}错误: 部署包目录不存在: $DEPLOY_DIR${NC}"
    echo "请指定部署包目录: bash auto-update.sh /path/to/deployment-package"
    exit 1
fi

echo -e "${YELLOW}使用部署包目录: $DEPLOY_DIR${NC}"

# 检测当前目录
CURRENT_DIR=$(pwd)
if [ ! -d "server" ] || [ ! -d "web" ]; then
    echo -e "${RED}错误: 请在项目根目录运行此脚本${NC}"
    exit 1
fi

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups/update_$DATE"

echo ""
echo -e "${GREEN}步骤 1/6: 创建备份...${NC}"
mkdir -p "$BACKUP_DIR"
cp -a server/config/database.js "$BACKUP_DIR/" 2>/dev/null || true
cp -a server/.installed "$BACKUP_DIR/" 2>/dev/null || true
echo -e "${GREEN}✓ 备份完成: $BACKUP_DIR${NC}"

echo ""
echo -e "${GREEN}步骤 2/6: 停止服务...${NC}"
pm2 stop all || true
sleep 2

echo ""
echo -e "${GREEN}步骤 3/6: 更新前端文件...${NC}"
if [ -d "$DEPLOY_DIR/dist" ]; then
    rm -rf web/dist/*
    cp -r "$DEPLOY_DIR/dist"/* web/dist/
    echo -e "${GREEN}✓ 前端更新完成${NC}"
else
    echo -e "${YELLOW}⚠️  找不到前端目录，跳过${NC}"
fi

echo ""
echo -e "${GREEN}步骤 4/6: 更新后端文件...${NC}"
if [ -d "$DEPLOY_DIR/server/routes" ]; then
    cp -r "$DEPLOY_DIR/server/routes"/* server/routes/
    echo -e "${GREEN}✓ 路由文件更新完成${NC}"
fi

if [ -d "$DEPLOY_DIR/server/scripts" ]; then
    cp -r "$DEPLOY_DIR/server/scripts"/* server/scripts/
    echo -e "${GREEN}✓ 脚本文件更新完成${NC}"
fi

if [ -f "$DEPLOY_DIR/server/app.js" ]; then
    cp "$DEPLOY_DIR/server/app.js" server/
    echo -e "${GREEN}✓ 主应用文件更新完成${NC}"
fi

echo ""
echo -e "${GREEN}步骤 5/6: 恢复配置...${NC}"
if [ -f "$BACKUP_DIR/database.js" ]; then
    cp "$BACKUP_DIR/database.js" server/config/
    echo -e "${GREEN}✓ 数据库配置已恢复${NC}"
fi

echo ""
echo -e "${GREEN}步骤 6/6: 重启服务...${NC}"
pm2 restart all || pm2 start server/app.js --name "weak-electricity"
sleep 3

echo ""
echo -e "${BLUE}============================================${NC}"
echo -e "${GREEN}✓ 更新完成！${NC}"
echo -e "${BLUE}============================================${NC}"
echo ""
echo "服务状态:"
pm2 status
echo ""
echo "后续步骤:"
echo "1. 检查服务是否正常运行"
echo "2. 运行数据库诊断: cd server && node scripts/diagnose-db.js"
echo "3. 查看日志: pm2 logs"
echo ""

