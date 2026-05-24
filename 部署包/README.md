# 弱电智能化方案生成系统

基于 React + Node.js + MySQL 的弱电智能化方案生成管理系统。

## 📋 功能特性

- **设备库管理**：管理各类弱电设备（类型、品牌、参数、价格）
- **系统配置**：配置弱电系统架构（视频监控、门禁系统、网络系统等）
- **方案生成**：根据系统架构自动匹配设备，生成设备清单
- **方案管理**：查看、编辑、导出设备方案（Excel格式）
- **用户权限**：基于RBAC的权限管理系统
- **系统更新**：支持在线更新系统
- **数据库管理**：备份和恢复数据库

## 🛠 技术栈

- **前端**：React 18 + Ant Design 5 + Webpack
- **后端**：Node.js + Express
- **数据库**：MySQL 8.0
- **构建工具**：Webpack
- **进程管理**：PM2

## 🚀 快速开始

### 环境要求

- Node.js >= 16.x
- MySQL >= 8.0
- NPM >= 8.x

### 安装步骤

#### 方式一：使用部署包（推荐）

1. 下载最新的部署包
2. 解压并上传到服务器
3. 执行安装脚本：
   ```bash
   chmod +x start.sh
   ./start.sh
   ```

#### 方式二：从源码部署

1. **克隆项目**
   ```bash
   git clone https://github.com/yourusername/weak-electricity-system.git
   cd weak-electricity-system
   ```

2. **安装数据库**
   - 创建MySQL数据库
   - 导入SQL文件

3. **配置数据库连接**
   ```bash
   cp server/config/db.example.js server/config/db.js
   # 编辑 db.js 填入数据库信息
   ```

4. **安装后端依赖**
   ```bash
   cd server
   npm install
   ```

5. **安装前端依赖并构建**
   ```bash
   cd ../web
   npm install
   npm run build
   ```

6. **启动服务**
   ```bash
   cd ../server
   npm install -g pm2
   pm2 start app.js --name weak-electricity
   ```

7. **访问系统**
   打开浏览器访问：`http://your-domain:3000`

## 📖 使用指南

### 1. 系统初始化
首次访问系统会进入安装向导，配置管理员账号。

### 2. 资料录入
在"资料录入"模块添加：
- 设备类型（如：摄像机、交换机、门禁控制器等）
- 品牌（如：海康威视、大华、宇视等）
- 设备信息（名称、类型、品牌、参数、价格）

### 3. 系统配置
在"系统配置"模块：
- 添加系统板块（如：视频监控系统）
- 配置系统架构层级（如：前端设备→传输网络→存储设备→显示设备）
- 关联各层级的设备类型

### 4. 方案生成
在"方案生成"模块：
- 选择系统板块
- 根据架构选择需要的设备
- 设置设备数量
- 保存到方案清单

### 5. 导出方案
在"方案清单"模块：
- 查看生成的方案
- 导出为Excel格式

## 🔐 默认账号

- 用户名：`admin`
- 密码：`admin123`

⚠️ 首次登录后请立即修改密码！

## 📁 项目结构

```
weak-electricity-system/
├── server/                 # 后端服务
│   ├── config/            # 配置文件
│   ├── routes/            # 路由
│   ├── scripts/           # 工具脚本
│   ├── app.js            # 主入口
│   └── package.json
├── web/                   # 前端应用
│   ├── src/              # 源代码
│   │   ├── modules/     # 功能模块
│   │   ├── services/    # API服务
│   │   └── App.js       # 主组件
│   ├── dist/            # 构建输出
│   └── package.json
├── 部署包/              # 完整部署包
└── README.md
```

## 🔧 配置说明

### 环境变量

可以在 `.env` 文件中配置：

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=weak_electricity
```

### 在线更新

系统支持在线更新功能：

1. 进入"系统更新"模块
2. 上传更新包（ZIP格式）
3. 系统自动解压并应用更新
4. 重启服务完成更新

## 📝 API 接口

### 设备管理
- `GET /api/devices` - 获取设备列表
- `POST /api/devices` - 添加设备
- `PUT /api/devices/:id` - 更新设备
- `DELETE /api/devices/:id` - 删除设备

### 方案管理
- `GET /api/device-lists` - 获取方案清单
- `POST /api/device-lists` - 创建方案
- `DELETE /api/device-lists/:id` - 删除方案

### 系统配置
- `GET /api/systems` - 获取系统列表
- `POST /api/systems` - 创建系统

### 用户管理
- `POST /api/auth/login` - 用户登录
- `GET /api/users` - 获取用户列表
- `POST /api/users` - 创建用户

## 🎨 界面预览

系统采用 Ant Design 5 设计，提供现代化的管理界面。

## 📄 许可证

MIT License

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

## 📧 联系方式

如有问题，请提交 Issue。
