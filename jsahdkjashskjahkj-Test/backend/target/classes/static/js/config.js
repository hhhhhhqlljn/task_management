/**
 * 信息科任务管理系统配置文件
 * 所有配置项集中管理
 */

// API配置
const API_CONFIG = {
    // 后端API基础URL
    BASE_URL: 'http://localhost:8080',
    
    // API端点
    ENDPOINTS: {
        // 任务相关
        TASKS: '/tasks',
        TASKS_CURRENT_WEEK: '/tasks/current-week',
        TASKS_WEEK: '/tasks/week',
        TASKS_HISTORY: '/tasks/history',
        TASKS_BATCH: '/tasks/batch',
        
        // 用户相关
        USERS: '/users',
        USERS_DINGTALK: '/users/dingtalk',
        USERS_DEPARTMENT: '/users/department',
        USERS_SEARCH: '/users/search',
        
        // 通知相关
        NOTIFICATIONS: '/notifications',
        NOTIFICATIONS_USER: '/notifications/user/{userId}',
        NOTIFICATIONS_UNREAD_COUNT: '/notifications/user/{userId}/unread-count',
        NOTIFICATIONS_MARK_READ: '/notifications/read/{notificationId}',
        NOTIFICATIONS_MARK_ALL_READ: '/notifications/read-all/{userId}',
        NOTIFICATIONS_DELETE_BATCH: '/notifications/delete-batch',
        NOTIFICATIONS_DINGTALK: '/notifications/dingtalk'
    },
    
    // 请求超时时间（毫秒）
    TIMEOUT: 30000,
    
    // 重试次数
    RETRY_COUNT: 3
};

// 钉钉配置
const DINGTALK_CONFIG = {
    // 企业ID (需要从钉钉开发者后台获取)
    CORP_ID: 'your_corp_id_here',

    // 应用ID
    AGENT_ID: '395338153',

    // 应用Key
    APP_KEY: 'dingw2zozd3zgaxwbzbe',

    // 是否启用钉钉集成
    ENABLED: true,

    // 钉钉JSAPI版本
    JSAPI_VERSION: '2.14.1'
};

// 应用配置
const APP_CONFIG = {
    // 应用名称
    APP_NAME: '信息科任务管理系统',
    
    // 版本号
    VERSION: '1.2.0',
    
    // 分页配置
    PAGINATION: {
        DEFAULT_PAGE_SIZE: 20,
        MAX_PAGE_SIZE: 100
    },
    
    // 日期格式
    DATE_FORMAT: 'YYYY-MM-DD',
    DATETIME_FORMAT: 'YYYY-MM-DD HH:mm:ss',
    
    // 任务状态
    TASK_STATUS: {
        NOT_STARTED: 'not-started',
        IN_PROGRESS: 'in-progress',
        COMPLETED: 'completed',
        NOT_NORMAL: 'not-normal'
    },
    
    // 任务状态显示文本
    TASK_STATUS_TEXT: {
        'not-started': '未开始',
        'in-progress': '进行中',
        'completed': '已完成',
        'not-normal': '未正常进行'
    },
    
    // 任务优先级
    TASK_PRIORITY: {
        LOW: 'low',
        MEDIUM: 'medium',
        HIGH: 'high',
        URGENT: 'urgent'
    },
    
    // 任务优先级显示文本
    TASK_PRIORITY_TEXT: {
        'low': '低',
        'medium': '中',
        'high': '高',
        'urgent': '紧急'
    },
    
    // 甘特图配置
    GANTT: {
        // 每天的宽度（像素）
        DAY_WIDTH: 60,
        // 任务条高度（像素）
        BAR_HEIGHT: 24,
        // 行高（像素）
        ROW_HEIGHT: 48,
        // 最小任务条宽度（像素）
        MIN_BAR_WIDTH: 40
    },
    
    // 缓存配置
    CACHE: {
        // 缓存过期时间（毫秒）
        EXPIRE_TIME: 5 * 60 * 1000, // 5分钟
        // 是否启用缓存
        ENABLED: true
    },
    
    // 自动刷新配置
    AUTO_REFRESH: {
        // 是否启用自动刷新
        ENABLED: true,
        // 刷新间隔（毫秒）
        INTERVAL: 30 * 1000 // 30秒
    },
    
    // 通知配置
    NOTIFICATION: {
        // 通知显示时间（毫秒）
        DURATION: 3000,
        // 最大显示数量
        MAX_COUNT: 5
    }
};

