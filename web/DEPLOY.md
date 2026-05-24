# Web 端部署指南

## 快速部署步骤

### 1. 构建生产版本

```bash
cd web
npm run build
```

构建完成后，会在 `web/dist` 目录下生成静态文件。

### 2. 部署到服务器

#### 方式一：Nginx（推荐）

1. 将 `web/dist` 目录下的所有文件上传到服务器的 `/var/www/app/` 目录

2. 配置 Nginx：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或IP

    root /var/www/app/dist;
    index index.html;

    # 处理SPA路由
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
}
```

3. 重启 Nginx：
```bash
sudo nginx -t
sudo systemctl restart nginx
```

#### 方式二：Apache

创建 `.htaccess` 文件在 `web/dist` 目录下：

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

#### 方式三：Node.js 服务器（PM2）

```bash
# 安装 PM2
npm install -g pm2

# 启动静态服务器
pm2 serve /path/to/web/dist 3000 --name "weak-current-app"
```

### 3. HTTPS 配置（推荐）

使用 Let's Encrypt 免费证书：

```bash
sudo certbot --nginx -d your-domain.com
```

## 目录结构

```
web/
├── dist/                    # 生产构建输出
│   ├── index.html
│   ├── bundle.js
│   └── static/
│       ├── css/
│       └── js/
├── public/                  # 静态资源
├── src/                     # 源代码
└── package.json
```

## 注意事项

### 1. 数据存储
- Web 端使用浏览器 localStorage 存储数据
- 不同用户使用同一浏览器会共享数据
- 如需多用户支持，需要后端 API

### 2. 跨域问题
- 如果需要调用后端 API，需要配置 CORS
- 或使用 Nginx 反向代理

### 3. 浏览器兼容
- 需要现代浏览器（Chrome、Firefox、Safari、Edge）
- 不支持 IE11

### 4. 性能优化
- 构建时已自动压缩
- 建议开启 gzip
- 静态资源设置长期缓存

## 多用户支持（可选）

如需支持多用户，需要添加后端服务：

1. 添加 Node.js/Express 后端
2. 添加 MongoDB/MySQL 数据库
3. 实现用户认证（JWT）
4. 将 localStorage 改为 API 调用

## 快速部署脚本

创建 `deploy.sh`：

```bash
#!/bin/bash

# 构建
cd web
npm run build

# 上传到服务器（使用 scp）
scp -r dist/* user@your-server:/var/www/app/

echo "部署完成！"
```
