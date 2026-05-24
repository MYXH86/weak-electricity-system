const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT d.*, dt.name as type_name, b.name as brand_name 
      FROM devices d
      LEFT JOIN device_types dt ON d.type_id = dt.id
      LEFT JOIN brands b ON d.brand_id = b.id
      ORDER BY d.id DESC
    `);
    res.json(rows.map(row => ({
      id: row.id,
      name: row.name,
      type: row.type_name,
      typeId: row.type_id,
      brand: row.brand_name,
      brandId: row.brand_id,
      specs: row.specs,
      accessories: row.accessories,
      price: row.price
    })));
  } catch (error) {
    console.error('Error fetching devices:', error);
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, typeId, brandId, specs, accessories, price } = req.body;
    const [result] = await pool.query(
      'INSERT INTO devices (name, type_id, brand_id, specs, accessories, price) VALUES (?, ?, ?, ?, ?, ?)',
      [name, typeId, brandId, specs || '', accessories || '', price || 0]
    );
    res.json({ id: result.insertId, message: 'Device created' });
  } catch (error) {
    console.error('Error creating device:', error);
    res.status(500).json({ error: 'Failed to create device' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, typeId, brandId, specs, accessories, price } = req.body;
    await pool.query(
      'UPDATE devices SET name=?, type_id=?, brand_id=?, specs=?, accessories=?, price=? WHERE id=?',
      [name, typeId, brandId, specs || '', accessories || '', price || 0, id]
    );
    res.json({ message: 'Device updated' });
  } catch (error) {
    console.error('Error updating device:', error);
    res.status(500).json({ error: 'Failed to update device' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM devices WHERE id = ?', [id]);
    res.json({ message: 'Device deleted' });
  } catch (error) {
    console.error('Error deleting device:', error);
    res.status(500).json({ error: 'Failed to delete device' });
  }
});

module.exports = router;
