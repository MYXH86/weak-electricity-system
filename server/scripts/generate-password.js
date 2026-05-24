const bcrypt = require('bcrypt');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('请输入要加密的密码: ', async (password) => {
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('\n✅ 密码加密成功！');
    console.log('原始密码:', password);
    console.log('加密后密码:', hashedPassword);
    console.log('\n请将这个加密后的密码复制到SQL语句中使用。');
  } catch (error) {
    console.error('❌ 加密失败:', error.message);
  } finally {
    rl.close();
  }
});
