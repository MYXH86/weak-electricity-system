import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Space, message, Upload, Modal, Popconfirm, Tag, Typography } from 'antd';
import { DatabaseOutlined, SaveOutlined, UploadOutlined, DownloadOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Title } = Typography;

const DatabaseManagement = () => {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [restoreModalVisible, setRestoreModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    loadBackups();
  }, []);

  const loadBackups = async () => {
    try {
      setLoading(true);
      const data = await api.getDatabaseBackups();
      setBackups(data);
    } catch (error) {
      console.error('加载备份列表失败:', error);
      message.error('加载备份列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBackup = async () => {
    try {
      setCreatingBackup(true);
      const result = await api.createDatabaseBackup();
      message.success(result.message || '备份创建成功');
      await loadBackups();
    } catch (error) {
      console.error('创建备份失败:', error);
      message.error(error.message || '创建备份失败');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleDeleteBackup = async (filename) => {
    try {
      await api.deleteDatabaseBackup(filename);
      message.success('备份删除成功');
      await loadBackups();
    } catch (error) {
      console.error('删除备份失败:', error);
      message.error(error.message || '删除备份失败');
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      message.warning('请选择要恢复的SQL文件');
      return;
    }

    try {
      setRestoring(true);
      const result = await api.restoreDatabase(selectedFile);
      message.success(result.message || '数据库恢复成功');
      setRestoreModalVisible(false);
      setSelectedFile(null);
    } catch (error) {
      console.error('恢复备份失败:', error);
      message.error(error.message || '恢复备份失败');
    } finally {
      setRestoring(false);
    }
  };

  const columns = [
    {
      title: '文件名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '大小',
      dataIndex: 'sizeFormatted',
      key: 'size',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<DownloadOutlined />}
            onClick={() => window.open(record.downloadUrl, '_blank')}
          >
            下载
          </Button>
          <Popconfirm
            title="确定要删除这个备份吗？"
            onConfirm={() => handleDeleteBackup(record.name)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="module-header">
        <Title level={2} style={{ margin: 0 }}>
          数据库管理
        </Title>
      </div>

      <Card style={{ marginTop: 16 }}>
        <Space style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleCreateBackup}
            loading={creatingBackup}
          >
            创建备份
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={loadBackups}
            loading={loading}
          >
            刷新列表
          </Button>
          <Button
            icon={<UploadOutlined />}
            onClick={() => setRestoreModalVisible(true)}
          >
            恢复备份
          </Button>
        </Space>

        <Table
          columns={columns}
          dataSource={backups}
          rowKey="name"
          loading={loading}
          locale={{ emptyText: '暂无备份文件' }}
        />
      </Card>

      <Modal
        title="恢复数据库"
        open={restoreModalVisible}
        onCancel={() => {
          setRestoreModalVisible(false);
          setSelectedFile(null);
        }}
        footer={[
          <Button key="cancel" onClick={() => setRestoreModalVisible(false)}>
            取消
          </Button>,
          <Button
            key="restore"
            type="primary"
            onClick={handleRestore}
            loading={restoring}
            disabled={!selectedFile}
          >
            恢复
          </Button>,
        ]}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <div>
            <p>请选择要恢复的SQL备份文件：</p>
            <Upload
              beforeUpload={(file) => {
                setSelectedFile(file);
                return false; // 阻止自动上传
              }}
              fileList={selectedFile ? [{ uid: '1', name: selectedFile.name, status: 'done' }] : []}
              accept=".sql"
            >
              <Button icon={<UploadOutlined />}>选择SQL文件</Button>
            </Upload>
          </div>
          {selectedFile && (
            <div style={{ marginTop: 8 }}>
              <Tag color="blue">已选择: {selectedFile.name}</Tag>
            </div>
          )}
          <div style={{ marginTop: 16, padding: 16, background: '#fffbe6', border: '1px solid #ffe58f', borderRadius: 4 }}>
            <p style={{ color: '#faad14', margin: 0 }}>
              <strong>警告：</strong>恢复操作将覆盖当前数据库的所有数据，请确保已做好备份！
            </p>
          </div>
        </Space>
      </Modal>
    </div>
  );
};

export default DatabaseManagement;
