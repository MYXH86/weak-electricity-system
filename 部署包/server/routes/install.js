const express = require('express');
const router = express.Router();
const install = require('../install');

router.get('/status', (req, res) => {
  res.json({
    installed: install.checkInstalled(),
    nodeVersion: install.checkNodeVersion(),
    dependencies: install.checkDependencies()
  });
});

router.post('/test-db', async (req, res) => {
  const { host, port, user, password, database } = req.body;
  const result = await install.testDBConnection({ host, port, user, password, database });
  res.json(result);
});

router.post('/create-db', async (req, res) => {
  const { host, port, user, password, database } = req.body;
  const result = await install.createDatabase({ host, port, user, password, database });
  res.json(result);
});

router.post('/init-tables', async (req, res) => {
  const { host, port, user, password, database } = req.body;
  const result = await install.initDatabaseTables({ host, port, user, password, database });
  res.json(result);
});

router.post('/insert-data', async (req, res) => {
  const { host, port, user, password, database, adminConfig } = req.body;
  const result = await install.insertDefaultData({ host, port, user, password, database }, adminConfig);
  res.json(result);
});

router.post('/write-config', async (req, res) => {
  const { host, port, user, password, database } = req.body;
  try {
    install.writeDBConfig({ host, port, user, password, database });
    res.json({ success: true });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

router.post('/install-deps', async (req, res) => {
  const result = await install.installDependencies();
  res.json(result);
});

router.post('/complete', (req, res) => {
  try {
    install.writeInstalledMark();
    res.json({ success: true });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

module.exports = router;
