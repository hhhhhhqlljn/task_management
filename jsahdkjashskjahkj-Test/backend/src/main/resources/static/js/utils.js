/**
 * 工具函数模块
 * 提供通用的工具方法
 */

/**
 * 日期工具类
 */
class DateUtils {
    /**
     * 格式化日期
     */
    static formatDate(date, format = 'YYYY-MM-DD') {
        if (!date) return '';
        
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        const seconds = String(d.getSeconds()).padStart(2, '0');
        
        return format
            .replace('YYYY', year)
            .replace('MM', month)
            .replace('DD', day)
            .replace('HH', hours)
            .replace('mm', minutes)
            .replace('ss', seconds);
    }

    /**
     * 获取当前周的开始和结束日期
     */
    static getCurrentWeek() {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // 周一开始
        
        const monday = new Date(now.setDate(diff));
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        return {
            start: this.formatDate(monday),
            end: this.formatDate(sunday)
        };
    }

    /**
     * 获取指定日期的周开始和结束日期
     */
    static getWeekRange(date) {
        const d = new Date(date);
        const dayOfWeek = d.getDay();
        const diff = d.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        
        const monday = new Date(d.setDate(diff));
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        
        return {
            start: this.formatDate(monday),
            end: this.formatDate(sunday)
        };
    }

    /**
     * 计算两个日期之间的天数差
     */
    static daysBetween(date1, date2) {
        const d1 = new Date(date1);
        const d2 = new Date(date2);
        const timeDiff = Math.abs(d2.getTime() - d1.getTime());
        return Math.ceil(timeDiff / (1000 * 3600 * 24));
    }

    /**
     * 获取日期的星期几
     */
    static getWeekday(date) {
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        return weekdays[new Date(date).getDay()];
    }

    /**
     * 判断是否为今天
     */
    static isToday(date) {
        const today = new Date();
        const d = new Date(date);
        return d.toDateString() === today.toDateString();
    }

    /**
     * 判断是否为工作日
     */
    static isWorkday(date) {
        const day = new Date(date).getDay();
        return day >= 1 && day <= 5; // 周一到周五
    }
}

/**
 * DOM工具类
 */
class DOMUtils {
    /**
     * 根据ID获取元素
     */
    static getElementById(id) {
        return document.getElementById(id);
    }

    /**
     * 根据类名获取元素
     */
    static getElementsByClassName(className) {
        return document.getElementsByClassName(className);
    }

    /**
     * 根据选择器获取元素
     */
    static querySelector(selector) {
        return document.querySelector(selector);
    }

    /**
     * 根据选择器获取所有元素
     */
    static querySelectorAll(selector) {
        return document.querySelectorAll(selector);
    }

    /**
     * 创建元素
     */
    static createElement(tagName, attributes = {}, textContent = '') {
        const element = document.createElement(tagName);
        
        Object.keys(attributes).forEach(key => {
            if (key === 'className') {
                element.className = attributes[key];
            } else if (key === 'innerHTML') {
                element.innerHTML = attributes[key];
            } else {
                element.setAttribute(key, attributes[key]);
            }
        });
        
        if (textContent) {
            element.textContent = textContent;
        }
        
        return element;
    }

    /**
     * 添加事件监听器
     */
    static addEventListener(element, event, handler) {
        if (element) {
            element.addEventListener(event, handler);
        }
    }

    /**
     * 移除事件监听器
     */
    static removeEventListener(element, event, handler) {
        if (element) {
            element.removeEventListener(event, handler);
        }
    }

    /**
     * 显示元素
     */
    static show(element) {
        if (element) {
            element.style.display = '';
        }
    }

    /**
     * 隐藏元素
     */
    static hide(element) {
        if (element) {
            element.style.display = 'none';
        }
    }

    /**
     * 切换元素显示状态
     */
    static toggle(element) {
        if (element) {
            element.style.display = element.style.display === 'none' ? '' : 'none';
        }
    }

    /**
     * 添加CSS类
     */
    static addClass(element, className) {
        if (element) {
            element.classList.add(className);
        }
    }

    /**
     * 移除CSS类
     */
    static removeClass(element, className) {
        if (element) {
            element.classList.remove(className);
        }
    }

    /**
     * 切换CSS类
     */
    static toggleClass(element, className) {
        if (element) {
            element.classList.toggle(className);
        }
    }

    /**
     * 检查是否包含CSS类
     */
    static hasClass(element, className) {
        return element ? element.classList.contains(className) : false;
    }
}

/**
 * 字符串工具类
 */
class StringUtils {
    /**
     * 截断字符串
     */
    static truncate(str, length = 50, suffix = '...') {
        if (!str || str.length <= length) return str;
        return str.substring(0, length) + suffix;
    }

