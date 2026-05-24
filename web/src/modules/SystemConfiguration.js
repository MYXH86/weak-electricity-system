import React, { useState, useContext } from 'react';
import { Card, Row, Col, Button, Modal, Form, Input, message, Tag, Space, Table, Popconfirm, Select } from 'antd';
import {
  VideoCameraOutlined,
  GlobalOutlined,
  SoundOutlined,
  TeamOutlined,
  CustomerServiceOutlined,
  ProjectOutlined,
  SafetyOutlined,
  ArrowUpOutlined,
  EditOutlined,
  PlusOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { StorageContext } from '../App';
import api from '../services/api';

const { TextArea } = Input;
const { Option } = Select;

const iconMap = {
  video: <VideoCameraOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  global: <GlobalOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  sound: <SoundOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  team: <TeamOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  customerService: <CustomerServiceOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  project: <ProjectOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  safety: <SafetyOutlined style={{ fontSize: 48, color: '#1890ff' }} />,
  arrowUp: <ArrowUpOutlined style={{ fontSize: 48, color: '#1890ff' }} />
};

const SystemConfiguration = () => {
  const { systems, saveSystems, deviceTypes, saveDeviceTypes, brands, saveBrands, devices, loading } = useContext(StorageContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSystem, setEditingSystem] = useState(null);
  const [isAddSystemModalOpen, setIsAddSystemModalOpen] = useState(false);
  const [form] = Form.useForm();
  const [addForm] = Form.useForm();
  const [newDeviceType, setNewDeviceType] = useState('');
  const [newBrand, setNewBrand] = useState('');
  const [editingArchitecture, setEditingArchitecture] = useState([]);

  const handleEdit = (system) => {
    setEditingSystem(system);
    setEditingArchitecture(system.architecture ? [...system.architecture] : []);
    form.setFieldsValue({
      name: system.name,
      icon: system.icon || 'project',
      description: system.description
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await api.updateSystem(editingSystem.id, {
        name: values.name,
        icon: values.icon || 'project',
        description: values.description,
        architecture: editingArchitecture
      });
      await saveSystems();
      setIsModalOpen(false);
      setEditingArchitecture([]);
      message.success('配置更新成功');
    } catch (error) {
      console.error('Failed to update system:', error);
      message.error('更新失败');
    }
  };

  const addLayer = () => {
    setEditingArchitecture([
      ...editingArchitecture,
      { layer: '', description: '', devices: [] }
    ]);
  };

  const removeLayer = (index) => {
    const newArchitecture = [...editingArchitecture];
    newArchitecture.splice(index, 1);
    setEditingArchitecture(newArchitecture);
  };

  const updateLayer = (index, field, value) => {
    const newArchitecture = [...editingArchitecture];
    newArchitecture[index][field] = value;
    setEditingArchitecture(newArchitecture);
  };

  const updateLayerDevices = (index, devices) => {
    const newArchitecture = [...editingArchitecture];
    newArchitecture[index].devices = devices;
    setEditingArchitecture(newArchitecture);
  };

  const addDeviceType = async () => {
    if (!newDeviceType.trim()) {
      message.warning('请输入设备类型');
      return;
    }
    if (deviceTypes.includes(newDeviceType.trim())) {
      message.warning('该类型已存在');
      return;
    }
    try {
      await api.addDeviceType(newDeviceType.trim());
      await saveDeviceTypes();
      setNewDeviceType('');
      message.success('添加成功');
    } catch (error) {
      console.error('Failed to add device type:', error);
      message.error('添加失败');
    }
  };

  const removeDeviceType = async (name) => {
    try {
      const types = await api.getDeviceTypes();
      const type = types.find(t => t.name === name);
      if (type) {
        await api.deleteDeviceType(type.id);
        await saveDeviceTypes();
        message.success('删除成功');
      }
    } catch (error) {
      console.error('Failed to remove device type:', error);
      message.error('删除失败');
    }
  };

  const addBrand = async () => {
    if (!newBrand.trim()) {
      message.warning('请输入品牌名称');
      return;
    }
    if (brands.includes(newBrand.trim())) {
      message.warning('该品牌已存在');
      return;
    }
    try {
      await api.addBrand(newBrand.trim());
      await saveBrands();
      setNewBrand('');
      message.success('添加成功');
    } catch (error) {
      console.error('Failed to add brand:', error);
      message.error('添加失败');
    }
  };

  const removeBrand = async (name) => {
    try {
      const allBrands = await api.getBrands();
      const brand = allBrands.find(b => b.name === name);
      if (brand) {
        await api.deleteBrand(brand.id);
        await saveBrands();
        message.success('删除成功');
      }
    } catch (error) {
      console.error('Failed to remove brand:', error);
      message.error('删除失败');
    }
  };

  const handleAddSystem = () => {
    setEditingArchitecture([]);
    addForm.resetFields();
    setIsAddSystemModalOpen(true);
  };

  const submitAddSystem = async () => {
    try {
      const values = await addForm.validateFields();
      await api.addSystem({
        name: values.name.trim(),
        icon: values.icon || 'project',
        description: values.description.trim(),
        architecture: editingArchitecture
      });
      await saveSystems();
      setIsAddSystemModalOpen(false);
      setEditingArchitecture([]);
      message.success('添加成功');
    } catch (error) {
      console.error('Failed to add system:', error);
      message.error('添加失败');
    }
  };

  const handleDeleteSystem = async (systemId) => {
    try {
      await api.deleteSystem(systemId);
      await saveSystems();
      message.success('删除成功');
    } catch (error) {
      console.error('Failed to delete system:', error);
      message.error('删除失败');
    }
  };

  const getSystemDevices = (systemId) => {
    const system = systems.find(s => s.id === systemId);
    if (!system || !system.architecture) return [];
    const deviceTypesInSystem = system.architecture.flatMap(layer => layer.devices || []);
    return devices.filter(d => deviceTypesInSystem.includes(d.type));
  };

  const renderArchitectureForm = (isEditing = false) => {
    return (
      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h4 style={{ margin: 0 }}>架构模板</h4>
          <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={addLayer}>
            添加层级
          </Button>
        </div>
        {editingArchitecture.length === 0 ? (
          <div style={{ color: '#999', textAlign: 'center', padding: '20px 0' }}>
            暂无层级，点击上方按钮添加
          </div>
        ) : (
          editingArchitecture.map((layer, idx) => (
            <div key={idx} style={{ border: '1px solid #e8e8e8', borderRadius: 4, padding: 12, marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
                  📦 {layer.layer || `第${idx + 1}层`}
                </span>
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() => removeLayer(idx)}
                />
              </div>
              <Form.Item label="层级名称" required style={{ marginBottom: 8 }}>
                <Input
                  placeholder="如：前端设备层、传输层等"
                  value={layer.layer}
                  onChange={(e) => updateLayer(idx, 'layer', e.target.value)}
                />
              </Form.Item>
              <Form.Item label="层级描述" style={{ marginBottom: 8 }}>
                <TextArea
                  rows={2}
                  placeholder="请输入层级描述"
                  value={layer.description}
                  onChange={(e) => updateLayer(idx, 'description', e.target.value)}
                />
              </Form.Item>
              <Form.Item label="关联设备类型">
                <Select
                  mode="multiple"
                  placeholder="选择该层级关联的设备类型"
                  value={layer.devices}
                  onChange={(devices) => updateLayerDevices(idx, devices)}
                  allowClear
                  style={{ width: '100%' }}
                >
                  {deviceTypes.map(type => (
                    <Option key={type} value={type}>{type}</Option>
                  ))}
                </Select>
              </Form.Item>
            </div>
          ))
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="module-header">
        <h2>系统配置</h2>
        <p>配置各系统板块的详细内容与架构模板</p>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>设备类型管理</h3>
        <Space.Compact style={{ width: '100%', maxWidth: 300, marginBottom: 16 }}>
          <Input
            placeholder="输入新设备类型"
            value={newDeviceType}
            onChange={e => setNewDeviceType(e.target.value)}
            onPressEnter={addDeviceType}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={addDeviceType}>添加类型</Button>
        </Space.Compact>
        <Table
          dataSource={deviceTypes.map((type, idx) => ({ key: type, index: idx + 1, name: type }))}
          columns={[
            { title: '序号', dataIndex: 'index', key: 'index', width: 80 },
            { title: '设备类型', dataIndex: 'name', key: 'name' },
            {
              title: '操作',
              key: 'action',
              width: 100,
              render: (_, record) => (
                <Popconfirm
                  title="确认删除？"
                  onConfirm={() => removeDeviceType(record.name)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button type="link" danger size="small" icon={<DeleteOutlined />}>
                    删除
                  </Button>
                </Popconfirm>
              )
            }
          ]}
          pagination={false}
          size="small"
          loading={loading}
        />
        <div style={{ marginTop: 12, color: '#666', fontSize: 12 }}>共 {deviceTypes.length} 个设备类型</div>
      </Card>

      <Card style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>品牌管理</h3>
        <Space.Compact style={{ width: '100%', maxWidth: 300, marginBottom: 16 }}>
          <Input
            placeholder="输入新品牌名称"
            value={newBrand}
            onChange={e => setNewBrand(e.target.value)}
            onPressEnter={addBrand}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={addBrand}>添加品牌</Button>
        </Space.Compact>
        <Table
          dataSource={brands.map((brand, idx) => ({ key: brand, index: idx + 1, name: brand }))}
          columns={[
            { title: '序号', dataIndex: 'index', key: 'index', width: 80 },
            { title: '品牌名称', dataIndex: 'name', key: 'name' },
            {
              title: '操作',
              key: 'action',
              width: 100,
              render: (_, record) => (
                <Popconfirm
                  title="确认删除？"
                  onConfirm={() => removeBrand(record.name)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button type="link" danger size="small" icon={<DeleteOutlined />}>
                    删除
                  </Button>
                </Popconfirm>
              )
            }
          ]}
          pagination={false}
          size="small"
          loading={loading}
        />
        <div style={{ marginTop: 12, color: '#666', fontSize: 12 }}>共 {brands.length} 个品牌</div>
      </Card>

      <h3 style={{ marginBottom: 16 }}>系统板块配置</h3>
      <Button type="primary" icon={<PlusOutlined />} onClick={handleAddSystem} style={{ marginBottom: 16 }}>
        添加系统板块
      </Button>
      <Row gutter={[16, 16]}>
        {systems.map((system) => (
          <Col xs={24} sm={12} md={8} lg={6} key={system.id}>
            <Card
              className="system-card"
              cover={
                <div style={{ position: 'relative', padding: 32, textAlign: 'center', background: '#fafafa' }}>
                  <Popconfirm
                    title="确认删除？"
                    onConfirm={() => handleDeleteSystem(system.id)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      style={{ position: 'absolute', top: 8, right: 8 }}
                    />
                  </Popconfirm>
                  {iconMap[system.icon] || <ProjectOutlined style={{ fontSize: 48, color: '#1890ff' }} />}
                </div>
              }
              actions={[
                <Button type="text" icon={<EditOutlined />} onClick={() => handleEdit(system)} key="edit">
                  编辑配置
                </Button>
              ]}
            >
              <Card.Meta
                title={system.name}
                description={
                  <div>
                    <p style={{ color: '#666', fontSize: 13, marginBottom: 8, minHeight: 40 }}>
                      {system.description}
                    </p>
                    <Tag color="green">{getSystemDevices(system.id).length} 个关联设备</Tag>
                    <div style={{ marginTop: 8, fontSize: 11, color: '#999' }}>
                      架构层级: {system.architecture ? system.architecture.length : 0} 层
                    </div>
                  </div>
                }
              />
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        title={`编辑 - ${editingSystem?.name}`}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setIsModalOpen(false);
          setEditingArchitecture([]);
        }}
        width={700}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="系统名称"
            rules={[{ required: true, message: '请输入系统名称' }]}
          >
            <Input placeholder="请输入系统名称" />
          </Form.Item>
          <Form.Item
            name="icon"
            label="系统图标"
          >
            <Select placeholder="选择图标">
              <Option value="project">项目图标</Option>
              <Option value="video">视频图标</Option>
              <Option value="global">网络图标</Option>
              <Option value="sound">声音图标</Option>
              <Option value="team">团队图标</Option>
              <Option value="customerService">客服图标</Option>
              <Option value="safety">安全图标</Option>
              <Option value="arrowUp">向上箭头</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="description"
            label="系统描述"
            rules={[{ required: true, message: '请输入系统描述' }]}
          >
            <TextArea rows={3} placeholder="请输入系统描述" />
          </Form.Item>

          {renderArchitectureForm(true)}
        </Form>
      </Modal>

      <Modal
        title="添加系统板块"
        open={isAddSystemModalOpen}
        onOk={submitAddSystem}
        onCancel={() => {
          setIsAddSystemModalOpen(false);
          setEditingArchitecture([]);
        }}
        width={700}
        okText="添加"
        cancelText="取消"
      >
        <Form form={addForm} layout="vertical">
          <Form.Item
            name="name"
            label="系统名称"
            rules={[{ required: true, message: '请输入系统名称' }]}
          >
            <Input placeholder="请输入系统名称" />
          </Form.Item>
          <Form.Item
            name="icon"
            label="系统图标"
          >
            <Select placeholder="选择图标" defaultValue="project">
              <Option value="project">项目图标</Option>
              <Option value="video">视频图标</Option>
              <Option value="global">网络图标</Option>
              <Option value="sound">声音图标</Option>
              <Option value="team">团队图标</Option>
              <Option value="customerService">客服图标</Option>
              <Option value="safety">安全图标</Option>
              <Option value="arrowUp">向上箭头</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="description"
            label="系统描述"
            rules={[{ required: true, message: '请输入系统描述' }]}
          >
            <TextArea rows={3} placeholder="请输入系统描述" />
          </Form.Item>

          {renderArchitectureForm(false)}
        </Form>
      </Modal>
    </div>
  );
};

export default SystemConfiguration;
