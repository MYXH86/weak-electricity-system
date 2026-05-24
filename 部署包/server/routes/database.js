const express = require('express');
const router = express.Router();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const dbConfig = require('../config/database');

const BACKUP_DIR = path.join(__dirname, '..', 'backups');
const UPLOAD_DIR = path.join(__dirname, '..', 'temp');

// 确保目录存在
const ensureDirs = () => {
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
};

// 配置Multer文件上传
const upload = multer({
  dest: UPLOAD_DIR,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/octet-stream' || file.originalname.endsWith('.sql')) {
      cb(null, true);
    } else {
      cb(new Error('只允许上传SQL文件'));
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB限制
  }
});

// 获取备份列表
router.get('/', async (req, res) => {
  try {
    ensureDirs();
    const files = fs.readdirSync(BACKUP_DIR)
      .filter(file => file.endsWith('.sql'))
      .map(file => {
        const filePath = path.join(BACKUP_DIR, file);
        const stats = fs.statSync(filePath);
        return {
          name: file,
          size: stats.size,
          sizeFormatted: formatFileSize(stats.size),
          createdAt: stats.birthtime,
          downloadUrl: `/api/database/backup/download/${file}`
        };
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    res.json(files);
  } catch (error) {
    console.error('获取备份列表错误:', error);
    res.status(500).json({ error: error.message });
  }
});

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 创建数据库备份
router.post('/', async (req, res) => {
  try {
    ensureDirs();
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `backup-${timestamp}.sql`;
    const backupPath = path.join(BACKUP_DIR, backupFileName);
    
    const mysqldumpPath = 'mysqldump'; // 通常在系统PATH中
    const command = `${mysqldumpPath} -h ${dbConfig.host} -P ${dbConfig.port} -u ${dbConfig.user} -p${dbConfig.password} ${dbConfig.database} > "${backupPath}"`;
    
    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error('备份数据库错误:', error);
        return res.status(500).json({ error: `备份失败: ${error.message}` });
      }
      
      res.json({ success: true, fileName: backupFileName, message: '数据库备份成功' });
    });
    
  } catch (error) {
    console.error('备份数据库错误:', error);
    res.status(500).json({ error: error.message });
  }
});

// 下载备份文件
router.get('/backup/download/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(BACKUP_DIR, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: '备份文件不存在' });
    }
    
    res.download(filePath);
  } catch (error) {
    console.error('下载备份文件错误:', error);
    res.status(500).json({ error: error.message });
  }
});

// 导入数据库备份
router.post('/restore', upload.single('sqlFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请选择要导入的SQL文件' });
    }
    
    const uploadedFilePath = req.file.path;
    
    const mysqlPath = 'mysql';
    const command = `${mysqlPath} -h ${dbConfig.host} -P ${dbConfig.port} -u ${dbConfig.user} -p${dbConfig.password} ${dbConfig.database} < "${uploadedFilePath}"`;
    
    exec(command, (error, stdout, stderr) => {
      // 清理上传的临时文件
      try {
        fs.unlinkSync(uploadedFilePath);
      } catch (unlinkErr) {
        console.error('清理临时文件失败:', unlinkErr);
      }
      
      if (error) {
        console.error('导入数据库错误:', error);
        return res.status(500).json({ error: `导入失败: ${error.message}` });
      }
      
      res.json({ success: true, message: '数据库导入成功' });
    });
    
  } catch (error) {
    console.error('导入数据库错误:', error);
    res.status(500).json({ error: error.message });
  }
});

// 删除备份文件
router.delete('/:filename', (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(BACKUP_DIR, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: '备份文件不存在' });
    }
    
    fs.unlinkSync(filePath);
    res.json({ success: true, message: '备份文件删除成功' });
  } catch (error) {
    console.error('删除备份文件错误:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
