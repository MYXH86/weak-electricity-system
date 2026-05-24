import React, { useState, useContext } from 'react';
import { Card, Row, Col, Button, Modal, Form, Select, Input, InputNumber, message, Space, Collapse, Tag, Table, Empty, Divider, Checkbox } from 'antd';
import { PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { StorageContext } from '../App';
import api from '../services/api';

const { Panel } = Collapse;

const SystemSections = () => {
  const { systems, devices, saveLists } = useContext(StorageContext);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState(null);
  const [selectedDevices, setSelectedDevices] = useState({});
  const [listName, setListName] = useState('');
  const [listDescription, setListDescription] = useState('');
  const [form] = Form.useForm();

  const getDevicesByType = (typeName) => {
    return devices.filter(d => d.type === typeName);
  };

  const openGenerateModal = (system) => {
    setSelectedSystem(system);
    setSelectedDevices({});
    setListName(`${system.name} - 设备清单`);
    setListDescription('');
    
    const initialDevices = {};
    if (system.architecture) {
      system.architecture.forEach((layer, idx) => {
        if (layer.devices && layer.devices.length > 0) {
          layer.devices.forEach(deviceType => {
            const availableDevices = getDevicesByType(deviceType);
            if (availableDevices.length > 0) {
              initialDevices[`${idx}-${deviceType}`] = {};
            }
          });
        }
      });
    }
    setSelectedDevices(initialDevices);
    
    setIsGenerateModalOpen(true);
  };

  const handleDeviceSelection = (key, deviceId, checked) => {
    setSelectedDevices(prev => {
      const newDevices = { ...prev };
      if (checked) {
        if (!newDevices[key]) {
          newDevices[key] = {};
        }
        newDevices[key][deviceId] = 1;
      } else {
        if (newDevices[key]) {
          delete newDevices[key][deviceId];
          if (Object.keys(newDevices[key]).length === 0) {
            delete newDevices[key];
          }
        }
      }
      return newDevices;
    });
  };

  const handleQuantityChange = (key, deviceId, quantity) => {
    setSelectedDevices(prev => {
      const newDevices = { ...prev };
      if (newDevices[key] && newDevices[key][deviceId] !== undefined) {
        newDevices[key][deviceId] = quantity;
      }
      return newDevices;
    });
  };

  const isDeviceSelected = (key, deviceId) => {
    return selectedDevices[key] && selectedDevices[key][deviceId] !== undefined;
  };

  const getSelectedDevicesDetails = () => {
    const selectedDeviceDetails = [];
    
    Object.entries(selectedDevices).forEach(([key, deviceQuantities]) => {
      Object.entries(deviceQuantities).forEach(([deviceId, quantity]) => {
        const device = devices.find(d => d.id === parseInt(deviceId));
        if (device) {
          selectedDeviceDetails.push({
            ...device,
            quantity
          });
        }
      });
    });
    
    return selectedDeviceDetails;
  };

  const calculateTotal = () => {
    const selectedDeviceDetails = getSelectedDevicesDetails();
    return selectedDeviceDetails.reduce((sum, device) => {
      return sum + (device.price || 0) * device.quantity;
    }, 0);
  };

  const handleSaveAsList = async () => {
    try {
      const selectedDeviceDetails = getSelectedDevicesDetails();
      
      if (selectedDeviceDetails.length === 0) {
        message.warning('请至少选择一个设备');
        return;
      }

      const listDevices = selectedDeviceDetails.map(device => ({
        id: device.id,
        quantity: device.quantity || 1,
        notes: ''
      }));

      await api.addDeviceList({
        name: listName,
        systemId: selectedSystem.id,
        description: listDescription,
        devices: listDevices
      });

      setIsGenerateModalOpen(false);
      message.success('方案已保存到方案清单');
      
      // 刷新数据
      const newLists = await api.getDeviceLists();
      saveLists(newLists);
    } catch (error) {
      console.error('Failed to save device list:', error);
      message.error('保存失败');
    }
  };

  const selectedDeviceDetails = getSelectedDevicesDetails();
  const totalPrice = calculateTotal();

  return (
    <div>
      <div className="module-header">
        <h2>方案生成</h2>
        <p>选择系统架构，自动匹配设备库中的设备，生成完整的设备清单</p>
      </div>

      {systems.length === 0 ? (
        <Empty description="暂无系统，请在系统配置中添加系统板块" />
      ) : (
        <Row gutter={[16, 16]}>
          {systems.map((system) => (
            <Col xs={24} sm={12} md={8} key={system.id}>
              <Card 
                title={system.name}
                bordered={true}
                actions={[
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />} 
                    onClick={() => openGenerateModal(system)}
                  >
                    生成方案
                  </Button>
                ]}
              >
                <p style={{ color: '#666', marginBottom: 12 }}>
                  {system.description || '暂无描述'}
                </p>
                
                <Divider style={{ margin: '12px 0' }}>架构层级</Divider>
                
                {system.architecture && system.architecture.length > 0 ? (
                  system.architecture.map((layer, idx) => (
                    <div key={idx} style={{ marginBottom: 12 }}>
                      <Tag color="blue">📦 {layer.layer}</Tag>
                      <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                        关联设备：{layer.devices && layer.devices.length > 0 ? (
                          layer.devices.map((d, i) => (
                            <Tag key={i} color="green" style={{ marginRight: 4 }}>{d}</Tag>
                          ))
                        ) : '暂无'}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ color: '#999', textAlign: 'center' }}>
                    暂无层级架构
                  </div>
                )}
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Modal
        title={`生成方案 - ${selectedSystem?.name}`}
        open={isGenerateModalOpen}
        onCancel={() => setIsGenerateModalOpen(false)}
        width={1200}
        footer={[
          <Button key="cancel" onClick={() => setIsGenerateModalOpen(false)}>
            取消
          </Button>,
          <Button key="save" type="primary" icon={<SaveOutlined />} onClick={handleSaveAsList}>
            保存到方案清单
          </Button>
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item label="清单名称">
                <Input 
                  value={listName} 
                  onChange={e => setListName(e.target.value)}
                  placeholder="请输入清单名称"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="清单描述">
                <Input 
                  value={listDescription} 
                  onChange={e => setListDescription(e.target.value)}
                  placeholder="请输入清单描述"
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>

        <Divider>选择设备</Divider>

        <Collapse accordion>
          {selectedSystem?.architecture?.map((layer, idx) => (
            <Panel 
              header={`📦 ${layer.layer} - ${layer.description || '暂无描述'}`} 
              key={idx}
            >
              {layer.devices && layer.devices.length > 0 ? (
                layer.devices.map((deviceType, dIdx) => {
                  const key = `${idx}-${deviceType}`;
                  const availableDevices = getDevicesByType(deviceType);
                  
                  return (
                    <div key={dIdx} style={{ marginBottom: 16 }}>
                      <Divider orientation="left" style={{ fontSize: 14 }}>
                        <Tag color="green">{deviceType}</Tag>
                        <span style={{ marginLeft: 8, color: '#666', fontSize: 12 }}>
                          (可选设备：{availableDevices.length} 个)
                        </span>
                      </Divider>
                      
                      {availableDevices.length > 0 ? (
                        <Row gutter={[8, 8]}>
                          {availableDevices.map(device => {
                            const isSelected = isDeviceSelected(key, device.id);
                            return (
                              <Col span={24} key={device.id}>
                                <Card 
                                  size="small" 
                                  hoverable
                                  style={{ 
                                    borderColor: isSelected ? '#1890ff' : '#e8e8e8',
                                    backgroundColor: isSelected ? '#f0f7ff' : 'white'
                                  }}
                                >
                                  <Row gutter={16} align="middle">
                                    <Col span={2}>
                                      <Checkbox 
                                        checked={isSelected}
                                        onChange={(e) => handleDeviceSelection(key, device.id, e.target.checked)}
                                      />
                                    </Col>
                                    <Col span={12}>
                                      <div>
                                        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{device.name}</div>
                                        <div style={{ 
                                          fontSize: 12, 
                                          color: '#666', 
                                          display: '-webkit-box',
                                          WebkitLineClamp: 2,
                                          WebkitBoxOrient: 'vertical',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          lineHeight: '1.4',
                                          maxHeight: '2.8em'
                                        }}>
                                          {device.brand} | {device.specs || '暂无参数'}
                                        </div>
                                      </div>
                                    </Col>
                                    <Col span={4}>
                                      <div style={{ color: '#1890ff', fontWeight: 'bold', fontSize: 16 }}>
                                        ¥{device.price ? Number(device.price).toLocaleString() : 0}
                                      </div>
                                    </Col>
                                    <Col span={6}>
                                      {isSelected && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                          <span style={{ fontSize: 12, color: '#666' }}>数量：</span>
                                          <InputNumber
                                            min={1}
                                            max={999}
                                            value={selectedDevices[key]?.[device.id] || 1}
                                            onChange={(value) => handleQuantityChange(key, device.id, value || 1)}
                                            size="small"
                                            style={{ width: 80 }}
                                          />
                                        </div>
                                      )}
                                    </Col>
                                  </Row>
                                </Card>
                              </Col>
                            );
                          })}
                        </Row>
                      ) : (
                        <Empty description={`设备库中暂无该类型设备`} />
                      )}
                    </div>
                  );
                })
              ) : (
                <Empty description="该层级暂无关联设备类型" />
              )}
            </Panel>
          ))}
        </Collapse>

        <Divider>已选设备预览</Divider>

        <Table
          dataSource={selectedDeviceDetails.map((d, idx) => ({ ...d, key: idx }))}
          columns={[
            { title: '设备名称', dataIndex: 'name', key: 'name' },
            { title: '设备类型', dataIndex: 'type', key: 'type' },
            { title: '品牌', dataIndex: 'brand', key: 'brand' },
            { 
              title: '单价(元)', 
              dataIndex: 'price', 
              key: 'price',
              render: (price) => price ? `¥${Number(price).toLocaleString()}` : '-'
            },
            { 
              title: '数量', 
              dataIndex: 'quantity', 
              key: 'quantity',
              width: 80
            },
            { 
              title: '小计(元)', 
              key: 'subtotal',
              width: 120,
              render: (_, record) => {
                const subtotal = (record.price || 0) * record.quantity;
                return <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
                  ¥{subtotal.toLocaleString()}
                </span>;
              }
            }
          ]}
          pagination={false}
          size="small"
          locale={{ emptyText: '暂未选择任何设备' }}
          footer={() => (
            <div style={{ textAlign: 'right', fontSize: 16, fontWeight: 'bold', color: '#1890ff' }}>
              合计：¥{totalPrice.toLocaleString()} | 共 {selectedDeviceDetails.length} 件设备
            </div>
          )}
        />
      </Modal>
    </div>
  );
};

export default SystemSections;
