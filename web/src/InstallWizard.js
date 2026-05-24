import React, { useState, useEffect } from 'react';
import { Layout, Card, Steps, Button, Form, Input, Select, message, Alert, Spin, Space, Typography, Result, Tag, Progress } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined, DatabaseOutlined, EnvironmentOutlined, SettingOutlined, RocketOutlined, UserOutlined } from '@ant-design/icons';

const { Content } = Layout;
const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const API_BASE = '/api';

const InstallWizard = ({ onInstallComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState(null);
  const [dbConfig, setDbConfig] = useState({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '',
    database: '弱电智能化方案系统'
  });
  const [adminConfig, setAdminConfig] = useState({
    username: 'admin',
    password: 'admin123',
    confirmPassword: 'admin123',
    realName: '系统管理员',
    email: ''
  });
  const [dbTested, setDbTested] = useState(false);
  const [dbTestResult, setDbTestResult] = useState(null);
  const [stepProgress, setStepProgress] = useState({
    env: false,
    db: false,
    admin: false,
    install: false,
    complete: false
  });

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    try {
      setChecking(true);
      const res = await fetch(`${API_BASE}/install/status`);
      const data = await res.json();
      setStatus(data);
      
      if (data.installed) {
        setTimeout(() => onInstallComplete(), 1500);
      }
    } catch (error) {
      console.error('Check status failed:', error);
    } finally {
      setChecking(false);
      setLoading(false);
    }
  };

  const testDatabase = async () => {
    try {
      const res = await fetch(`${API_BASE}/install/test-db`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig)
      });
      const data = await res.json();
      setDbTestResult(data);
      setDbTested(true);
      
      if (data.success) {
        message.success('数据库连接成功！');
      } else {
        message.error('数据库连接失败：' + data.error);
      }
    } catch (error) {
      message.error('连接测试失败');
    }
  };

  const doInstall = async () => {
    try {
      // 验证管理员密码
      if (adminConfig.password !== adminConfig.confirmPassword) {
        message.error('两次输入的密码不一致！');
        return;
      }
      
      if (adminConfig.password.length < 6) {
        message.error('密码长度至少6位！');
        return;
      }

      setStepProgress(p => ({ ...p, db: true }));
      
      const createRes = await fetch(`${API_BASE}/install/create-db`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig)
      });
      const createData = await createRes.json();
      
      if (!createData.success) {
        throw new Error('创建数据库失败：' + createData.error);
      }

      setStepProgress(p => ({ ...p, admin: true }));
      
      const initRes = await fetch(`${API_BASE}/install/init-tables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig)
      });
      const initData = await initRes.json();
      
      if (!initData.success) {
        throw new Error('初始化表失败：' + initData.error);
      }

      setStepProgress(p => ({ ...p, install: true }));
      
      const insertRes = await fetch(`${API_BASE}/install/insert-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...dbConfig, 
          adminConfig: {
            username: adminConfig.username,
            password: adminConfig.password,
            realName: adminConfig.realName,
            email: adminConfig.email
          }
        })
      });
      const insertData = await insertRes.json();
      
      if (!insertData.success) {
        throw new Error('插入数据失败：' + insertData.error);
      }

      await fetch(`${API_BASE}/install/write-config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dbConfig)
      });

      await fetch(`${API_BASE}/install/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      setStepProgress(p => ({ ...p, complete: true }));
      setCurrentStep(4);

    } catch (error) {
      message.error('安装失败：' + error.message);
    }
  };

  const getStatusIcon = (ok) => {
    if (ok === undefined) return <LoadingOutlined style={{ color: '#1890ff' }} />;
    return ok ? <CheckCircleOutlined style={{ color: '#52c41a' }} /> : <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
  };

  const stepTitles = ['环境检查', '数据库配置', '管理员配置', '安装系统', '完成'];

  if (loading || checking) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
        <Content style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <Spin size="large" />
            <div style={{ marginTop: 16 }}>检查系统状态...</div>
          </div>
        </Content>
      </Layout>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Content style={{ maxWidth: 800, margin: '40px auto', padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2}>弱电智能化方案系统</Title>
          <Text type="secondary">安装向导</Text>
        </div>

        <Card>
          <Steps
            current={currentStep}
            items={stepTitles.map((title, idx) => ({
              title,
              icon: idx === 0 ? <EnvironmentOutlined /> : 
                    idx === 1 ? <DatabaseOutlined /> : 
                    idx === 2 ? <UserOutlined /> : 
                    idx === 3 ? <SettingOutlined /> : <RocketOutlined />
            }))}
            style={{ marginBottom: 32 }}
          />

          {currentStep === 0 && (
            <div>
              <Title level={4} style={{ marginBottom: 24 }}>环境检查</Title>
              
              {status && (
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                  <Card size="small">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>Node.js 版本</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Tag color={status.nodeVersion.ok ? 'green' : 'red'}>{status.nodeVersion.version}</Tag>
                        {getStatusIcon(status.nodeVersion.ok)}
                      </div>
                    </div>
                    {!status.nodeVersion.ok && (
                      <Alert type="error" message="需要 Node.js 14 或更高版本" style={{ marginTop: 8 }} />
                    )}
                  </Card>

                  <Card size="small">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>依赖包</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {status.dependencies.ok ? (
                          <Tag color="green">已安装</Tag>
                        ) : (
                          <Tag color="orange">需要安装</Tag>
                        )}
                        {getStatusIcon(status.dependencies.ok)}
                      </div>
                    </div>
                    {status.dependencies.missing && status.dependencies.missing.length > 0 && (
                      <Alert 
                        type="warning" 
                        message={`缺少依赖包：${status.dependencies.missing.slice(0, 3).join(', ')}...`} 
                        style={{ marginTop: 8 }} 
                      />
                    )}
                  </Card>
                </Space>
              )}

              <div style={{ marginTop: 32, textAlign: 'right' }}>
                <Button 
                  type="primary" 
                  onClick={() => setCurrentStep(1)}
                  disabled={!status?.nodeVersion.ok}
                >
                  下一步
                </Button>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <div>
              <Title level={4} style={{ marginBottom: 24 }}>数据库配置</Title>
              
              <Form layout="vertical">
                <Form.Item label="数据库主机">
                  <Input 
                    value={dbConfig.host} 
                    onChange={(e) => setDbConfig({ ...dbConfig, host: e.target.value })}
                    placeholder="localhost"
                  />
                </Form.Item>

                <Form.Item label="数据库端口">
                  <Input 
                    type="number" 
                    value={dbConfig.port} 
                    onChange={(e) => setDbConfig({ ...dbConfig, port: parseInt(e.target.value) })}
                    placeholder="3306"
                  />
                </Form.Item>

                <Form.Item label="数据库用户">
                  <Input 
                    value={dbConfig.user} 
                    onChange={(e) => setDbConfig({ ...dbConfig, user: e.target.value })}
                    placeholder="root"
                  />
                </Form.Item>

                <Form.Item label="数据库密码">
                  <Input.Password 
                    value={dbConfig.password} 
                    onChange={(e) => setDbConfig({ ...dbConfig, password: e.target.value })}
                    placeholder="请输入数据库密码"
                  />
                </Form.Item>

                <Form.Item label="数据库名称">
                  <Input 
                    value={dbConfig.database} 
                    onChange={(e) => setDbConfig({ ...dbConfig, database: e.target.value })}
                    placeholder="弱电智能化方案系统"
                  />
                </Form.Item>

                {dbTested && dbTestResult && (
                  <Alert 
                    type={dbTestResult.success ? 'success' : 'error'} 
                    message={dbTestResult.success ? '数据库连接成功！' : '连接失败：' + dbTestResult.error}
                    style={{ marginBottom: 16 }}
                  />
                )}
              </Form>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                <Space>
                  <Button onClick={() => setCurrentStep(0)}>上一步</Button>
                  <Button onClick={testDatabase}>测试连接</Button>
                </Space>
                <Button 
                  type="primary" 
                  onClick={() => setCurrentStep(2)}
                  disabled={!dbTested || !dbTestResult?.success}
                >
                  下一步
                </Button>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div>
              <Title level={4} style={{ marginBottom: 24 }}>管理员账户配置</Title>
              
              <Form layout="vertical">
                <Form.Item 
                  label="管理员用户名" 
                  required
                  rules={[{ required: true, message: '请输入用户名' }]}
                >
                  <Input 
                    prefix={<UserOutlined />}
                    value={adminConfig.username} 
                    onChange={(e) => setAdminConfig({ ...adminConfig, username: e.target.value })}
                    placeholder="admin"
                  />
                </Form.Item>

                <Form.Item 
                  label="管理员密码" 
                  required
                  rules={[{ required: true, message: '请输入密码' }]}
                >
                  <Input.Password 
                    value={adminConfig.password} 
                    onChange={(e) => setAdminConfig({ ...adminConfig, password: e.target.value })}
                    placeholder="请输入密码 (至少6位)"
                  />
                </Form.Item>

                <Form.Item 
                  label="确认密码" 
                  required
                  rules={[{ required: true, message: '请确认密码' }]}
                >
                  <Input.Password 
                    value={adminConfig.confirmPassword} 
                    onChange={(e) => setAdminConfig({ ...adminConfig, confirmPassword: e.target.value })}
                    placeholder="请再次输入密码"
                  />
                </Form.Item>

                <Form.Item label="真实姓名">
                  <Input 
                    value={adminConfig.realName} 
                    onChange={(e) => setAdminConfig({ ...adminConfig, realName: e.target.value })}
                    placeholder="系统管理员"
                  />
                </Form.Item>

                <Form.Item label="邮箱（可选）">
                  <Input 
                    value={adminConfig.email} 
                    onChange={(e) => setAdminConfig({ ...adminConfig, email: e.target.value })}
                    placeholder="admin@example.com"
                  />
                </Form.Item>

                <Alert 
                  type="info" 
                  message="请妥善保管管理员账户信息，这将是系统的唯一初始管理员" 
                  showIcon
                />
              </Form>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
                <Button onClick={() => setCurrentStep(1)}>上一步</Button>
                <Button 
                  type="primary" 
                  onClick={() => setCurrentStep(3)}
                  disabled={!adminConfig.username || !adminConfig.password || adminConfig.password !== adminConfig.confirmPassword || adminConfig.password.length < 6}
                >
                  下一步
                </Button>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <Title level={4} style={{ marginBottom: 24 }}>安装系统</Title>
              
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                <Card size="small">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>创建数据库</span>
                    {getStatusIcon(stepProgress.db)}
                  </div>
                </Card>

                <Card size="small">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>初始化数据表</span>
                    {getStatusIcon(stepProgress.admin)}
                  </div>
                </Card>

                <Card size="small">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>创建管理员账户</span>
                    {getStatusIcon(stepProgress.install)}
                  </div>
                </Card>

                <Card size="small">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>写入配置文件</span>
                    {getStatusIcon(stepProgress.complete)}
                  </div>
                </Card>
              </Space>

              {!stepProgress.db && (
                <div style={{ marginTop: 32, textAlign: 'center' }}>
                  <Button 
                    type="primary" 
                    size="large"
                    onClick={doInstall}
                    icon={<RocketOutlined />}
                  >
                    开始安装
                  </Button>
                </div>
              )}

              {stepProgress.db && !stepProgress.complete && (
                <div style={{ marginTop: 32 }}>
                  <Progress percent={75} status="active" />
                  <div style={{ textAlign: 'center', marginTop: 8, color: '#1890ff' }}>
                    正在安装系统，请稍候...
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 4 && (
            <Result
              status="success"
              title="安装成功！"
              subTitle={
                <div>
                  <div>系统已成功安装！</div>
                  <div style={{ marginTop: 8 }}>
                    <Alert 
                      type="info" 
                      message={`管理员账户：${adminConfig.username}`}
                      showIcon
                    />
                  </div>
                </div>
              }
              extra={[
                <Button type="primary" key="go" onClick={onInstallComplete}>
                  立即进入系统
                </Button>
              ]}
            />
          )}
        </Card>

        <div style={{ textAlign: 'center', marginTop: 24, color: '#999' }}>
          <Text type="secondary">弱电智能化方案系统 - 安装向导</Text>
        </div>
      </Content>
    </Layout>
  );
};

export default InstallWizard;
