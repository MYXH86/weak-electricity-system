const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const [systems] = await pool.query('SELECT * FROM systems ORDER BY id');
    
    for (let system of systems) {
      const [architecture] = await pool.query(`
        SELECT sa.*, GROUP_CONCAT(dt.name) as device_names
        FROM system_architecture sa
        LEFT JOIN architecture_devices ad ON sa.id = ad.architecture_id
        LEFT JOIN device_types dt ON ad.device_type_id = dt.id
        WHERE sa.system_id = ?
        GROUP BY sa.id
        ORDER BY sa.sort_order
      `, [system.id]);
      
      system.architecture = architecture.map(a => ({
        layer: a.layer,
        description: a.description,
        devices: a.device_names ? a.device_names.split(',') : []
      }));
    }
    
    res.json(systems);
  } catch (error) {
    console.error('Error fetching systems:', error);
    res.status(500).json({ error: 'Failed to fetch systems' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, icon, description, architecture } = req.body;
    const [result] = await pool.query(
      'INSERT INTO systems (name, icon, description) VALUES (?, ?, ?)',
      [name, icon || 'project', description]
    );
    
    const systemId = result.insertId;
    
    if (architecture && architecture.length > 0) {
      for (let i = 0; i < architecture.length; i++) {
        const layer = architecture[i];
        const [archResult] = await pool.query(
          'INSERT INTO system_architecture (system_id, layer, description, sort_order) VALUES (?, ?, ?, ?)',
          [systemId, layer.layer, layer.description || '', i]
        );
        
        if (layer.devices && layer.devices.length > 0) {
          for (let deviceName of layer.devices) {
            const [devices] = await pool.query('SELECT id FROM device_types WHERE name = ?', [deviceName]);
            if (devices.length > 0) {
              await pool.query(
                'INSERT INTO architecture_devices (architecture_id, device_type_id) VALUES (?, ?)',
                [archResult.insertId, devices[0].id]
              );
            }
          }
        }
      }
    }
    
    res.json({ id: systemId, message: 'System created' });
  } catch (error) {
    console.error('Error creating system:', error);
    res.status(500).json({ error: 'Failed to create system' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, description, architecture } = req.body;
    await pool.query(
      'UPDATE systems SET name=?, icon=?, description=? WHERE id=?',
      [name, icon || 'project', description, id]
    );
    
    if (architecture !== undefined) {
      await pool.query('DELETE FROM system_architecture WHERE system_id = ?', [id]);
      
      if (architecture && architecture.length > 0) {
        for (let i = 0; i < architecture.length; i++) {
          const layer = architecture[i];
          const [archResult] = await pool.query(
            'INSERT INTO system_architecture (system_id, layer, description, sort_order) VALUES (?, ?, ?, ?)',
            [id, layer.layer, layer.description || '', i]
          );
          
          if (layer.devices && layer.devices.length > 0) {
            for (let deviceName of layer.devices) {
              const [devices] = await pool.query('SELECT id FROM device_types WHERE name = ?', [deviceName]);
              if (devices.length > 0) {
                await pool.query(
                  'INSERT INTO architecture_devices (architecture_id, device_type_id) VALUES (?, ?)',
                  [archResult.insertId, devices[0].id]
                );
              }
            }
          }
        }
      }
    }
    
    res.json({ message: 'System updated' });
  } catch (error) {
    console.error('Error updating system:', error);
    res.status(500).json({ error: 'Failed to update system' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM systems WHERE id = ?', [id]);
    res.json({ message: 'System deleted' });
  } catch (error) {
    console.error('Error deleting system:', error);
    res.status(500).json({ error: 'Failed to delete system' });
  }
});

module.exports = router;
