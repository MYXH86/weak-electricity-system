const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');
const fs = require('fs');
const path = require('path');

async function fixAndUpdate() {
  try {
    console.log('🔧 弱电智能化方案系统 - 自动修复与更新\n');
    
    const connection = await mysql.createConnection(dbConfig);
    
    // 1. 清理问题数据
    console.log('步骤 1/4: 清理问题数据...');
    
    // 删除孤立的角色权限关联
    const [deleteOrphaned] = await connection.query(`
      DELETE rp FROM role_permissions rp
      LEFT JOIN permissions p ON rp.permission_id = p.id
      WHERE p.id IS NULL
    `);
    console.log(`  ✓ 删除了 ${deleteOrphaned.affectedRows || 0} 条孤立的角色权限关联`);
    
    // 删除重复的角色权限关联
    const [deleteDuplicate] = await connection.query(`
      DELETE rp1 FROM role_permissions rp1
      INNER JOIN role_permissions rp2 
      ON rp1.role_id = rp2.role_id 
      AND rp1.permission_id = rp2.permission_id
      AND rp1.id > rp2.id
    `);
    console.log(`  ✓ 删除了 ${deleteDuplicate.affectedRows || 0} 条重复的角色权限关联`);
    
    // 2. 显示当前状态
    console.log('\n步骤 2/4: 显示当前状态...');
    
    const [permissions] = await connection.query('SELECT * FROM permissions');
    console.log(`  ✓ 权限表: ${permissions.length} 个权限`);
    
    const [roles] = await connection.query('SELECT * FROM roles');
    console.log(`  ✓ 角色表: ${roles.length} 个角色`);
    
    const [rolePerms] = await connection.query('SELECT * FROM role_permissions');
    console.log(`  ✓ 角色权限关联: ${rolePerms.length} 条`);
    
    // 3. 给超级管理员分配所有权限
    console.log('\n步骤 3/4: 确保超级管理员有完整权限...');
    
    const [adminRole] = await connection.query('SELECT * FROM roles WHERE id = 1 OR name = ?', ['超级管理员']);
    
    if (adminRole.length > 0) {
      const adminRoleId = adminRole[0].id;
      
      for (const perm of permissions) {
        await connection.query(
          'INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [adminRoleId, perm.id]
        );
      }
      
      console.log(`  ✓ 已确保超级管理员有 ${permissions.length} 个权限`);
    }
    
    // 4. 更新后端代码（如果有更新文件）
    console.log('\n步骤 4/4: 尝试更新后端文件...');
    
    const updateDir = path.join(__dirname, '..', 'updates');
    if (fs.existsSync(updateDir)) {
      const files = fs.readdirSync(updateDir);
      for (const file of files) {
        const srcPath = path.join(updateDir, file);
        const destPath = path.join(__dirname, '..', file);
        
        if (fs.statSync(srcPath).isFile()) {
          fs.copyFileSync(srcPath, destPath);
          console.log(`  ✓ 更新了 ${file}`);
        }
      }
    } else {
      console.log('  ⏭️  无更新文件，跳过');
    }
    
    await connection.end();
    
    console.log('\n✅ 修复完成！请重启服务:');
    console.log('   pm2 restart all');
    console.log('');
    console.log('然后测试角色管理功能是否正常！');
    
  } catch (error) {
    console.error('\n❌ 修复失败:', error.message);
    console.error('错误详情:', error);
    process.exit(1);
  }
}

fixAndUpdate();

