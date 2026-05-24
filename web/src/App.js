import React, { useState, useEffect } from 'react';
import { Layout, Menu, message, Avatar, Dropdown, Space, Button } from 'antd';
import {
  FileTextOutlined,
  AppstoreOutlined,
  UnorderedListOutlined,
  SettingOutlined,
  UserOutlined,
  TeamOutlined,
  DatabaseOutlined,
  LogoutOutlined,
  MenuOutlined,
  CloudUploadOutlined
} from '@ant-design/icons';
import DataEntry from './modules/DataEntry';
import SystemSections from './modules/SystemSections';
import DeviceListManagement from './modules/DeviceListManagement';
import SystemConfiguration from './modules/SystemConfiguration';
import UserManagement from './modules/UserManagement';
import RoleManagement from './modules/RoleManagement';
import DatabaseManagement from './modules/DatabaseManagement';
import SystemUpdate from './modules/SystemUpdate';
import InstallWizard from './InstallWizard';
import Login from './Login';
import api from './services/api';
import './App.css';

export const StorageContext = React.createContext();
const { Sider, Content, Header } = Layout;

const App = () => {
  const [activeModule, setActiveModule] = useState('data-entry');
  const [devices, setDevices] = useState([]);
  const [lists, setLists] = useState([]);
  const [systems, setSystems] = useState([]);
  const [deviceTypes, setDeviceTypes] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [installed, setInstalled] = useState(null);
  const [checkingInstall, setCheckingInstall] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = () => {
    // 检查是否已登录
    const user = api.getCurrentUser();
    if (user) {
      setCurrentUser(user);
    }
    checkInstallStatus();
  };

  const checkInstallStatus = async () => {
    try {
      const res = await fetch('/api/install/status');
      const data = await res.json();
      setInstalled(data.installed);
      
      if (data.installed && currentUser) {
        clearLocalStorage();
        loadData();
      }
    } catch (error) {
      console.error('Check install status failed:', error);
    } finally {
      setCheckingInstall(false);
    }
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    if (installed) {
      clearLocalStorage();
      loadData();
    }
  };

  // 监听currentUser变化，登录后加载数据
  useEffect(() => {
    if (currentUser && installed) {
      loadData();
    }
  }, [currentUser, installed]);

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    message.success('已退出登录');
  };

  const handleInstallComplete = () => {
    setInstalled(true);
    clearLocalStorage();
    loadData();
  };

  const clearLocalStorage = () => {
    try {
      localStorage.removeItem('taer_devices');
      localStorage.removeItem('taer_lists');
      localStorage.removeItem('taer_systems');
      localStorage.removeItem('taer_device_types');
      localStorage.removeItem('taer_brands');
      localStorage.removeItem('taer_topology');
      console.log('✅ 已清除localStorage数据，完全使用MySQL数据库');
    } catch (error) {
      console.error('清除localStorage失败:', error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [typesData, brandsData, devicesData, systemsData, listsData] = await Promise.all([
        api.getDeviceTypes(),
        api.getBrands(),
        api.getDevices(),
        api.getSystems(),
        api.getDeviceLists()
      ]);
      
      setDeviceTypes(typesData.map(t => t.name));
      setBrands(brandsData.map(b => b.name));
      setDevices(devicesData);
      setSystems(systemsData);
      setLists(listsData);
    } catch (error) {
      console.error('Failed to load data:', error);
      message.error('加载数据失败，请检查后端服务是否启动');
    } finally {
      setLoading(false);
    }
  };

  const saveDevices = async (newDevices) => {
    try {
      setDevices(newDevices);
      await loadData();
    } catch (error) {
      console.error('Failed to save devices:', error);
      message.error('保存失败');
    }
  };

  const saveLists = async (newLists) => {
    try {
      setLists(newLists);
      await loadData();
    } catch (error) {
      console.error('Failed to save lists:', error);
      message.error('保存失败');
    }
  };

  const saveSystems = async (newSystems) => {
    try {
      setSystems(newSystems);
      await loadData();
    } catch (error) {
      console.error('Failed to save systems:', error);
      message.error('保存失败');
    }
  };

  const saveDeviceTypes = async (newTypes) => {
    try {
      setDeviceTypes(newTypes);
      await loadData();
    } catch (error) {
      console.error('Failed to save device types:', error);
      message.error('保存失败');
    }
  };

  const saveBrands = async (newBrands) => {
    try {
      setBrands(newBrands);
      await loadData();
    } catch (error) {
      console.error('Failed to save brands:', error);
      message.error('保存失败');
    }
  };

  const getMenuItems = () => {
    const items = [
      { key: 'data-entry', icon: <FileTextOutlined />, label: '资料录入' },
      { key: 'system-sections', icon: <AppstoreOutlined />, label: '方案生成' },
      { key: 'device-list', icon: <UnorderedListOutlined />, label: '方案清单' },
      { key: 'system-config', icon: <SettingOutlined />, label: '系统配置' }
    ];

    // 只对有权限的用户显示用户管理菜单
    if (currentUser && (api.hasPermission('user:manage') || currentUser.roles?.includes('超级管理员'))) {
      items.push(
        { key: 'user-management', icon: <TeamOutlined />, label: '用户管理' },
        { key: 'role-management', icon: <UserOutlined />, label: '角色管理' },
        { key: 'database-management', icon: <DatabaseOutlined />, label: '数据库管理' },
        { key: 'system-update', icon: <CloudUploadOutlined />, label: '系统更新' }
      );
    }

    return items;
  };

  const renderContent = () => {
    if (loading && currentUser) {
      return <div style={{ textAlign: 'center', padding: 50 }}>正在加载数据...</div>;
    }
    
    switch (activeModule) {
      case 'data-entry':
        return <DataEntry />;
      case 'system-sections':
        return <SystemSections />;
      case 'device-list':
        return <DeviceListManagement />;
      case 'system-config':
        return <SystemConfiguration />;
      case 'user-management':
        return <UserManagement />;
      case 'role-management':
        return <RoleManagement />;
      case 'database-management':
        return <DatabaseManagement />;
      case 'system-update':
        return <SystemUpdate />;
      default:
        return <DataEntry />;
    }
  };

  const userDropdownItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ];

  if (checkingInstall) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="ant-spin ant-spin-lg ant-spin-spinning">
          <span className="ant-spin-dot ant-spin-dot-spin">
            <i className="ant-spin-dot-item" />
            <i className="ant-spin-dot-item" />
            <i className="ant-spin-dot-item" />
            <i className="ant-spin-dot-item" />
          </span>
        </div>
        <div style={{ marginTop: 16 }}>正在检查系统状态...</div>
      </div>
    </div>
    );
  }

  if (!installed) {
    return <InstallWizard onInstallComplete={handleInstallComplete} />;
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <StorageContext.Provider value={{
      devices, saveDevices,
      lists, saveLists,
      systems, saveSystems,
      deviceTypes, saveDeviceTypes,
      brands, saveBrands,
      loading
    }}>
      <Layout className="app-layout">
        {/* 桌面端侧边栏 */}
        <Sider 
          className="app-sider desktop-sider" 
          width={200}
          collapsed={collapsed}
          collapsible
          onCollapse={setCollapsed}
        >
          <div className="app-logo">
            {collapsed ? '方案' : '方案生成器'}
          </div>
          <Menu
            mode="inline"
            selectedKeys={[activeModule]}
            items={getMenuItems()}
            onClick={({ key }) => setActiveModule(key)}
            className="app-menu"
          />
        </Sider>
        
        {/* 移动端菜单遮罩 */}
        {mobileMenuOpen && (
          <div 
            className="mobile-menu-overlay" 
            onClick={() => setMobileMenuOpen(false)}
          />
        )}
        
        {/* 移动端侧边栏 */}
        <Sider 
          className="app-sider mobile-sider" 
          width={250}
          trigger={null}
          collapsible
          collapsed={!mobileMenuOpen}
        >
          <div className="app-logo">方案生成器</div>
          <Menu
            mode="inline"
            selectedKeys={[activeModule]}
            items={getMenuItems()}
            onClick={({ key }) => {
              setActiveModule(key);
              setMobileMenuOpen(false);
            }}
            className="app-menu"
          />
        </Sider>
        
        <Layout className="app-content-wrapper">
          <Header style={{ 
            background: '#fff', 
            padding: '0 16px', 
            display: 'flex', 
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 1px 4px rgba(0,21,41,0.08)',
            height: 64
          }}>
            {/* 移动端菜单按钮 */}
            <Button
              type="text"
              icon={<MenuOutlined />}
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            />
            
            <div className="header-spacer" />
            
            <Dropdown menu={{ items: userDropdownItems }}>
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} size="small" />
                <span>{currentUser.username}</span>
              </Space>
            </Dropdown>
          </Header>
          <Content className="app-content">
            {renderContent()}
          </Content>
        </Layout>
      </Layout>
    </StorageContext.Provider>
  );
};

export default App;
