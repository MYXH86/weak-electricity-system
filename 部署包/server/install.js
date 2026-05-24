const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { exec } = require('child_process');
const bcrypt = require('bcrypt');

const INSTALL_LOCK_FILE = path.join(__dirname, '.installed');
const TEMP_DB_CONFIG = path.join(__dirname, 'config', 'database.temp.js');
const FINAL_DB_CONFIG = path.join(__dirname, 'config', 'database.js');

// 检查是否已安装
const checkInstalled = () => fs.existsSync(INSTALL_LOCK_FILE);

// 写入安装完成标记
const writeInstalledMark = () => {
  fs.writeFileSync(INSTALL_LOCK_FILE, new Date().toISOString());
};

// 测试数据库连接
const testDBConnection = async (config) => {
  try {
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      multipleStatements: true
    });
    await connection.ping();
    await connection.end();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 创建数据库
const createDatabase = async (config) => {
  try {
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      multipleStatements: true
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await connection.end();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 初始化数据库表
const initDatabaseTables = async (config) => {
  try {
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      database: config.database,
      multipleStatements: true
    });

    const sql = `
-- 设备类型表
CREATE TABLE IF NOT EXISTS device_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 品牌表
CREATE TABLE IF NOT EXISTS brands (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 设备资料表
CREATE TABLE IF NOT EXISTS devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type_id INT NOT NULL,
  brand_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  specs TEXT,
  accessories TEXT,
  price DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (type_id) REFERENCES device_types(id) ON DELETE CASCADE,
  FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 系统板块表
CREATE TABLE IF NOT EXISTS systems (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  icon VARCHAR(50) DEFAULT 'project',
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 系统架构层级表
CREATE TABLE IF NOT EXISTS system_architecture (
  id INT AUTO_INCREMENT PRIMARY KEY,
  system_id INT NOT NULL,
  layer VARCHAR(200) NOT NULL,
  description TEXT,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (system_id) REFERENCES systems(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 架构层级关联的设备类型表
CREATE TABLE IF NOT EXISTS architecture_devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  architecture_id INT NOT NULL,
  device_type_id INT NOT NULL,
  FOREIGN KEY (architecture_id) REFERENCES system_architecture(id) ON DELETE CASCADE,
  FOREIGN KEY (device_type_id) REFERENCES device_types(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 设备清单表
CREATE TABLE IF NOT EXISTS device_lists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  system_id INT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (system_id) REFERENCES systems(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 清单设备详情表
CREATE TABLE IF NOT EXISTS list_devices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  list_id INT NOT NULL,
  device_id INT NOT NULL,
  quantity INT DEFAULT 1,
  notes TEXT,
  FOREIGN KEY (list_id) REFERENCES device_lists(id) ON DELETE CASCADE,
  FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 权限表
CREATE TABLE IF NOT EXISTS permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  module VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 角色表
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 角色权限关联表
CREATE TABLE IF NOT EXISTS role_permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role_id INT NOT NULL,
  permission_id INT NOT NULL,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
  UNIQUE KEY unique_role_permission (role_id, permission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  real_name VARCHAR(100),
  email VARCHAR(200),
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 用户角色关联表
CREATE TABLE IF NOT EXISTS user_roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  role_id INT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_role (user_id, role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

    await connection.query(sql);
    await connection.end();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 插入默认数据
const insertDefaultData = async (config, adminConfig = null) => {
  try {
    const connection = await mysql.createConnection({
      host: config.host,
      user: config.user,
      password: config.password,
      port: config.port,
      database: config.database,
      multipleStatements: true
    });

    const deviceTypes = ['摄像机', '交换机', '服务器', '显示器', '扬声器', '功放', '麦克风', '路由器', '防火墙', '存储设备', 'OLT', 'ONU', '分光器', '光纤跳线', '光纤收发器', '光缆', '尾纤', '光纤盒'];
    const brands = ['海康威视', '大华', '宇视', '华为', '华三', '思科', '锐捷', '烽火', '中兴', '诺基亚'];

    for (const type of deviceTypes) {
      await connection.query('INSERT IGNORE INTO device_types (name) VALUES (?)', [type]);
    }

    for (const brand of brands) {
      await connection.query('INSERT IGNORE INTO brands (name) VALUES (?)', [brand]);
    }

    // 插入默认权限
    const permissions = [
      { name: '查看资料录入', code: 'data_entry:view', module: 'data_entry' },
      { name: '编辑资料录入', code: 'data_entry:edit', module: 'data_entry' },
      { name: '查看方案生成', code: 'plan_generate:view', module: 'plan_generate' },
      { name: '编辑方案生成', code: 'plan_generate:edit', module: 'plan_generate' },
      { name: '查看方案清单', code: 'plan_list:view', module: 'plan_list' },
      { name: '编辑方案清单', code: 'plan_list:edit', module: 'plan_list' },
      { name: '查看系统配置', code: 'system_config:view', module: 'system_config' },
      { name: '编辑系统配置', code: 'system_config:edit', module: 'system_config' },
      { name: '用户管理', code: 'user:manage', module: 'user' },
      { name: '角色管理', code: 'role:manage', module: 'user' },
      { name: '权限管理', code: 'permission:manage', module: 'user' }
    ];

    for (const perm of permissions) {
      await connection.query('INSERT IGNORE INTO permissions (name, code, module) VALUES (?, ?, ?)', [perm.name, perm.code, perm.module]);
    }

    // 插入默认角色
    await connection.query('INSERT IGNORE INTO roles (name, description, is_system) VALUES (?, ?, ?)', ['超级管理员', '拥有全部权限', true]);
    await connection.query('INSERT IGNORE INTO roles (name, description, is_system) VALUES (?, ?, ?)', ['普通用户', '普通使用者权限', true]);

    // 为超级管理员角色分配所有权限
    const [permResults] = await connection.query('SELECT id FROM permissions');
    const [roleResults] = await connection.query('SELECT id FROM roles WHERE name = ?', ['超级管理员']);
    
    if (roleResults.length > 0) {
      const roleId = roleResults[0].id;
      for (const perm of permResults) {
        await connection.query('INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)', [roleId, perm.id]);
      }
    }

    // 创建管理员账户
    if (adminConfig) {
      const hashedPassword = await bcrypt.hash(adminConfig.password, 10);
      await connection.query(
        'INSERT IGNORE INTO users (username, password, real_name, email, is_active) VALUES (?, ?, ?, ?, ?)',
        [
          adminConfig.username || 'admin', 
          hashedPassword, 
          adminConfig.realName || '系统管理员', 
          adminConfig.email || '',
          true
        ]
      );

      // 为管理员分配超级管理员角色
      const [userResults] = await connection.query('SELECT id FROM users WHERE username = ?', [adminConfig.username || 'admin']);
      if (userResults.length > 0 && roleResults.length > 0) {
        await connection.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)', [userResults[0].id, roleResults[0].id]);
      }
    } else {
      // 默认管理员账户
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT IGNORE INTO users (username, password, real_name, email, is_active) VALUES (?, ?, ?, ?, ?)',
        ['admin', hashedPassword, '系统管理员', '', true]
      );

      const [userResults] = await connection.query('SELECT id FROM users WHERE username = ?', ['admin']);
      const [roleResultsDefault] = await connection.query('SELECT id FROM roles WHERE name = ?', ['超级管理员']);
      if (userResults.length > 0 && roleResultsDefault.length > 0) {
        await connection.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)', [userResults[0].id, roleResultsDefault[0].id]);
      }
    }

    await connection.end();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 写入数据库配置文件
const writeDBConfig = (config) => {
  const content = `module.exports = {
  host: '${config.host}',
  user: '${config.user}',
  password: '${config.password}',
  database: '${config.database}',
  port: ${config.port},
  charset: 'utf8mb4'
};
`;

  fs.writeFileSync(FINAL_DB_CONFIG, content);
};

// 检查Node版本
const checkNodeVersion = () => {
  const version = process.version;
  const major = parseInt(version.slice(1).split('.')[0]);
  return {
    version,
    ok: major >= 14
  };
};

// 检查npm依赖
const checkDependencies = () => {
  try {
    const packageJson = require('./package.json');
    const nodeModules = path.join(__dirname, 'node_modules');
    
    if (!fs.existsSync(nodeModules)) {
      return { ok: false, needInstall: true };
    }

    const checkPackage = (pkg) => {
      try {
        require.resolve(pkg);
        return true;
      } catch {
        return false;
      }
    };

    const dependencies = Object.keys(packageJson.dependencies || {});
    const missing = dependencies.filter(pkg => !checkPackage(pkg));

    return {
      ok: missing.length === 0,
      missing,
      needInstall: missing.length > 0
    };
  } catch (error) {
    return { ok: false, error: error.message };
  }
};

// 安装npm依赖
const installDependencies = async () => {
  return new Promise((resolve) => {
    exec('npm install --production', { cwd: __dirname }, (error, stdout, stderr) => {
      if (error) {
        resolve({ success: false, error: error.message, stderr });
      } else {
        resolve({ success: true, stdout });
      }
    });
  });
};

module.exports = {
  checkInstalled,
  writeInstalledMark,
  testDBConnection,
  createDatabase,
  initDatabaseTables,
  insertDefaultData,
  writeDBConfig,
  checkNodeVersion,
  checkDependencies,
  installDependencies
};
