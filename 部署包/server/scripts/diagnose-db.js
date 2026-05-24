const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');

async function diagnose() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    console.log('🔍 开始诊断数据库问题...\n');
    
    // 1. 检查权限表
    const [permissions] = await connection.query('SELECT * FROM permissions');
    console.log(`📋 权限表: ${permissions.length} 个权限`);
    permissions.forEach(p => {
      console.log(`  - ID: ${p.id}, Code: ${p.code}, Name: ${p.name}`);
    });
    
    // 2. 检查角色表
    const [roles] = await connection.query('SELECT * FROM roles');
    console.log(`\n👥 角色表: ${roles.length} 个角色`);
    roles.forEach(r => {
      console.log(`  - ID: ${r.id}, Name: ${r.name}, is_system: ${r.is_system}`);
    });
    
    // 3. 检查角色权限关联表
    const [rolePerms] = await connection.query('SELECT * FROM role_permissions');
    console.log(`\n🔗 角色权限关联表: ${rolePerms.length} 条记录`);
    rolePerms.forEach(rp => {
      console.log(`  - role_id: ${rp.role_id}, permission_id: ${rp.permission_id}`);
    });
    
    // 4. 检查是否有孤立的关系（权限ID不存在）
    const [orphaned] = await connection.query(`
      SELECT rp.role_id, rp.permission_id 
      FROM role_permissions rp
      LEFT JOIN permissions p ON rp.permission_id = p.id
      WHERE p.id IS NULL
    `);
    
    if (orphaned.length > 0) {
      console.log('\n⚠️  发现孤立的角色权限关联（权限ID不存在）:');
      orphaned.forEach(o => {
        console.log(`  - role_id: ${o.role_id}, permission_id: ${o.permission_id}`);
      });
      console.log('\n建议: 删除这些孤立记录');
      console.log('DELETE FROM role_permissions WHERE permission_id NOT IN (SELECT id FROM permissions)');
    }
    
    // 5. 检查重复的角色权限关联
    const [duplicates] = await connection.query(`
      SELECT role_id, permission_id, COUNT(*) as count
      FROM role_permissions
      GROUP BY role_id, permission_id
      HAVING count > 1
    `);
    
    if (duplicates.length > 0) {
      console.log('\n⚠️  发现重复的角色权限关联:');
      duplicates.forEach(d => {
        console.log(`  - role_id: ${d.role_id}, permission_id: ${d.permission_id}, count: ${d.count}`);
      });
      console.log('\n建议: 删除重复记录');
      console.log(`
DELETE rp1 FROM role_permissions rp1
JOIN role_permissions rp2 ON rp1.role_id = rp2.role_id 
  AND rp1.permission_id = rp2.permission_id
  AND rp1.id > rp2.id
      `);
    }
    
    await connection.end();
    
    console.log('\n✅ 诊断完成！');
    
  } catch (error) {
    console.error('❌ 诊断失败:', error.message);
    process.exit(1);
  }
}

diagnose();

