import React, { useState, useContext, useRef } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, UploadOutlined, DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { StorageContext } from '../App';
import api from '../services/api';

const { Option } = Select;

const DataEntry = () => {
  const { devices, saveDevices, deviceTypes, brands, loading } = useContext(StorageContext);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const fileInputRef = useRef(null);

  const handleAdd = () => {
    setEditingDevice(null);
    form.resetFields();
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    setEditingDevice(record);
    form.setFieldsValue({
      name: record.name,
      type: record.type,
      brand: record.brand,
      specs: record.specs,
      accessories: record.accessories,
      price: record.price
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteDevice(id);
      await saveDevices();
      message.success('删除成功');
    } catch (error) {
      console.error('Failed to delete device:', error);
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      
      const types = await api.getDeviceTypes();
      const typeRecord = types.find(t => t.name === values.type);
      const typeId = typeRecord ? typeRecord.id : null;
      
      const allBrands = await api.getBrands();
      const brandRecord = allBrands.find(b => b.name === values.brand);
      const brandId = brandRecord ? brandRecord.id : null;
      
      if (!typeId || !brandId) {
        message.error('设备类型或品牌不存在');
        return;
      }

      if (editingDevice) {
        await api.updateDevice(editingDevice.id, {
          name: values.name,
          typeId,
          brandId,
          specs: values.specs || '',
          accessories: values.accessories || '',
          price: values.price || 0
        });
        message.success('修改成功');
      } else {
        await api.addDevice({
          name: values.name,
          typeId,
          brandId,
          specs: values.specs || '',
          accessories: values.accessories || '',
          price: values.price || 0
        });
        message.success('添加成功');
      }

      await saveDevices();
      setIsModalOpen(false);
    } catch (error) {
      console.error('Failed to save device:', error);
      message.error('保存失败');
    }
  };

  const exportDevicesExcel = () => {
    const data = devices.map(d => ({
      '设备名称': d.name || '',
      '设备类型': d.type || '',
      '品牌': d.brand || '',
      '设备参数': d.specs || '',
      '配件信息': d.accessories || '',
      '价格(元)': d.price || 0
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '设备资料');

    const colWidths = [
      { wch: 20 }, { wch: 12 }, { wch: 12 }, { wch: 30 }, { wch: 20 }, { wch: 12 }
    ];
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `设备资料_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  const downloadDeviceImportTemplate = () => {
    const data = [
      ['设备名称', '设备类型', '品牌', '设备参数', '配件信息', '价格(元)'],
      ['示例摄像机', '摄像机', '海康威视', '200万像素，红外夜视', '电源适配器', 500],
      ['示例交换机', '交换机', '华为', '24口千兆', '', 2000],
      ['示例服务器', '服务器', '戴尔', '2CPU，32GB内存', '导轨套件', 15000],
      ['示例显示器', '显示器', '三星', '27寸4K', '壁挂支架', 3000]
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '设备资料导入模板');
    XLSX.writeFile(wb, '设备资料导入模板.xlsx');
  };

  const importDevicesExcel = async (file) => {
    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const types = await api.getDeviceTypes();
        const allBrands = await api.getBrands();
        
        let successCount = 0;

        for (let row of jsonData) {
          const name = row['设备名称'] || row['name'] || '';
          const type = row['设备类型'] || row['type'] || '';
          const brand = row['品牌'] || row['brand'] || '';

          if (!name || !type || !brand) continue;

          const typeRecord = types.find(t => t.name === type);
          const brandRecord = allBrands.find(b => b.name === brand);

          if (typeRecord && brandRecord) {
            await api.addDevice({
              name,
              typeId: typeRecord.id,
              brandId: brandRecord.id,
              specs: row['设备参数'] || row['specs'] || '',
              accessories: row['配件信息'] || row['accessories'] || '',
              price: row['价格(元)'] || row['price'] || 0
            });
            successCount++;
          }
        }

        await saveDevices();
        message.success(`成功导入 ${successCount} 条数据`);
      } catch (err) {
        console.error('Import error:', err);
        message.error('文件解析失败：' + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const filteredDevices = devices.filter(device => {
    const matchSearch = !searchText ||
      device.name?.toLowerCase().includes(searchText.toLowerCase());
    const matchType = !filterType || device.type === filterType;
    const matchBrand = !filterBrand || device.brand === filterBrand;
    return matchSearch && matchType && matchBrand;
  });

  const columns = [
    { title: '设备名称', dataIndex: 'name', key: 'name', width: 150 },
    { title: '设备类型', dataIndex: 'type', key: 'type', width: 100 },
    { title: '品牌', dataIndex: 'brand', key: 'brand', width: 100 },
    { title: '参数', dataIndex: 'specs', key: 'specs', ellipsis: true },
    { title: '配件', dataIndex: 'accessories', key: 'accessories', ellipsis: true },
    {
      title: '价格(元)',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (price) => price ? `¥${Number(price).toLocaleString()}` : '-'
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div className="module-header">
        <h2>资料录入</h2>
        <p>管理系统设备的基础资料</p>
      </div>

      <div className="filter-section">
        <Space wrap>
          <Input
            placeholder="搜索设备名称"
            prefix={<SearchOutlined />}
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            style={{ width: 200 }}
          />
          <Select
            placeholder="设备类型"
            value={filterType || undefined}
            onChange={setFilterType}
            allowClear
            style={{ width: 120 }}
          >
            {deviceTypes.map(t => <Option key={t} value={t}>{t}</Option>)}
          </Select>
          <Select
            placeholder="品牌"
            value={filterBrand || undefined}
            onChange={setFilterBrand}
            allowClear
            style={{ width: 120 }}
          >
            {brands.map(b => <Option key={b} value={b}>{b}</Option>)}
          </Select>
        </Space>
      </div>

      <div className="table-container">
        <div className="action-bar">
          <Space>
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              添加设备
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportDevicesExcel}>
              导出Excel
            </Button>
            <Button icon={<UploadOutlined />} onClick={() => fileInputRef.current.click()}>
              导入Excel
            </Button>
            <Button icon={<DownloadOutlined />} onClick={downloadDeviceImportTemplate}>
              下载导入模板
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx,.xls"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  importDevicesExcel(file);
                  e.target.value = '';
                }
              }}
            />
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={filteredDevices}
          rowKey="id"
          pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }}
          loading={loading}
        />
      </div>

      <Modal
        title={editingDevice ? '编辑设备' : '添加设备'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => setIsModalOpen(false)}
        width={600}
        okText="确定"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="设备类型" rules={[{ required: true, message: '请选择设备类型' }]}>
            <Select placeholder="请选择设备类型">
              {deviceTypes.map(t => <Option key={t} value={t}>{t}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="name" label="设备名称" rules={[{ required: true, message: '请输入设备名称' }]}>
            <Input placeholder="请输入设备名称" />
          </Form.Item>
          <Form.Item name="brand" label="品牌" rules={[{ required: true, message: '请选择品牌' }]}>
            <Select placeholder="请选择品牌">
              {brands.map(b => <Option key={b} value={b}>{b}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="specs" label="参数">
            <Input.TextArea rows={3} placeholder="请输入设备参数" />
          </Form.Item>
          <Form.Item name="accessories" label="配件">
            <Input.TextArea rows={2} placeholder="请输入配件信息" />
          </Form.Item>
          <Form.Item name="price" label="价格(元)">
            <Input type="number" min="0" style={{ width: '100%' }} placeholder="请输入价格" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DataEntry;
