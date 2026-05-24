import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, Popconfirm, message, Card, Checkbox, Collapse } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Panel } = Collapse;

const RoleManagement = () => {
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [rolesData, permsData] = await Promise.all([
        api.getRoles(),
        api.getPermissionsGrouped()
      ]);
      setRoles(rolesData);
      setPermissions(permsData);
    } catch (error) {
      message.error('加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingRole(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = async (role) => {
    try {
      const roleDetail = await api.getRole(role.id);
      setEditingRole(roleDetail);
      const selectedPermIds = roleDetail.permissions ? roleDetail.permissions.map(p => p.id) : [];
      form.setFieldsValue({
        name: roleDetail.name,
        description: roleDetail.description,
        permissionIds: selectedPermIds
      });
      setModalVisible(true);
    } catch (error) {
      message.error('获取角色详情失败');
    }
  };

  const handleSubmit = async (values) => {
    try {
      console.log('提交角色数据:', values);
      console.log('permissionIds:', values.permissionIds);
      
      if (editingRole) {
        await api.updateRole(editingRole.id, values);
        message.success('角色更新成功');
      } else {
        await api.addRole(values);
        message.success('角色添加成功');
      }
      setModalVisible(false);
      loadData();
    } catch (error) {
      console.error('操作失败:', error);
      message.error(error.message || '操作失败');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteRole(id);
      message.success('角色删除成功');
      loadData();
    } catch (error) {
      message.error(error.message || '删除失败');
    }
  };

  const columns = [
    {
      title: '角色名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <Space>
          {text}
          {record.is_system && <span style={{ color: '#1890ff', fontSize: '12px' }}>(系统角色)</span>}
        </Space>
      )
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description'
    },
    {
      title: '用户数',
      dataIndex: 'user_count',
      key: 'user_count'
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {!record.is_system && (
            <Popconfirm
              title="确定要删除此角色吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button 
                type="link" 
                danger 
                icon={<DeleteOutlined />}
              >
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="module-header">
        <h2>角色管理</h2>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={handleAdd}
        >
          添加角色
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={roles}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingRole ? '编辑角色' : '添加角色'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={700}
        destroyOnClose={true}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          preserve={false}
        >
          <Form.Item
            name="name"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="请输入角色名称" disabled={editingRole && editingRole.is_system} />
          </Form.Item>

          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="请输入描述" rows={3} />
          </Form.Item>

          <Form.Item
            name="permissionIds"
            label="权限配置"
          >
            <Checkbox.Group style={{ width: '100%' }}>
              <Collapse defaultActiveKey={Object.keys(permissions)}>
                {Object.entries(permissions).map(([module, modulePerms]) => (
                  <Panel header={getModuleName(module)} key={module}>
                    <Space direction="vertical" style={{ width: '100%' }}>
                      {modulePerms.map(perm => (
                        <Checkbox key={perm.id} value={perm.id}>
                          {perm.name}
                          <span style={{ color: '#999', fontSize: '12px', marginLeft: '8px' }}>
                            ({perm.code})
                          </span>
                        </Checkbox>
                      ))}
                    </Space>
                  </Panel>
                ))}
              </Collapse>
            </Checkbox.Group>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                {editingRole ? '更新' : '添加'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

function getModuleName(module) {
  const names = {
    'data_entry': '资料录入',
    'plan_generate': '方案生成',
    'plan_list': '方案清单',
    'system_config': '系统配置',
    'user': '用户管理'
  };
  return names[module] || module;
}

export default RoleManagement;

