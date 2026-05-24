# 弱电智能化方案系统 - 安装部署指南

## 📋 系统要求

- **Node.js**: 14.0 或更高版本
- **MySQL**: 8.0 或更高版本
- **内存**: 至少 2GB RAM
- **磁盘空间**: 至少 1GB 可用空间

## 🚀 快速开始（只需 3 步）

### 1. 准备文件

将以下文件复制到服务器：

```
弱电智能化方案系统/
├── server/              # 后端服务
│   ├── app.js
│   ├── package.json
│   ├── config/
│   └── routes/
└── web/                # 前端应用
    └── dist/          # 编译后的文件
```

### 2. 安装依赖并启动

```bash
# 进入服务器目录
cd server

# 安装依赖
npm install

# 启动服务
npm start
```

### 3. 访问安装向导

打开浏览器访问：`http://服务器IP:3001`

按照安装向导提示完成配置！

---

## 📖 详细安装步骤

### 第一步：服务器准备

#### 1.1 安装 Node.js

**Ubuntu/Debian**:
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**CentOS/RHEL**:
```bash
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

**macOS**:
```bash
brew install node@18
```

**Windows**:
从 [Node.js 官网](https://nodejs.org/) 下载安装包

#### 1.2 安装 MySQL

**Ubuntu/Debian**:
```bash
sudo apt-get install mysql-server
sudo mysql_secure_installation
```

**CentOS/RHEL**:
```bash
sudo yum install mysql-server
sudo systemctl start mysqld
```

**macOS**:
```bash
brew install mysql
brew services start mysql
```

#### 1.3 配置 MySQL

```bash
# 登录 MySQL
mysql -u root -p

# 创建数据库用户（可选）
CREATE USER 'weak_electricity'@'localhost' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON *.* TO 'weak_electricity'@'localhost';
FLUSH PRIVILEGES;

EXIT;
```

### 第二步：部署应用

#### 2.1 上传文件

使用 SFTP 或 SCP 上传文件到服务器：

```bash
# 本地终端执行
scp -r 弱电智能化方案系统 user@your-server:/opt/
```

或者使用 FileZilla、WinSCP 等工具上传。

#### 2.2 安装后端依赖

```bash
# 进入项目目录
cd /opt/弱电智能化方案系统/server

# 安装依赖
npm install
```

#### 2.3 使用 PM2 管理进程（推荐）

```bash
# 全局安装 PM2
npm install -g pm2

# 启动服务
pm2 start app.js --name weak-electricity

# 设置开机自启
pm2 save
pm2 startup

# 查看状态
pm2 status

# 查看日志
pm2 logs weak-electricity
```

#### 2.4 配置防火墙

**Ubuntu (UFW)**:
```bash
sudo ufw allow 3001/tcp
```

**CentOS (firewalld)**:
```bash
sudo firewall-cmd --permanent --add-port=3001/tcp
sudo firewall-cmd --reload
```

**云服务器**:
需要在云服务商控制台安全组中开放 3001 端口。

### 第三步：通过网页安装

1. 打开浏览器访问：`http://服务器IP:3001`

2. 系统会自动进入安装向导

3. 按照向导步骤完成安装：
   - **环境检查**: 系统会自动检查 Node.js 和依赖状态
   - **数据库配置**: 输入数据库连接信息
   - **安装系统**: 点击开始安装按钮
   - **完成**: 自动跳转到主界面

---

## 🔧 配置说明

### 环境变量

可以通过环境变量覆盖默认配置：

```bash
# 端口
export PORT=8080

# 数据库配置
export DB_HOST=localhost
export DB_PORT=3306
export DB_USER=root
export DB_PASSWORD=your_password
export DB_NAME=弱电智能化方案系统
```

### 配置文件

安装完成后，数据库配置会保存在：
`server/config/database.js`

### 数据备份

```bash
# 备份数据库
mysqldump -u root -p 弱电智能化方案系统 > backup_$(date +%Y%m%d).sql

# 恢复数据库
mysql -u root -p 弱电智能化方案系统 < backup_20240101.sql
```

---

## 🐳 Docker 部署（可选）

### 使用 Docker Compose

创建 `docker-compose.yml`:

