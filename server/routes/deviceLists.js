const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT dl.*, s.name as system_name
      FROM device_lists dl
      LEFT JOIN systems s ON dl.system_id = s.id
      ORDER BY dl.id DESC
    `);
    
    for (let list of rows) {
      const [devices] = await pool.query(`
        SELECT ld.*, d.name as device_name, d.price, d.specs, dt.name as type_name, b.name as brand_name
        FROM list_devices ld
        LEFT JOIN devices d ON ld.device_id = d.id
        LEFT JOIN device_types dt ON d.type_id = dt.id
        LEFT JOIN brands b ON d.brand_id = b.id
        WHERE ld.list_id = ?
      `, [list.id]);
      
      list.devices = devices.map(d => ({
        id: d.device_id,
        name: d.device_name,
        type: d.type_name,
        brand: d.brand_name,
        specs: d.specs ? d.specs.substring(0, 100) + (d.specs.length > 100 ? '...' : '') : '',
        specs_full: d.specs || '',
        quantity: d.quantity,
        price: d.price,
        notes: d.notes
      }));
    }
    
    res.json(rows);
  } catch (error) {
    console.error('Error fetching device lists:', error);
    res.status(500).json({ error: 'Failed to fetch device lists' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, systemId, description, devices } = req.body;
    const [result] = await pool.query(
      'INSERT INTO device_lists (name, system_id, description) VALUES (?, ?, ?)',
      [name, systemId || null, description || '']
    );
    
    const listId = result.insertId;
    
    if (devices && devices.length > 0) {
      for (let device of devices) {
        await pool.query(
          'INSERT INTO list_devices (list_id, device_id, quantity, notes) VALUES (?, ?, ?, ?)',
          [listId, device.id, device.quantity || 1, device.notes || '']
        );
      }
    }
    
    res.json({ id: listId, message: 'Device list created' });
  } catch (error) {
    console.error('Error creating device list:', error);
    res.status(500).json({ error: 'Failed to create device list' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM device_lists WHERE id = ?', [id]);
    res.json({ message: 'Device list deleted' });
  } catch (error) {
    console.error('Error deleting device list:', error);
    res.status(500).json({ error: 'Failed to delete device list' });
  }
});

module.exports = router;
