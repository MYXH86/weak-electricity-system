const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/db');

// 获取用户列表
router.get('/', async (req, res) => {
  try {
    const [users] = await db.query(`
      SELECT u.*, 
             GROUP_CONCAT(DISTINCT r.name SEPARATOR ', ') as role_names
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    res.json(users);
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 获取用户详情（包含角色）
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [users] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    if (users.length === 0) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const [roles] = await db.query(`
      SELECT r.* FROM roles r
      JOIN user_roles ur ON r.id = ur.role_id
      WHERE ur.user_id = ?
    `, [id]);

    res.json({
      ...users[0],
      roles: roles,
      role_ids: roles.map(r => r.id)
    });

  } catch (error) {
    console.error('获取用户详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 创建用户
router.post('/', async (req, res) => {
  try {
    const { username, password, realName, email, phone, isActive, roleIds } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '用户名和密码不能为空' });
    }

    // 检查用户名是否已存在
    const [existingUsers] = await db.query('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: '用户名已存在' });
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);

    // 创建用户
    const [result] = await db.query(
      `INSERT INTO users (username, password, real_name, email, phone, is_active) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, hashedPassword, realName, email, phone, isActive !== false]
    );

    const userId = result.insertId;

    // 分配角色
    if (roleIds && roleIds.length > 0) {
      for (const roleId of roleIds) {
        await db.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
          [userId, roleId]
        );
      }
    }

    // 获取创建的用户
    const [newUser] = await db.query(`
      SELECT u.*, 
             GROUP_CONCAT(DISTINCT r.name SEPARATOR ', ') as role_names
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE u.id = ?
      GROUP BY u.id
    `, [userId]);

    res.status(201).json(newUser[0]);

  } catch (error) {
    console.error('创建用户错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 更新用户
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { username, password, realName, email, phone, isActive, roleIds } = req.body;

    // 如果更新用户名，检查是否重复
    if (username) {
      const [existingUsers] = await db.query(
        'SELECT id FROM users WHERE username = ? AND id != ?',
        [username, id]
      );
      if (existingUsers.length > 0) {
        return res.status(400).json({ error: '用户名已存在' });
      }
    }

    // 构建更新语句
    const updates = [];
    const values = [];

    if (username) {
      updates.push('username = ?');
      values.push(username);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password = ?');
      values.push(hashedPassword);
    }
    if (realName !== undefined) {
      updates.push('real_name = ?');
      values.push(realName);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      values.push(email);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone);
    }
    if (isActive !== undefined) {
      updates.push('is_active = ?');
      values.push(isActive);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);

      await db.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }

    // 更新角色
    if (roleIds !== undefined) {
      // 删除旧角色
      await db.query('DELETE FROM user_roles WHERE user_id = ?', [id]);
      
      // 添加新角色
      if (roleIds.length > 0) {
        for (const roleId of roleIds) {
          await db.query(
            'INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)',
            [id, roleId]
          );
        }
      }
    }

    // 获取更新后的用户
    const [updatedUser] = await db.query(`
      SELECT u.*, 
             GROUP_CONCAT(DISTINCT r.name SEPARATOR ', ') as role_names
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE u.id = ?
      GROUP BY u.id
    `, [id]);

    res.json(updatedUser[0]);

  } catch (error) {
    console.error('更新用户错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 删除用户
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 不允许删除admin用户
    const [user] = await db.query('SELECT username FROM users WHERE id = ?', [id]);
    if (user.length > 0 && user[0].username === 'admin') {
      return res.status(400).json({ error: '不能删除管理员账户' });
    }

    await db.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ message: '用户删除成功' });

  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
