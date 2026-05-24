import { useState, useContext } from 'react';
import { Table, Button, Modal, message } from 'antd';
import { EyeOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { StorageContext } from '../App';

const DeviceListManagement = () => {
  const { lists } = useContext(StorageContext);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [currentList, setCurrentList] = useState(null);

  const handleView = async (list) => {
    setCurrentList(list);
    setViewModalVisible(true);
  };

  const handleExport = () => {
    if (!currentList) return;
    
    const headers = ['设备名称', '设备类型', '品牌', '设备参数', '数量', '单价(元)', '小计(元)', '备注'];
    const data = currentList.devices.map(d => [
      d.name,
      d.type,
      d.brand,
      d.specs_full || d.specs || '',
      d.quantity,
      d.price,
      (d.quantity * d.price).toFixed(2),
      d.notes
    ]);
    
    const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);
    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 15 },
      { wch: 10 },
      { wch: 30 },
      { wch: 8 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 }
    ];
    
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '设备清单');
    XLSX.writeFile(workbook, `${currentList.name}.xlsx`);
    message.success('导出成功');
  };

  const columns = [
    { title: '清单名称', dataIndex: 'name', key: 'name' },
    { title: '所属系统', dataIndex: 'system_name', key: 'system_name' },
    { title: '设备数量', dataIndex: 'devices', key: 'devices', render: (devices) => devices?.length || 0 },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at' },
    { 
      title: '操作', 
      key: 'action',
      render: (_, record) => (
        <div>
          <Button icon={<EyeOutlined />} onClick={() => handleView(record)}>查看</Button>
          <Button icon={<EditOutlined />} style={{ marginLeft: 8 }}>编辑</Button>
          <Button icon={<DeleteOutlined />} style={{ marginLeft: 8 }} danger>删除</Button>
        </div>
      )
    }
  ];

  const viewColumns = [
    { title: '设备名称', dataIndex: 'name', key: 'name' },
    { title: '设备类型', dataIndex: 'type', key: 'type' },
    { title: '品牌', dataIndex: 'brand', key: 'brand' },
    { 
      title: '设备参数', 
      dataIndex: 'specs', 
      key: 'specs',
      width: 200,
      render: (text, record) => (
        <div 
          title={record.specs_full || text}
          style={{
            maxHeight: '60px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            whiteSpace: 'normal',
            cursor: 'help',
            fontSize: '12px',
            color: '#666'
          }}
        >
          {text}
        </div>
      )
    },
    { title: '数量', dataIndex: 'quantity', key: 'quantity' },
    { title: '单价(元)', dataIndex: 'price', key: 'price' },
    { title: '小计(元)', key: 'subtotal', render: (_, record) => (record.quantity * record.price).toFixed(2) },
    { title: '备注', dataIndex: 'notes', key: 'notes' }
  ];

  return (
    <div>
      <h2>设备清单管理</h2>
      <Button type="primary" style={{ marginBottom: 16 }}>添加清单</Button>
      <Table 
        columns={columns} 
        dataSource={lists} 
        rowKey="id" 
        pagination={{ pageSize: 10 }}
      />
      
      <Modal
        title={currentList?.name}
        visible={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={[
          <Button key="export" type="primary" onClick={handleExport}>导出Excel</Button>,
          <Button key="close" onClick={() => setViewModalVisible(false)}>关闭</Button>
        ]}
        width={1000}
        destroyOnClose
      >
        <Table 
          columns={viewColumns} 
          dataSource={currentList?.devices} 
          rowKey="id" 
          pagination={false}
          scroll={{ x: 'max-content' }}
        />
      </Modal>
    </div>
  );
};

export default DeviceListManagement;