```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8.0
    container_name: weak-electricity-mysql
    environment:
      MYSQL_ROOT_PASSWORD: root123456
      MYSQL_DATABASE: 弱电智能化方案系统
      TZ: Asia/Shanghai
    ports:
      - "3306:3306"
    volumes:
      - mysql-data:/var/lib/mysql
    restart: unless-stopped

  app:
    build: .
    container_name: weak-electricity-app
    ports:
      - "3001:3001"
    depends_on:
      - mysql
    environment:
      DB_HOST: mysql
      DB_PORT: 3306
      DB_USER: root
      DB_PASSWORD: root123456
      DB_NAME: 弱电智能化方案系统
    volumes:
      - ./server/config:/app/config
    restart: unless-stopped

volumes:
  mysql-data:
```

创建 `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY server/package*.json ./
RUN npm install --production

COPY server/ ./

EXPOSE 3001

CMD ["node", "app.js"]
```

启动服务：

```bash
docker-compose up -d
```

---

## 📊 常用命令

### 后端服务管理

```bash
# 开发模式
cd server
npm run dev

# 生产模式
cd server
npm start

# PM2 管理
pm2 start app.js --name weak-electricity
pm2 stop weak-electricity
pm2 restart weak-electricity
pm2 delete weak-electricity
pm2 logs weak-electricity
pm2 status
```

### 数据库管理

```bash
# 登录 MySQL
mysql -u root -p

# 查看数据库
SHOW DATABASES;

# 选择数据库
USE 弱电智能化方案系统;

# 查看表
SHOW TABLES;

# 备份数据库
mysqldump -u root -p 弱电智能化方案系统 > backup.sql

# 恢复数据库
mysql -u root -p 弱电智能化方案系统 < backup.sql
```

### 前端开发

```bash
cd web
npm install
npm start        # 开发模式
npm run build    # 构建生产版本
```

---

## 🚩 重新安装

如需重新安装系统：

```bash
# 1. 删除安装标记文件
rm server/.installed

# 2. 删除数据库（可选）
mysql -u root -p -e "DROP DATABASE \`弱电智能化方案系统\`;"

# 3. 重启服务
pm2 restart weak-electricity

# 4. 重新访问安装向导
http://服务器IP:3001
```

---

## ❓ 常见问题

### Q1: 端口被占用

```bash
# 查看端口占用
lsof -i :3001
# 或
netstat -tulpn | grep 3001

# 结束进程
kill -9 <PID>
```

### Q2: 数据库连接失败

- 确认 MySQL 服务正在运行
- 检查用户名密码是否正确
- 确认数据库是否存在
- 检查防火墙设置

### Q3: npm install 很慢

使用国内镜像：

```bash
npm config set registry https://registry.npmmirror.com
```

### Q4: 无法访问网页

- 检查服务是否启动：`pm2 status`
- 检查防火墙是否开放端口
- 检查云服务器安全组
- 查看日志：`pm2 logs`

### Q5: 前端显示空白

清除浏览器缓存或使用无痕模式访问。

---

## 🔐 安全建议

1. **修改数据库默认密码**
2. **配置防火墙**，只开放必要端口
3. **使用 HTTPS**，配置 SSL 证书
4. **定期备份数据库**
5. **保持依赖包更新**
6. **限制数据库用户权限**

---

## 📞 技术支持

如遇到问题：

1. 查看日志：`pm2 logs weak-electricity`
2. 检查系统状态：访问 `/api/health`
3. 查看数据库：检查 MySQL 连接和表结构

---

## ✅ 部署检查清单

部署完成后请确认：

- [ ] Node.js 版本 >= 14
- [ ] MySQL 服务正常运行
- [ ] 后端服务已启动（端口 3001）
- [ ] 防火墙已开放 3001 端口
- [ ] 云服务器安全组已配置
- [ ] 数据库已创建并初始化
- [ ] 可以通过浏览器访问系统
- [ ] 已配置数据自动备份

---

## 📝 更新日志

### v2.0 (当前)
- ✅ 新增 MySQL 数据库支持
- ✅ 新增安装向导界面
- ✅ 简化部署流程
- ✅ 数据持久化存储

### v1.0
- 初始版本
- localStorage 存储

---

**祝您使用愉快！** 🎉
