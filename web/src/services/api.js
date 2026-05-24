const API_BASE_URL = '/api';

// 存储和获取token的辅助函数
const getToken = () => localStorage.getItem('authToken');
const setToken = (token) => localStorage.setItem('authToken', token);
const removeToken = () => localStorage.removeItem('authToken');

// 添加token的请求头
const getAuthHeaders = () => {
  const token = getToken();
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

const api = {
  // 认证相关
  async login(username, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '登录失败');
    }
    const data = await response.json();
    setToken(data.token);
    return data;
  },

  async logout() {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }
    });
    removeToken();
    return response.json();
  },

  getCurrentUser() {
    const token = getToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return {
        id: payload.userId,
        username: payload.username,
        roles: payload.roles || [],
        permissions: payload.permissions || []
      };
    } catch {
      return null;
    }
  },

  hasPermission(permissionCode) {
    const user = this.getCurrentUser();
    if (!user) return false;
    // 检查权限代码，或者用户是超级管理员
    return user.permissions.includes(permissionCode) || 
           user.roles.includes('超级管理员');
  },

  // 用户管理
  async getUsers() {
    const response = await fetch(`${API_BASE_URL}/users`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取用户列表失败');
    return response.json();
  },

  async getUser(id) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取用户详情失败');
    return response.json();
  },

  async addUser(user) {
    const response = await fetch(`${API_BASE_URL}/users`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    if (!response.ok) throw new Error('添加用户失败');
    return response.json();
  },

  async updateUser(id, user) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    if (!response.ok) throw new Error('更新用户失败');
    return response.json();
  },

  async deleteUser(id) {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('删除用户失败');
    return response.json();
  },

  // 角色管理
  async getRoles() {
    const response = await fetch(`${API_BASE_URL}/roles`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取角色列表失败');
    return response.json();
  },

  async getRole(id) {
    const response = await fetch(`${API_BASE_URL}/roles/${id}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取角色详情失败');
    return response.json();
  },

  async addRole(role) {
    const response = await fetch(`${API_BASE_URL}/roles`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(role)
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: '添加角色失败' }));
      throw new Error(error.error || '添加角色失败');
    }
    return response.json();
  },

  async updateRole(id, role) {
    const response = await fetch(`${API_BASE_URL}/roles/${id}`, {
      method: 'PUT',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(role)
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: '更新角色失败' }));
      throw new Error(error.error || '更新角色失败');
    }
    return response.json();
  },

  async deleteRole(id) {
    const response = await fetch(`${API_BASE_URL}/roles/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('删除角色失败');
    return response.json();
  },

  // 权限管理
  async getPermissions() {
    const response = await fetch(`${API_BASE_URL}/permissions`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取权限列表失败');
    return response.json();
  },

  async getPermissionsGrouped() {
    const response = await fetch(`${API_BASE_URL}/permissions/grouped`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取权限列表失败');
    return response.json();
  },

  // 设备类型
  async getDeviceTypes() {
    const response = await fetch(`${API_BASE_URL}/device-types`);
    if (!response.ok) throw new Error('Failed to fetch device types');
    return response.json();
  },

  async addDeviceType(name) {
    const response = await fetch(`${API_BASE_URL}/device-types`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (!response.ok) throw new Error('Failed to add device type');
    return response.json();
  },

  async deleteDeviceType(id) {
    const response = await fetch(`${API_BASE_URL}/device-types/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete device type');
    return response.json();
  },

  // 品牌
  async getBrands() {
    const response = await fetch(`${API_BASE_URL}/brands`);
    if (!response.ok) throw new Error('Failed to fetch brands');
    return response.json();
  },

  async addBrand(name) {
    const response = await fetch(`${API_BASE_URL}/brands`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (!response.ok) throw new Error('Failed to add brand');
    return response.json();
  },

  async deleteBrand(id) {
    const response = await fetch(`${API_BASE_URL}/brands/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete brand');
    return response.json();
  },

  // 设备
  async getDevices() {
    const response = await fetch(`${API_BASE_URL}/devices`);
    if (!response.ok) throw new Error('Failed to fetch devices');
    return response.json();
  },

  async addDevice(device) {
    const response = await fetch(`${API_BASE_URL}/devices`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(device)
    });
    if (!response.ok) throw new Error('Failed to add device');
    return response.json();
  },

  async updateDevice(id, device) {
    const response = await fetch(`${API_BASE_URL}/devices/${id}`, {
      method: 'PUT',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(device)
    });
    if (!response.ok) throw new Error('Failed to update device');
    return response.json();
  },

  async deleteDevice(id) {
    const response = await fetch(`${API_BASE_URL}/devices/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete device');
    return response.json();
  },

  // 系统
  async getSystems() {
    const response = await fetch(`${API_BASE_URL}/systems`);
    if (!response.ok) throw new Error('Failed to fetch systems');
    return response.json();
  },

  async addSystem(system) {
    const response = await fetch(`${API_BASE_URL}/systems`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(system)
    });
    if (!response.ok) throw new Error('Failed to add system');
    return response.json();
  },

  async updateSystem(id, system) {
    const response = await fetch(`${API_BASE_URL}/systems/${id}`, {
      method: 'PUT',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(system)
    });
    if (!response.ok) throw new Error('Failed to update system');
    return response.json();
  },

  async deleteSystem(id) {
    const response = await fetch(`${API_BASE_URL}/systems/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete system');
    return response.json();
  },

  // 设备清单
  async getDeviceLists() {
    const response = await fetch(`${API_BASE_URL}/device-lists`);
    if (!response.ok) throw new Error('Failed to fetch device lists');
    return response.json();
  },

  async addDeviceList(list) {
    const response = await fetch(`${API_BASE_URL}/device-lists`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(list)
    });
    if (!response.ok) throw new Error('Failed to add device list');
    return response.json();
  },

  async deleteDeviceList(id) {
    const response = await fetch(`${API_BASE_URL}/device-lists/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('Failed to delete device list');
    return response.json();
  },

  // 数据库管理
  async getDatabaseBackups() {
    const response = await fetch(`${API_BASE_URL}/database`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取备份列表失败');
    return response.json();
  },

  async createDatabaseBackup() {
    const response = await fetch(`${API_BASE_URL}/database`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('创建备份失败');
    return response.json();
  },

  async restoreDatabase(file) {
    const formData = new FormData();
    formData.append('sqlFile', file);

    const response = await fetch(`${API_BASE_URL}/database/restore`, {
      method: 'POST',
      headers: getAuthHeaders(), // 不设置 Content-Type，让浏览器自动设置
      body: formData
    });
    if (!response.ok) throw new Error('恢复备份失败');
    return response.json();
  },

  async deleteDatabaseBackup(filename) {
    const response = await fetch(`${API_BASE_URL}/database/${filename}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('删除备份失败');
    return response.json();
  },

  // 系统更新
  async getSystemVersion() {
    const response = await fetch(`${API_BASE_URL}/update/version`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) throw new Error('获取版本信息失败');
    return response.json();
  },

  async uploadUpdatePackage(formData) {
    const response = await fetch(`${API_BASE_URL}/update/upload`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: formData
    });
    if (!response.ok) throw new Error('上传更新包失败');
    return response.json();
  },

  async applySystemUpdate(options) {
    const response = await fetch(`${API_BASE_URL}/update/apply`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(options)
    });
    if (!response.ok) throw new Error('应用更新失败');
    return response;
  }
};

export default api;
