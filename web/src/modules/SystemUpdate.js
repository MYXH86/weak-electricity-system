import React, { useState, useEffect } from 'react';
import { Card, Button, Upload, message, Modal, Descriptions, Spin, Alert, Typography } from 'antd';
import { CloudUploadOutlined, RocketOutlined, SyncOutlined, CheckCircleOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Title, Text } = Typography;
const { Dragger } = Upload;

const SystemUpdate = () => {
  const [loading, setLoading] = useState(false);
  const [versionInfo, setVersionInfo] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [backupFirst, setBackupFirst] = useState(true);
  const [restartAfter, setRestartAfter] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [updateLog, setUpdateLog] = useState('');

  useEffect(() => {
    loadVersionInfo();
  }, []);

  const loadVersionInfo = async () => {
    try {
      const data = await api.getSystemVersion();
      setVersionInfo(data);
    } catch (error) {
      console.error('获取版本信息失败:', error);
    }
  };

  const handleUpload = async (file) => {
    if (!file.name.endsWith('.zip')) {
      message.error('请上传ZIP格式的更新包');
      return false;
    }
    
    setSelectedFile(file);
    message.success('更新包已选择，点击"开始更新"进行更新');
    return false;
  };

  const handleUpdate = async () => {
    if (!selectedFile) {
      message.warning('请先选择更新包');
      return;
    }

    try {
      setUpdating(true);
      setUpdateLog('');
      setUpdateModalVisible(true);

      const formData = new FormData();
      formData.append('updatePackage', selectedFile);

      await api.uploadUpdatePackage(formData);
      setUpdateLog(prev => prev + '✅ 更新包上传成功\n\n');

      const response = await api.applySystemUpdate({
        backupFirst,
        restartAfter
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        setUpdateLog(prev => prev + chunk);
      }

      message.success('更新完成！');
    } catch (error) {
      console.error('更新失败:', error);
      message.error(error.message || '更新失败');
      setUpdateLog(prev => prev + '\n❌ 更新失败: ' + (error.message || '未知错误'));
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <Title level={3}>系统更新</Title>
      
      <Card style={{ marginBottom: 20 }}>
        <Descriptions bordered column={2}>
          <Descriptions.Item label="系统名称">
            {versionInfo?.name || '弱电智能化方案系统'}
          </Descriptions.Item>
          <Descriptions.Item label="当前版本">
            <Text strong style={{ fontSize: '16px', color: '#1890ff' }}>
              {versionInfo?.version || '1.0.0'}
            </Text>
          </Descriptions.Item>
          <Descriptions.Item label="最后更新时间" span={2}>
            {versionInfo?.updatedAt ? new Date(versionInfo.updatedAt).toLocaleString() : '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="上传更新包">
        <Dragger
          fileList={selectedFile ? [selectedFile] : []}
          beforeUpload={handleUpload}
          accept=".zip"
          multiple={false}
        >
          <p className="ant-upload-drag-icon">
            <CloudUploadOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
          </p>
          <p className="ant-upload-text">点击或拖拽更新包到此处上传</p>
          <p className="ant-upload-hint">
            支持 .zip 格式，文件大小不超过 100MB
          </p>
        </Dragger>

        <div style={{ marginTop: 24, padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
          <Text strong>更新包说明：</Text>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>更新包必须包含完整的项目结构</li>
            <li>系统会自动备份数据库配置文件</li>
            <li>更新后建议重启服务</li>
          </ul>
        </div>
      </Card>

      <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
        <Button
          type="primary"
          size="large"
          icon={<RocketOutlined />}
          onClick={() => setUpdateModalVisible(true)}
          disabled={!selectedFile || updating}
          loading={updating}
        >
          {updating ? '更新中...' : '开始更新'}
        </Button>
        
        <Button
          size="large"
          icon={<SyncOutlined />}
          onClick={loadVersionInfo}
          disabled={updating}
        >
          刷新信息
        </Button>
      </div>

      <Modal
        title={
          <span>
            <RocketOutlined /> 系统更新
          </span>
        }
        open={updateModalVisible}
        onOk={handleUpdate}
        onCancel={() => {
          if (!updating) {
            setUpdateModalVisible(false);
            setUpdateLog('');
          }
        }}
        confirmLoading={updating}
        width={700}
        okText="确认更新"
        cancelText="取消"
        maskClosable={!updating}
        closable={!updating}
      >
        {!updating ? (
          <div>
            <Alert
              message="更新说明"
              description="请确认以下选项，然后点击确认更新"
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
            />
            
            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={backupFirst}
                    onChange={(e) => setBackupFirst(e.target.checked)}
                    style={{ marginRight: 8 }}
                  />
                  先备份当前版本（推荐）
                </label>
              </div>
              <div>
                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={restartAfter}
                    onChange={(e) => setRestartAfter(e.target.checked)}
                    style={{ marginRight: 8 }}
                  />
                  更新后重启服务
                </label>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <Spin tip="正在更新..." />
            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: '#f5f5f5',
                borderRadius: 4,
                maxHeight: 400,
                overflowY: 'auto',
                fontFamily: 'monospace',
                whiteSpace: 'pre-wrap'
              }}
            >
              {updateLog || '正在初始化更新...'}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SystemUpdate;
