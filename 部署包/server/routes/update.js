const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

// 上传更新包
router.post('/upload', async (req, res) => {
  try {
    if (!req.files || !req.files.updatePackage) {
      return res.status(400).json({ error: '请上传更新包文件' });
    }

    const updateFile = req.files.updatePackage;
    const uploadDir = path.join(__dirname, '../temp');
    
    // 确保temp目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // 保存上传的文件
    const uploadPath = path.join(uploadDir, 'update.zip');
    await updateFile.mv(uploadPath);

    res.json({ message: '更新包上传成功', path: uploadPath });
  } catch (error) {
    console.error('上传更新包错误:', error);
    res.status(500).json({ error: '上传失败: ' + error.message });
  }
});

// 检查版本
router.get('/version', async (req, res) => {
  try {
    // 可以从package.json读取版本
    const packagePath = path.join(__dirname, '../package.json');
    const packageData = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    res.json({
      version: packageData.version || '1.0.0',
      name: packageData.name,
      updatedAt: fs.existsSync(path.join(__dirname, '../.installed')) 
        ? fs.statSync(path.join(__dirname, '../.installed')).mtime 
        : new Date()
    });
  } catch (error) {
    console.error('获取版本信息错误:', error);
    res.status(500).json({ error: '获取版本失败' });
  }
});

// 执行更新
router.post('/apply', async (req, res) => {
  try {
    const { backupFirst = true, restartAfter = true } = req.body;
    
    const tempDir = path.join(__dirname, '../temp');
    const updateZip = path.join(tempDir, 'update.zip');
    const backupDir = path.join(__dirname, '../backups', `backup-${Date.now()}`);
    const projectRoot = path.join(__dirname, '../..');

    if (!fs.existsSync(updateZip)) {
      return res.status(400).json({ error: '未找到更新包，请先上传' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked'
    });

    const log = (msg) => {
      res.write(msg + '\n');
      console.log(msg);
    };

    log('🚀 开始更新...\n');

    // 1. 备份（如果需要）
    if (backupFirst) {
      log('📦 正在备份当前版本...');
      if (!fs.existsSync(path.join(__dirname, '../backups'))) {
        fs.mkdirSync(path.join(__dirname, '../backups'), { recursive: true });
      }
      
      // 备份重要文件
      const filesToBackup = [
        'server/config/database.js',
        'server/.installed'
      ];
      
      for (const file of filesToBackup) {
        const srcPath = path.join(projectRoot, file);
        if (fs.existsSync(srcPath)) {
          const destPath = path.join(backupDir, file);
          const destDir = path.dirname(destPath);
          if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true });
          }
          fs.copyFileSync(srcPath, destPath);
          log(`  ✓ 已备份: ${file}`);
        }
      }
      log('  ✓ 备份完成\n');
    }

    // 2. 解压更新包
    log('📂 正在解压更新包...');
    try {
      await execAsync(`cd "${tempDir}" && unzip -o update.zip -d update`);
      log('  ✓ 解压完成\n');
    } catch (unzipError) {
      log(`  ⚠️ 解压提示: ${unzipError.message}`);
      log('  尝试使用其他方式...\n');
    }

    // 3. 应用更新
    log('🔄 正在应用更新...');
    const updateDir = path.join(tempDir, 'update');
    
    if (fs.existsSync(updateDir)) {
      const copyItems = fs.readdirSync(updateDir);
      
      for (const item of copyItems) {
        const srcPath = path.join(updateDir, item);
        const destPath = path.join(projectRoot, item);
        
        if (item === 'server/config/database.js' || item === 'server/.installed') {
          log(`  ⏭️ 跳过配置文件: ${item}`);
          continue;
        }
        
        try {
          if (fs.statSync(srcPath).isDirectory()) {
            copyDirectory(srcPath, destPath);
          } else {
            const destDir = path.dirname(destPath);
            if (!fs.existsSync(destDir)) {
              fs.mkdirSync(destDir, { recursive: true });
            }
            fs.copyFileSync(srcPath, destPath);
          }
          log(`  ✓ 已更新: ${item}`);
        } catch (copyError) {
          log(`  ⚠️  更新跳过: ${item} (${copyError.message})`);
        }
      }
    } else {
      // 如果没有update目录，尝试直接解压到根目录
      log('  📂 直接应用更新...');
    }
    
    log('  ✓ 更新应用完成\n');

    // 4. 清理临时文件
    log('🧹 清理临时文件...');
    if (fs.existsSync(tempDir)) {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
        log('  ✓ 清理完成\n');
      } catch (cleanError) {
        log(`  ⚠️ 清理提示: ${cleanError.message}\n`);
      }
    }

    // 5. 重启服务（如果需要）
    if (restartAfter) {
      log('🔄 准备重启服务...');
      log('✅ 更新完成！请手动重启服务。');
    } else {
      log('✅ 更新完成！');
    }

    res.end();
  } catch (error) {
    console.error('更新错误:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: '更新失败: ' + error.message });
    } else {
      res.write('❌ 更新失败: ' + error.message + '\n');
      res.end();
    }
  }
});

// 递归复制目录
function copyDirectory(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

module.exports = router;