    /**
     * 首字母大写
     */
    static capitalize(str) {
        if (!str) return '';
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    /**
     * 驼峰命名转换
     */
    static toCamelCase(str) {
        return str.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
    }

    /**
     * 短横线命名转换
     */
    static toKebabCase(str) {
        return str.replace(/([A-Z])/g, '-$1').toLowerCase();
    }

    /**
     * 生成随机字符串
     */
    static randomString(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
}

/**
 * 数组工具类
 */
class ArrayUtils {
    /**
     * 数组去重
     */
    static unique(arr) {
        return [...new Set(arr)];
    }

    /**
     * 数组分组
     */
    static groupBy(arr, key) {
        return arr.reduce((groups, item) => {
            const group = item[key];
            groups[group] = groups[group] || [];
            groups[group].push(item);
            return groups;
        }, {});
    }

    /**
     * 数组排序
     */
    static sortBy(arr, key, order = 'asc') {
        return arr.sort((a, b) => {
            const aVal = a[key];
            const bVal = b[key];
            
            if (order === 'desc') {
                return bVal > aVal ? 1 : -1;
            }
            return aVal > bVal ? 1 : -1;
        });
    }

    /**
     * 数组过滤
     */
    static filterBy(arr, key, value) {
        return arr.filter(item => item[key] === value);
    }
}

/**
 * 本地存储工具类
 */
class StorageUtils {
    /**
     * 设置localStorage
     */
    static setLocal(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error('设置localStorage失败:', error);
        }
    }

    /**
     * 获取localStorage
     */
    static getLocal(key, defaultValue = null) {
        try {
            const value = localStorage.getItem(key);
            return value ? JSON.parse(value) : defaultValue;
        } catch (error) {
            console.error('获取localStorage失败:', error);
            return defaultValue;
        }
    }

    /**
     * 删除localStorage
     */
    static removeLocal(key) {
        try {
            localStorage.removeItem(key);
        } catch (error) {
            console.error('删除localStorage失败:', error);
        }
    }

    /**
     * 清空localStorage
     */
    static clearLocal() {
        try {
            localStorage.clear();
        } catch (error) {
            console.error('清空localStorage失败:', error);
        }
    }
}

/**
 * 通知工具类
 */
class NotificationUtils {
    /**
     * 显示成功通知
     */
    static success(message, duration = 3000) {
        this.show(message, 'success', duration);
    }

    /**
     * 显示错误通知
     */
    static error(message, duration = 5000) {
        this.show(message, 'error', duration);
    }

    /**
     * 显示警告通知
     */
    static warning(message, duration = 4000) {
        this.show(message, 'warning', duration);
    }

    /**
     * 显示信息通知
     */
    static info(message, duration = 3000) {
        this.show(message, 'info', duration);
    }

    /**
     * 显示通知
     */
    static show(message, type = 'info', duration = 3000) {
        // 创建通知元素
        const notification = DOMUtils.createElement('div', {
            className: `notification notification-${type}`,
            innerHTML: `
                <div class="notification-content">
                    <span class="notification-message">${message}</span>
                    <button class="notification-close">&times;</button>
                </div>
            `
        });

        // 添加到页面
        document.body.appendChild(notification);

        // 显示动画
        setTimeout(() => {
            DOMUtils.addClass(notification, 'show');
        }, 10);

        // 自动隐藏
        const hideNotification = () => {
            DOMUtils.removeClass(notification, 'show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        };

        // 点击关闭
        const closeBtn = notification.querySelector('.notification-close');
        DOMUtils.addEventListener(closeBtn, 'click', hideNotification);

        // 自动关闭
        if (duration > 0) {
            setTimeout(hideNotification, duration);
        }
    }
}

/**
 * 加载状态工具
 */
function showLoading(text = '加载中...') {
    const overlay = DOMUtils.getElementById('loadingOverlay');
    if (overlay) {
        const textElement = overlay.querySelector('.loading-text');
        if (textElement) {
            textElement.textContent = text;
        }
        DOMUtils.addClass(overlay, 'show');
    }
}

function hideLoading() {
    const overlay = DOMUtils.getElementById('loadingOverlay');
    if (overlay) {
        DOMUtils.removeClass(overlay, 'show');
    }
}

/**
 * 通知快捷方法
 */
function showNotification(message, type = 'info', duration = 3000) {
    NotificationUtils.show(message, type, duration);
}

// 导出到全局
window.Utils = {
    Date: DateUtils,
    DOM: DOMUtils,
    String: StringUtils,
    Array: ArrayUtils,
    Storage: StorageUtils,
    Notification: NotificationUtils
};

window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.showNotification = showNotification;

console.log('工具函数模块加载完成');
