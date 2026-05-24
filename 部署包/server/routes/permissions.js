const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 获取权限列表
router.get('/', async (req, res) => {
  try {
    const [permissions] = await db.query('SELECT * FROM permissions ORDER BY module, id');
    res.json(permissions);
  } catch (error) {
    console.error('获取权限列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 按模块分组获取权限
router.get('/grouped', async (req, res) => {
  try {
    const [permissions] = await db.query('SELECT * FROM permissions ORDER BY module, id');
    
    const grouped = permissions.reduce((acc, perm) => {
      if (!acc[perm.module]) {
        acc[perm.module] = [];
      }
      acc[perm.module].push(perm);
      return acc;
    }, {});

    res.json(grouped);
  } catch (error) {
    console.error('获取权限列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 创建权限
router.post('/', async (req, res) => {
  try {
    const { name, code, description, module } = req.body;

    if (!name || !code || !module) {
      return res.status(400).json({ error: '权限名称、代码和模块不能为空' });
    }

    // 检查权限代码是否已存在
    const [existingPerms] = await db.query('SELECT id FROM permissions WHERE code = ?', [code]);
    if (existingPerms.length > 0) {
      return res.status(400).json({ error: '权限代码已存在' });
    }

    const [result] = await db.query(
      'INSERT INTO permissions (name, code, description, module) VALUES (?, ?, ?, ?)',
      [name, code, description, module]
    );

    const [newPerm] = await db.query('SELECT * FROM permissions WHERE id = ?', [result.insertId]);
    res.status(201).json(newPerm[0]);

  } catch (error) {
    console.error('创建权限错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 更新权限
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, description, module } = req.body;

    // 如果更新权限代码，检查是否重复
    if (code) {
      const [existingPerms] = await db.query(
        'SELECT id FROM permissions WHERE code = ? AND id != ?',
        [code, id]
      );
      if (existingPerms.length > 0) {
        return res.status(400).json({ error: '权限代码已存在' });
      }
    }

    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (code !== undefined) {
      updates.push('code = ?');
      values.push(code);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (module !== undefined) {
      updates.push('module = ?');
      values.push(module);
    }

    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);

      await db.query(
        `UPDATE permissions SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }

    const [updatedPerm] = await db.query('SELECT * FROM permissions WHERE id = ?', [id]);
    res.json(updatedPerm[0]);

  } catch (error) {
    console.error('更新权限错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 删除权限
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM permissions WHERE id = ?', [id]);
    res.json({ message: '权限删除成功' });

  } catch (error) {
    console.error('删除权限错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
