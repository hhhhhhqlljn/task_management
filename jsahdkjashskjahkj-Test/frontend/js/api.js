/**
 * API调用模块
 * 封装所有与后端的数据交互
 */

class ApiClient {
    constructor() {
        this.baseURL = API_CONFIG.BASE_URL;
        this.timeout = API_CONFIG.TIMEOUT;
        this.retryCount = API_CONFIG.RETRY_COUNT;
        this.currentUser = null;
    }

    /**
     * 发送HTTP请求的通用方法
     */
    async request(url, options = {}) {
        const config = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        // 添加用户ID到请求头
        if (this.currentUser && this.currentUser.id) {
            config.headers['X-User-Id'] = this.currentUser.id;
        }

        // 确保URL构建正确，考虑代理配置
        let fullUrl;
        if (url.startsWith('http')) {
            fullUrl = url;
        } else {
            // 在前端环境中，所有API请求应通过/api前缀发送，由web.config代理处理
            // 这里我们不直接使用baseURL，而是依赖代理配置
            fullUrl = url.startsWith('/') ? `/api${url}` : `/api/${url}`;
        }
        
        // 添加详细的URL构建调试信息
        console.log('URL构建详情:', {
            endpoint: url,
            fullUrl: fullUrl,
            urlStartsWithSlash: url.startsWith('/'),
            usingProxy: true
        });

        try {
            showLoading();
            
            // 添加调试日志
            console.log(`API请求开始: ${config.method || 'GET'} ${fullUrl}`);
            console.log('请求参数:', config.body ? JSON.parse(config.body) : null);
            
            const response = await fetch(fullUrl, config);
            
            console.log(`API请求响应: ${response.status} ${response.statusText} - ${fullUrl}`);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            
            console.log('API请求成功返回:', data);
            
            // 检查业务逻辑错误
            if (data.success === false) {
                throw new Error(data.message || '请求失败');
            }

            return data;
        } catch (error) {
            console.error('API请求失败:', error);
            console.error('失败请求URL:', fullUrl);
            console.error('失败请求配置:', config);
            this.handleError(error);
            throw error;
        } finally {
            hideLoading();
        }
    }

    /**
     * GET请求
     */
    async get(url, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const fullUrl = queryString ? `${url}?${queryString}` : url;
        return this.request(fullUrl);
    }

