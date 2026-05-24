const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取角色列表
router.get('/', async (req, res) => {
  try {
    const [roles] = await db.query(`
      SELECT r.*, 
             COUNT(DISTINCT ur.user_id) as user_count
      FROM roles r
      LEFT JOIN user_roles ur ON r.id = ur.role_id
      GROUP BY r.id
      ORDER BY r.created_at DESC
    `);
    res.json(roles);
  } catch (error) {
    console.error('获取角色列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 获取角色详情（包含权限）
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [roles] = await db.query('SELECT * FROM roles WHERE id = ?', [id]);
    if (roles.length === 0) {
      return res.status(404).json({ error: '角色不存在' });
    }

    const [permissions] = await db.query(`
      SELECT p.* FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `, [id]);

    res.json({
      ...roles[0],
      permissions: permissions
    });

  } catch (error) {
    console.error('获取角色详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 创建角色
router.post('/', async (req, res) => {
  try {
    const { name, description, permissionIds } = req.body;

    if (!name) {
      return res.status(400).json({ error: '角色名称不能为空' });
    }

    // 检查角色名是否已存在
    const [existingRoles] = await db.query('SELECT id FROM roles WHERE name = ?', [name]);
    if (existingRoles.length > 0) {
      return res.status(400).json({ error: '角色名称已存在' });
    }

    // 创建角色
    const [result] = await db.query(
      'INSERT INTO roles (name, description) VALUES (?, ?)',
      [name, description]
    );

    const roleId = result.insertId;

    // 分配权限
    if (permissionIds && permissionIds.length > 0) {
      for (const permId of permissionIds) {
        await db.query(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [roleId, permId]
        );
      }
    }

    // 获取创建的角色
    const [newRole] = await db.query('SELECT * FROM roles WHERE id = ?', [roleId]);
    const [permissions] = await db.query(`
      SELECT p.* FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `, [roleId]);

    res.status(201).json({
      ...newRole[0],
      permissions: permissions
    });

  } catch (error) {
    console.error('创建角色错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 更新角色
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, permissionIds } = req.body;

    // 检查是否是系统角色
    const [roles] = await db.query('SELECT * FROM roles WHERE id = ?', [id]);
    if (roles.length === 0) {
      return res.status(404).json({ error: '角色不存在' });
    }

    if (roles[0].is_system && name !== roles[0].name) {
      return res.status(400).json({ error: '不能修改系统角色名称' });
    }

    // 如果更新角色名，检查是否重复
    if (name && name !== roles[0].name) {
      const [existingRoles] = await db.query(
        'SELECT id FROM roles WHERE name = ? AND id != ?',
        [name, id]
      );
      if (existingRoles.length > 0) {
        return res.status(400).json({ error: '角色名称已存在' });
      }
    }

    // 更新角色信息
    if (name !== undefined || description !== undefined) {
      const updates = [];
      const values = [];

      if (name !== undefined) {
        updates.push('name = ?');
        values.push(name);
      }
      if (description !== undefined) {
        updates.push('description = ?');
        values.push(description);
      }

      if (updates.length > 0) {
        updates.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);

        await db.query(
          `UPDATE roles SET ${updates.join(', ')} WHERE id = ?`,
          values
        );
      }
    }

    // 更新权限
    if (permissionIds !== undefined && permissionIds !== null) {
      await db.query('DELETE FROM role_permissions WHERE role_id = ?', [id]);
      
      if (Array.isArray(permissionIds) && permissionIds.length > 0) {
        for (const permId of permissionIds) {
          if (permId) {
            await db.query(
              'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
              [id, permId]
            );
          }
        }
      }
    }

    // 获取更新后的角色
    const [updatedRole] = await db.query('SELECT * FROM roles WHERE id = ?', [id]);
    const [permissions] = await db.query(`
      SELECT p.* FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `, [id]);

    res.json({
      ...updatedRole[0],
      permissions: permissions
    });

  } catch (error) {
    console.error('更新角色错误:', error);
    console.error('错误详情:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ error: '服务器内部错误: ' + error.message });
  }
});

// 删除角色
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 检查是否是系统角色
    const [roles] = await db.query('SELECT is_system FROM roles WHERE id = ?', [id]);
    if (roles.length > 0 && roles[0].is_system) {
      return res.status(400).json({ error: '不能删除系统角色' });
    }

    await db.query('DELETE FROM roles WHERE id = ?', [id]);
    res.json({ message: '角色删除成功' });

  } catch (error) {
    console.error('删除角色错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
