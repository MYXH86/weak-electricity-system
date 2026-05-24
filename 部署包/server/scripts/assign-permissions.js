
const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');

async function assign() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    console.log('🔗 开始分配权限...\n');
    
    // 获取所有权限
    const [permissions] = await connection.query('SELECT id, code FROM permissions');
    console.log(`📋 找到 ${permissions.length} 个权限`);
    
    // 分配给超级管理员 (角色ID=1)，使用INSERT IGNORE避免重复
    let assignedCount = 0;
    let skippedCount = 0;
    
    for (const perm of permissions) {
      const [result] = await connection.query(
        'INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (1, ?)',
        [perm.id]
      );
      
      if (result.affectedRows &gt; 0) {
        console.log(`  ✅ 分配: ${perm.code}`);
        assignedCount++;
      } else {
        console.log(`  ⏭️  已存在: ${perm.code}`);
        skippedCount++;
      }
    }
    
    await connection.end();
    
    console.log(`\n🎉 完成！新分配: ${assignedCount} 个，已存在: ${skippedCount} 个`);
    
  } catch (error) {
    console.error('❌ 错误:', error.message);
    process.exit(1);
  }
}

assign();