    /**
     * POST请求
     */
    async post(url, data = {}) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * PUT请求
     */
    async put(url, data = {}) {
        return this.request(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    /**
     * DELETE请求
     */
    async delete(url) {
        return this.request(url, {
            method: 'DELETE'
        });
    }

    /**
     * 错误处理
     */
    handleError(error) {
        // 定义错误消息常量，避免依赖CONFIG.MESSAGES
        const ERROR_MESSAGES = {
            UNKNOWN_ERROR: '未知错误，请稍后再试',
            NETWORK_ERROR: '网络连接失败，请检查网络设置',
            UNAUTHORIZED: '未授权访问，请重新登录',
            FORBIDDEN: '没有权限执行此操作',
            NOT_FOUND: '请求的资源不存在',
            SERVER_ERROR: '服务器内部错误，请联系管理员'
        };
        
        let message = ERROR_MESSAGES.UNKNOWN_ERROR;

        if (error.message.includes('Failed to fetch')) {
            message = ERROR_MESSAGES.NETWORK_ERROR;
        } else if (error.message.includes('401')) {
            message = ERROR_MESSAGES.UNAUTHORIZED;
        } else if (error.message.includes('403')) {
            message = ERROR_MESSAGES.FORBIDDEN;
        } else if (error.message.includes('404')) {
            message = ERROR_MESSAGES.NOT_FOUND;
        } else if (error.message.includes('500')) {
            message = ERROR_MESSAGES.SERVER_ERROR;
        } else if (error.message) {
            message = error.message;
        }

        showNotification(message, 'error');
    }

    /**
     * 设置当前用户
     */
    setCurrentUser(user) {
        this.currentUser = user;
    }
}

/**
 * 任务相关API
 */
class TaskAPI {
    constructor(apiClient) {
        this.api = apiClient;
    }

    /**
     * 获取当前周任务
     */
    async getCurrentWeekTasks() {
        return this.api.get(API_CONFIG.ENDPOINTS.TASKS_CURRENT_WEEK);
    }

    /**
     * 获取指定周任务
     */
    async getWeekTasks(weekStart) {
        return this.api.get(API_CONFIG.ENDPOINTS.TASKS_WEEK, { weekStart });
    }

    /**
     * 获取历史任务
     */
    async getHistoryTasks(startDate, endDate) {
        return this.api.get(API_CONFIG.ENDPOINTS.TASKS_HISTORY, {
            startDate,
            endDate
        });
    }

    /**
     * 获取任务详情
     */
    async getTask(taskId) {
        return this.api.get(`${API_CONFIG.ENDPOINTS.TASKS}/${taskId}`);
    }

    /**
     * 创建任务
     */
    async createTask(taskData) {
        return this.api.post(API_CONFIG.ENDPOINTS.TASKS, taskData);
    }

    /**
     * 批量创建任务
     */
    async createTasks(tasksData) {
        return this.api.post(API_CONFIG.ENDPOINTS.TASKS_BATCH, tasksData);
    }

    /**
     * 更新任务
     */
    async updateTask(taskId, taskData) {
        return this.api.put(`${API_CONFIG.ENDPOINTS.TASKS}/${taskId}`, taskData);
    }

    /**
     * 删除任务
     */
    async deleteTask(taskId) {
        return this.api.delete(`${API_CONFIG.ENDPOINTS.TASKS}/${taskId}`);
    }

    /**
     * 获取用户任务
     */
    async getUserTasks(userId, page = 0, size = 20) {
        return this.api.get(`${API_CONFIG.ENDPOINTS.TASKS}/user/${userId}`, {
            page,
            size
        });
    }
}

/**
 * 用户相关API
 */
class UserAPI {
    constructor(apiClient) {
        this.api = apiClient;
    }

    /**
     * 获取或创建用户（钉钉集成）
     */
    async getOrCreateUser(dingtalkUserInfo) {
        return this.api.post(API_CONFIG.ENDPOINTS.USERS_DINGTALK, dingtalkUserInfo);
    }

    /**
     * 同步钉钉用户信息
     */
    async syncDingTalkUser(dingtalkUserId, userData) {
        return this.api.put(`${API_CONFIG.ENDPOINTS.USERS_DINGTALK}/${dingtalkUserId}`, userData);
    }

    /**
     * 获取用户详情
     */
    async getUser(userId) {
        return this.api.get(`${API_CONFIG.ENDPOINTS.USERS}/${userId}`);
    }

    /**
     * 根据钉钉用户ID获取用户
     */
    async getUserByDingtalkUserId(dingtalkUserId) {
        return this.api.get(`${API_CONFIG.ENDPOINTS.USERS_DINGTALK}/${dingtalkUserId}`);
    }

    /**
     * 获取所有激活用户
     */
    async getAllActiveUsers() {
        return this.api.get(API_CONFIG.ENDPOINTS.USERS);
    }

    /**
     * 根据部门获取用户
     */
    async getUsersByDepartment(department) {
        return this.api.get(`${API_CONFIG.ENDPOINTS.USERS_DEPARTMENT}/${department}`);
    }

    /**
     * 搜索用户
     */
    async searchUsers(keyword) {
        return this.api.get(API_CONFIG.ENDPOINTS.USERS_SEARCH, { keyword });
    }

    /**
     * 更新用户信息
     */
    async updateUser(userId, userData) {
        return this.api.put(`${API_CONFIG.ENDPOINTS.USERS}/${userId}`, userData);
    }
}

class NotificationAPI {
    constructor(apiClient) {
        this.api = apiClient;
    }

    /**
     * 标准化通知类型，确保与后端枚举匹配
     */
    _normalizeNotificationType(type) {
        if (!type) return 'system';

        const typeMap = {
            'task': 'task',
            'system': 'system',
            'deadline': 'deadline',
            'reminder': 'reminder'
        };

        return typeMap[type.toLowerCase()] || 'system';
    }

    /**
     * 获取用户通知(分页)
     */
    async getUserNotifications(userId, page = 1, size = 10) {
        return this.api.get(`/notifications/user/${userId}`, {
            page: page - 1, // 后端页码从0开始
            size: size
        });
    }

    /**
     * 获取未读通知数量
     */
    async getUnreadNotificationCount(userId) {
        return this.api.get(`/notifications/user/${userId}/unread-count`);
    }

    /**
     * 标记通知为已读
     */
    async markNotificationAsRead(notificationId) {
        // 直接使用路径，确保与后端路由匹配
        const endpoint = `/notifications/${notificationId}/read`;
        return this.api.put(endpoint, {});
    }

    /**
     * 批量标记通知为已读
     */
    async markAllNotificationsAsRead(userId) {
        try {
            const endpoint = `/notifications/user/${userId}/mark-all-read`;
            console.log('批量标记通知为已读请求:', { endpoint, method: 'PUT' });

            return await this.api.put(endpoint, {});
        } catch (error) {
            console.error('批量标记通知为已读失败:', error);
            throw error;
        }
    }

    /**
     * 删除通知
     */
    async deleteNotification(notificationId) {
        showDeleteAllReadConfirm();
        return this.api.delete(`/notifications/${notificationId}`);
    }

   /**
    * 批量删除通知
    */
   async deleteMultipleNotifications(notificationIds) {
       // 确保ID是数字类型
       const numericIds = notificationIds.map(id => Number(id));
       return this.api.post('/notifications/delete-batch', {
           notificationIds: numericIds
       });
   }

    /**
     * 发送钉钉通知
     */
    async sendDingTalkNotification(userId, message) {
        return this.api.post('/notifications/dingtalk', {
            userId: userId,
            message: message
        });
    }

    /**
     * 创建系统内通知
     */
    async createSystemNotification(userId, message, type = 'task', relatedId = null) {
        const requestBody = {
            userId: userId,
            message: message,
            title: '系统通知',
            type: this._normalizeNotificationType(type),
            priority: 'medium',
            relatedId: relatedId
        };

        return this.api.post('/notifications', requestBody);
    }

    /**
     * 测试API连接
     */
    async testNotificationAPI() {
        try {
            console.log('测试通知API连接...');

            // 测试获取未读数量
            const countResponse = await this.getUnreadNotificationCount(1);
            console.log('未读数量测试:', countResponse);

            // 测试获取通知列表
            const listResponse = await this.getUserNotifications(1, 0, 5);
            console.log('通知列表测试:', listResponse);

            return true;
        } catch (error) {
            console.error('通知API测试失败:', error);
            return false;
        }
    }
}

// 创建API实例
const apiClient = new ApiClient();
const taskAPI = new TaskAPI(apiClient);
const userAPI = new UserAPI(apiClient);
const notificationAPI = new NotificationAPI(apiClient);

// 导出到全局
window.API = {
    client: apiClient,
    task: taskAPI,
    user: userAPI,
    notification: {
        getUserNotifications: async function(userId, page = 1, size = 10) {
            try {
                return await notificationAPI.getUserNotifications(userId, page, size);
            } catch (error) {
                console.error('获取通知列表失败:', error);
                throw error;
            }
        },

        getUnreadNotificationCount: async function(userId) {
            try {
                return await notificationAPI.getUnreadNotificationCount(userId);
            } catch (error) {
                console.error('获取未读通知数失败:', error);
                throw error;
            }
        },

        markAsRead: async function(notificationId) {
            try {
                return await notificationAPI.markNotificationAsRead(notificationId);
            } catch (error) {
                console.error('标记通知为已读失败:', error);
                throw error;
            }
        },

        markAllAsRead: async function(userId) {
            try {
                return await notificationAPI.markAllNotificationsAsRead(userId);
            } catch (error) {
                console.error('标记所有通知为已读失败:', error);
                throw error;
            }
        },

        deleteNotification: async function(notificationId) {
            try {
                return await notificationAPI.deleteNotification(notificationId);
            } catch (error) {
                console.error('删除通知失败:', error);
                throw error;
            }
        },

        deleteMultipleNotifications: async function(notificationIds) {
            try {
                return await notificationAPI.deleteMultipleNotifications(notificationIds);
            } catch (error) {
                console.error('批量删除通知失败:', error);
                throw error;
            }
        },

        sendDingTalkNotification: async function(userId, message) {
            try {
                return await notificationAPI.sendDingTalkNotification(userId, message);
            } catch (error) {
                console.error('发送钉钉通知失败:', error);
                throw error;
            }
        },
        
        createSystemNotification: async function(userId, message, type = 'task', relatedId = null) {
            try {
                return await notificationAPI.createSystemNotification(userId, message, type, relatedId);
            } catch (error) {
                console.error('创建系统内通知失败:', error);
                throw error;
            }
        }
    }
};

console.log('API模块加载完成');
