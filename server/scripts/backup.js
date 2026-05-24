const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const dbConfig = require('../config/database');

const backupDir = path.join(__dirname, '../backups');

// 创建备份目录
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const date = new Date().toISOString().slice(0, 10);
const backupFile = path.join(backupDir, `弱电智能化方案系统_${date}.sql`);

console.log('🚀 开始备份数据库...');
console.log('备份文件:', backupFile);

const command = [
  'mysqldump',
  `-u${dbConfig.user}`,
  `-p${dbConfig.password}`,
  `-h${dbConfig.host}`,
  `-P${dbConfig.port}`,
  '--single-transaction',
  '--routines',
  '--triggers',
  '弱电智能化方案系统',
  '>',
  backupFile
].join(' ');

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error('❌ 备份失败:', error);
    if (stderr) {
      console.error('错误详情:', stderr);
    }
    process.exit(1);
  }

  const stats = fs.statSync(backupFile);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(2);

  console.log('✅ 备份成功！');
  console.log('文件大小:', sizeMB, 'MB');
  console.log('保存位置:', backupFile);

  // 清理7天前的备份
  const files = fs.readdirSync(backupDir);
  const now = new Date().getTime();
  const sevenDays = 7 * 24 * 60 * 60 * 1000;

  files.forEach(file => {
    if (file.startsWith('弱电智能化方案系统_') && file.endsWith('.sql')) {
      const filePath = path.join(backupDir, file);
      const fileTime = fs.statSync(filePath).mtime.getTime();

      if (now - fileTime > sevenDays) {
        fs.unlinkSync(filePath);
        console.log('🗑️ 已删除旧备份:', file);
      }
    }
  });
});
