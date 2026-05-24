const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const fileUpload = require('express-fileupload');
const install = require('./install');
const installRouter = require('./routes/install');
const deviceTypesRouter = require('./routes/deviceTypes');
const brandsRouter = require('./routes/brands');
const devicesRouter = require('./routes/devices');
const systemsRouter = require('./routes/systems');
const deviceListsRouter = require('./routes/deviceLists');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const rolesRouter = require('./routes/roles');
const permissionsRouter = require('./routes/permissions');
const databaseRouter = require('./routes/database');
const updateRouter = require('./routes/update');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(fileUpload({
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB限制
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

// 安装相关路由 - 总是可用
app.use('/api/install', installRouter);

// 认证路由 - 总是可用
app.use('/api/auth', authRouter);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running', installed: install.checkInstalled() });
});

app.get('/api/install/status', (req, res) => {
  res.json({
    installed: install.checkInstalled(),
    nodeVersion: install.checkNodeVersion(),
    dependencies: install.checkDependencies()
  });
});

// 业务路由 - 总是挂载，但内部检查安装状态
app.use('/api/device-types', deviceTypesRouter);
app.use('/api/brands', brandsRouter);
app.use('/api/devices', devicesRouter);
app.use('/api/systems', systemsRouter);
app.use('/api/device-lists', deviceListsRouter);

// 用户管理路由
app.use('/api/users', usersRouter);
app.use('/api/roles', rolesRouter);
app.use('/api/permissions', permissionsRouter);
app.use('/api/database', databaseRouter);

// 系统更新路由
app.use('/api/update', updateRouter);

// 静态文件服务
app.use(express.static(path.join(__dirname, '../web/dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../web/dist/index.html'));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
  if (!install.checkInstalled()) {
    console.log('\n========================================');
    console.log('  系统未安装，请访问 http://localhost:' + PORT + ' 进行安装');
    console.log('========================================\n');
  }
});
