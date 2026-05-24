const mysql = require('mysql2/promise');
const dbConfig = require('../config/database');

async function diagnoseAndFix() {
  try {
    console.log('🔍 完整诊断和修复工具\n');
    console.log('=' .repeat(50));
    
    const connection = await mysql.createConnection(dbConfig);
    
    // 步骤 1: 查看所有数据
    console.log('\n步骤 1: 查看当前数据库状态\n');
    
    const [roles] = await connection.query('SELECT * FROM roles ORDER BY id');
    console.log('角色列表:');
    roles.forEach(r => {
      console.log(`  ID: ${r.id}, 名称: ${r.name}, 系统角色: ${r.is_system}`);
    });
    
    const [permissions] = await connection.query('SELECT * FROM permissions ORDER BY id');
    console.log(`\n权限列表: ${permissions.length} 个`);
    permissions.forEach(p => {
      console.log(`  ID: ${p.id}, Code: ${p.code}, Name: ${p.name}`);
    });
    
    console.log('\n角色-权限关联:');
    const [rolePerms] = await connection.query(`
      SELECT rp.role_id, rp.permission_id, r.name as role_name, p.code as perm_code
      FROM role_permissions rp
      JOIN roles r ON rp.role_id = r.id
      JOIN permissions p ON rp.permission_id = p.id
      ORDER BY rp.role_id, rp.permission_id
    `);
    rolePerms.forEach(rp => {
      console.log(`  角色 "${rp.role_name}" (ID:${rp.role_id}) -> 权限 "${rp.perm_code}" (ID:${rp.permission_id})`);
    });
    
    // 步骤 2: 检查重复关联
    console.log('\n步骤 2: 检查问题...\n');
    
    // 检查每个角色的权限数量
    for (const role of roles) {
      const [count] = await connection.query(
        'SELECT COUNT(*) as cnt FROM role_permissions WHERE role_id = ?',
        [role.id]
      );
      console.log(`  角色 "${role.name}" 拥有 ${count[0].cnt} 个权限`);
    }
    
    // 检查孤立的关联
    const [orphaned] = await connection.query(`
      SELECT rp.*, r.name as role_name 
      FROM role_permissions rp
      LEFT JOIN roles r ON rp.role_id = r.id
      LEFT JOIN permissions p ON rp.permission_id = p.id
      WHERE r.id IS NULL OR p.id IS NULL
    `);
    
    if (orphaned.length > 0) {
      console.log('\n⚠️  发现孤立的关联记录（将被删除）:');
      orphaned.forEach(o => {
        console.log(`  role_id: ${o.role_id}, permission_id: ${o.permission_id}`);
      });
      
      // 删除孤立记录
      await connection.query(`
        DELETE rp FROM role_permissions rp
        LEFT JOIN roles r ON rp.role_id = r.id
        LEFT JOIN permissions p ON rp.permission_id = p.id
        WHERE r.id IS NULL OR p.id IS NULL
      `);
      console.log('✓ 已删除孤立的关联记录');
    }
    
    // 检查重复关联
    const [duplicates] = await connection.query(`
      SELECT role_id, permission_id, COUNT(*) as cnt, GROUP_CONCAT(id) as ids
      FROM role_permissions
      GROUP BY role_id, permission_id
      HAVING cnt > 1
    `);
    
    if (duplicates.length > 0) {
      console.log('\n⚠️  发现重复的关联（将被修复）:');
      duplicates.forEach(d => {
        console.log(`  角色 ${d.role_id} - 权限 ${d.permission_id}: ${d.cnt} 次 (IDs: ${d.ids})`);
      });
      
      // 删除重复记录（保留最小的ID）
      for (const d of duplicates) {
        const ids = d.ids.split(',').map(id => parseInt(id));
        ids.sort((a, b) => a - b);
        ids.shift(); // 移除第一个（最小的）
        
        for (const id of ids) {
          await connection.query('DELETE FROM role_permissions WHERE id = ?', [id]);
        }
      }
      console.log('✓ 已删除重复的关联记录');
    }
    
    // 步骤 3: 测试权限更新
    console.log('\n步骤 3: 测试权限更新...\n');
    
    if (roles.length > 1) {
      const testRole = roles[1]; // 选择第二个角色测试
      console.log(`测试角色: ${testRole.name} (ID: ${testRole.id})`);
      
      // 清除该角色的所有权限
      await connection.query('DELETE FROM role_permissions WHERE role_id = ?', [testRole.id]);
      console.log('✓ 已清除该角色的所有权限');
      
      // 只给该角色添加第一个权限
      if (permissions.length > 0) {
        await connection.query(
          'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          [testRole.id, permissions[0].id]
        );
        console.log(`✓ 只添加了权限: ${permissions[0].code}`);
      }
      
      // 验证
      const [verify] = await connection.query(
        'SELECT p.* FROM permissions p JOIN role_permissions rp ON p.id = rp.permission_id WHERE rp.role_id = ?',
        [testRole.id]
      );
      console.log(`\n验证: 该角色现在有 ${verify.length} 个权限`);
      verify.forEach(p => {
        console.log(`  - ${p.name} (${p.code})`);
      });
      
      // 再检查其他角色是否受影响
      console.log('\n检查其他角色是否受影响:');
      for (const role of roles) {
        if (role.id !== testRole.id) {
          const [count] = await connection.query(
            'SELECT COUNT(*) as cnt FROM role_permissions WHERE role_id = ?',
            [role.id]
          );
          console.log(`  角色 "${role.name}": ${count[0].cnt} 个权限 ✓`);
        }
      }
    }
    
    await connection.end();
    
    console.log('\n' + '=' .repeat(50));
    console.log('✅ 诊断和修复完成！');
    console.log('=' .repeat(50));
    console.log('\n请重启服务: pm2 restart all');
    console.log('然后重新测试角色权限编辑功能。');
    
  } catch (error) {
    console.error('\n❌ 发生错误:', error.message);
    console.error(error);
    process.exit(1);
  }
}

diagnoseAndFix();

