const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const dbConfig = require('../config/database');

const backupDir = path.join(__dirname, '../backups');
const backupFile = process.argv[2];

if (!backupFile) {
  console.error('❌ 请指定要恢复的备份文件');
  console.log('\n使用方式:');
  console.log('  npm run db:restore <备份文件名>');
  console.log('\n可用的备份:');

  const files = fs.readdirSync(backupDir)
    .filter(f => f.startsWith('弱电智能化方案系统_') && f.endsWith('.sql'))
    .sort((a, b) => b.localeCompare(a));

  if (files.length === 0) {
    console.log('  (暂无备份)');
  } else {
    files.forEach((f, i) => {
      console.log(`  ${i + 1}. ${f}`);
    });
  }

  process.exit(1);
}

const backupPath = path.isAbsolute(backupFile)
  ? backupFile
  : path.join(backupDir, backupFile);

if (!fs.existsSync(backupPath)) {
  console.error('❌ 备份文件不存在:', backupPath);
  process.exit(1);
}

console.log('🚀 开始恢复数据库...');
console.log('备份文件:', backupPath);
console.log('\n⚠️  警告: 此操作将覆盖当前数据库中的所有数据!');

const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('确认继续? (yes/no): ', async (answer) => {
  rl.close();

  if (answer.toLowerCase() !== 'yes') {
    console.log('操作已取消');
    process.exit(0);
  }

  const command = [
    'mysql',
    `-u${dbConfig.user}`,
    `-p${dbConfig.password}`,
    `-h${dbConfig.host}`,
    `-P${dbConfig.port}`,
    '弱电智能化方案系统',
    '<',
    backupPath
  ].join(' ');

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error('❌ 恢复失败:', error);
      if (stderr) {
        console.error('错误详情:', stderr);
      }
      process.exit(1);
    }

    console.log('✅ 数据库恢复成功！');
  });
});
