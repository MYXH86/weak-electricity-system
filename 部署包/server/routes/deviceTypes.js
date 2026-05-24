const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM device_types ORDER BY id');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching device types:', error);
    res.status(500).json({ error: 'Failed to fetch device types' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    const [result] = await pool.query('INSERT INTO device_types (name) VALUES (?)', [name]);
    res.json({ id: result.insertId, name });
  } catch (error) {
    console.error('Error creating device type:', error);
    res.status(500).json({ error: 'Failed to create device type' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM device_types WHERE id = ?', [id]);
    res.json({ message: 'Device type deleted' });
  } catch (error) {
    console.error('Error deleting device type:', error);
    res.status(500).json({ error: 'Failed to delete device type' });
  }
});

module.exports = router;