// 主题配置
const THEME_CONFIG = {
    // 默认主题
    DEFAULT_THEME: 'light',
    
    // 主题色彩
    COLORS: {
        PRIMARY: '#4285f4',
        SUCCESS: '#4caf50',
        WARNING: '#ff9800',
        ERROR: '#f44336',
        INFO: '#2196f3'
    },
    
    // 状态颜色映射
    STATUS_COLORS: {
        'not-started': '#4285f4',
        'in-progress': '#ff9800',
        'completed': '#4caf50',
        'not-normal': '#f44336'
    }
};

// 本地存储键名
const STORAGE_KEYS = {
    USER_INFO: 'task_management_user_info',
    SETTINGS: 'task_management_settings',
    CACHE_PREFIX: 'task_management_cache_',
    LAST_VISIT: 'task_management_last_visit'
};

// 错误消息
const ERROR_MESSAGES = {
    NETWORK_ERROR: '网络连接失败，请检查网络设置',
    SERVER_ERROR: '服务器错误，请稍后重试',
    UNAUTHORIZED: '未授权访问，请重新登录',
    FORBIDDEN: '权限不足，无法执行此操作',
    NOT_FOUND: '请求的资源不存在',
    VALIDATION_ERROR: '数据验证失败，请检查输入',
    UNKNOWN_ERROR: '未知错误，请联系管理员'
};

// 成功消息
const SUCCESS_MESSAGES = {
    TASK_CREATED: '任务创建成功',
    TASK_UPDATED: '任务更新成功',
    TASK_DELETED: '任务删除成功',
    DATA_SAVED: '数据保存成功',
    DATA_LOADED: '数据加载成功'
};

// 确认消息
const CONFIRM_MESSAGES = {
    DELETE_TASK: '确定要删除这个任务吗？',
    BATCH_DELETE: '确定要批量删除选中的任务吗？',
    DISCARD_CHANGES: '有未保存的更改，确定要离开吗？'
};

// 验证规则
const VALIDATION_RULES = {
    TASK_TITLE: {
        REQUIRED: true,
        MIN_LENGTH: 2,
        MAX_LENGTH: 100
    },
    TASK_DESCRIPTION: {
        MAX_LENGTH: 500
    },
    USER_NAME: {
        REQUIRED: true,
        MIN_LENGTH: 2,
        MAX_LENGTH: 50
    },
    DATE: {
        FORMAT: /^\d{4}-\d{2}-\d{2}$/
    }
};

// 工具函数配置
const UTILS_CONFIG = {
    // 防抖延迟时间（毫秒）
    DEBOUNCE_DELAY: 300,
    
    // 节流延迟时间（毫秒）
    THROTTLE_DELAY: 100,
    
    // 日期相关
    DATE: {
        WEEK_START: 1, // 1=周一开始，0=周日开始
        WORK_DAYS: [1, 2, 3, 4, 5], // 工作日（周一到周五）
        HOLIDAYS: [] // 节假日列表，格式：['2025-01-01', '2025-02-10']
    }
};

// 开发环境配置
const DEV_CONFIG = {
    // 是否为开发环境
    IS_DEV: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1',
    
    // 是否启用调试模式
    DEBUG: true,
    
    // 是否启用模拟数据
    MOCK_DATA: false,
    
    // 日志级别
    LOG_LEVEL: 'debug' // debug, info, warn, error
};

// 导出配置对象
window.CONFIG = {
    API: API_CONFIG,
    DINGTALK: DINGTALK_CONFIG,
    APP: APP_CONFIG,
    THEME: THEME_CONFIG,
    STORAGE: STORAGE_KEYS,
    MESSAGES: {
        ERROR: ERROR_MESSAGES,
        SUCCESS: SUCCESS_MESSAGES,
        CONFIRM: CONFIRM_MESSAGES
    },
    VALIDATION: VALIDATION_RULES,
    UTILS: UTILS_CONFIG,
    DEV: DEV_CONFIG
};

// 冻结配置对象，防止意外修改
Object.freeze(window.CONFIG);

console.log('配置文件加载完成', window.CONFIG);
