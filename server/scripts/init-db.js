const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const dbInitSql = `
CREATE DATABASE IF NOT EXISTS \`弱电智能化方案系统\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE \`弱电智能化方案系统\`;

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

-- 插入默认设备类型
INSERT IGNORE INTO device_types (name) VALUES
('摄像机'), ('交换机'), ('服务器'), ('显示器'), ('扬声器'), ('功放'), ('麦克风'), ('路由器'), ('防火墙'), ('存储设备'), ('OLT'), ('ONU'), ('分光器'), ('光纤跳线'), ('光纤收发器'), ('光缆'), ('尾纤'), ('光纤盒');

-- 插入默认品牌
INSERT IGNORE INTO brands (name) VALUES
('海康威视'), ('大华'), ('宇视'), ('华为'), ('华三'), ('思科'), ('锐捷'), ('烽火'), ('中兴'), ('诺基亚');

-- 插入默认权限
INSERT IGNORE INTO permissions (name, code, description, module) VALUES
('查看资料录入', 'data_entry:view', '查看资料录入模块', 'data_entry'),
('编辑资料录入', 'data_entry:edit', '编辑资料录入模块', 'data_entry'),
('查看方案生成', 'plan_generate:view', '查看方案生成模块', 'plan_generate'),
('编辑方案生成', 'plan_generate:edit', '编辑方案生成模块', 'plan_generate'),
('查看方案清单', 'plan_list:view', '查看方案清单模块', 'plan_list'),
('编辑方案清单', 'plan_list:edit', '编辑方案清单模块', 'plan_list'),
('查看系统配置', 'system_config:view', '查看系统配置模块', 'system_config'),
('编辑系统配置', 'system_config:edit', '编辑系统配置模块', 'system_config'),
('用户管理', 'user:manage', '管理用户', 'user'),
('角色管理', 'role:manage', '管理角色', 'user'),
('权限管理', 'permission:manage', '管理权限', 'user');

-- 插入默认角色
INSERT IGNORE INTO roles (name, description, is_system) VALUES
('超级管理员', '拥有全部权限', TRUE),
('普通用户', '普通使用者权限', TRUE);
`;

async function initDatabase() {
  console.log('🚀 开始初始化数据库...');

  try {
    // 先连接到MySQL服务器（不指定数据库）
    const connection = await mysql.createConnection({
      host: dbConfig.host,
      user: dbConfig.user,
      password: dbConfig.password,
      port: dbConfig.port,
      multipleStatements: true
    });

    console.log('✅ 成功连接到MySQL');

    // 执行初始化SQL
    await connection.query(dbInitSql);
    console.log('✅ 数据库和表创建成功');

    // 使用数据库
    await connection.query('USE `弱电智能化方案系统`');

    // 为超级管理员角色分配所有权限
    const [perms] = await connection.query('SELECT id FROM permissions');
    const [adminRole] = await connection.query('SELECT id FROM roles WHERE name = ?', ['超级管理员']);
    
    if (adminRole.length > 0) {
      const roleId = adminRole[0].id;
      for (const perm of perms) {
        await connection.query(
          'INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [roleId, perm.id]
        );
      }
      console.log('✅ 超级管理员权限分配成功');
    }

    // 创建默认管理员账户
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await connection.query(
      `INSERT IGNORE INTO users (username, password, real_name, email, is_active) VALUES (?, ?, ?, ?, ?)`,
      ['admin', hashedPassword, '系统管理员', 'admin@example.com', true]
    );

    // 为管理员分配超级管理员角色
    const [adminUser] = await connection.query('SELECT id FROM users WHERE username = ?', ['admin']);
    if (adminUser.length > 0 && adminRole.length > 0) {
      await connection.query(
        'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)',
        [adminUser[0].id, adminRole[0].id]
      );
      console.log('✅ 管理员账户创建成功 (用户名: admin, 密码: admin123)');
    }

    await connection.end();

    console.log('\n🎉 数据库初始化完成！');
    console.log('数据库名: 弱电智能化方案系统');
    console.log('端口: ' + dbConfig.port);
    console.log('默认管理员: admin / admin123');

  } catch (error) {
    console.error('❌ 数据库初始化失败:', error.message);
    console.error('请检查：');
    console.error('1. MySQL服务是否已启动');
    console.error('2. 用户名密码是否正确');
    console.error('3. 用户是否有创建数据库的权限');
    process.exit(1);
  }
}

initDatabase();
