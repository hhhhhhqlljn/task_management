-- 钉钉任务管理系统数据库初始化脚本
-- 数据库: ding_database
-- 用户: ding_database
-- 密码: 12345678

USE ding_database;

-- 删除已存在的表（如果存在）
-- 注意：需要按照外键依赖关系的逆序删除表
SET FOREIGN_KEY_CHECKS = 0;  -- 临时禁用外键检查

DROP TABLE IF EXISTS task_history;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS users;

-- 删除视图（如果存在）
DROP VIEW IF EXISTS current_week_tasks;
DROP VIEW IF EXISTS task_statistics;

SET FOREIGN_KEY_CHECKS = 1;  -- 重新启用外键检查

-- 用户表
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    dingtalk_user_id VARCHAR(100) UNIQUE NOT NULL COMMENT '钉钉用户ID',
    name VARCHAR(100) NOT NULL COMMENT '用户姓名',
    avatar_url VARCHAR(500) COMMENT '头像URL',
    department VARCHAR(100) COMMENT '部门',
    position VARCHAR(100) COMMENT '职位',
    phone VARCHAR(20) COMMENT '手机号',
    email VARCHAR(100) COMMENT '邮箱',
    is_active BOOLEAN DEFAULT TRUE COMMENT '是否激活',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 任务表
CREATE TABLE tasks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(200) NOT NULL COMMENT '任务标题',
    content TEXT COMMENT '任务内容描述',
    assignee_id BIGINT NOT NULL COMMENT '负责人ID',
    creator_id BIGINT NOT NULL COMMENT '创建人ID',
    status ENUM('not-started', 'in-progress', 'completed', 'not-normal') DEFAULT 'not-started' COMMENT '任务状态',
    progress INT DEFAULT 0 COMMENT '任务进度(0-100)',
    start_date DATE NOT NULL COMMENT '开始日期',
    planned_completion_date DATE NOT NULL COMMENT '计划完成日期',
    actual_completion_date DATE NULL COMMENT '实际完成日期',
    reason TEXT COMMENT '未正常进行原因',
    week_start_date DATE NOT NULL COMMENT '所属周的开始日期',
    week_end_date DATE NOT NULL COMMENT '所属周的结束日期',
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium' COMMENT '优先级',
    is_deleted BOOLEAN DEFAULT FALSE COMMENT '是否删除',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (assignee_id) REFERENCES users(id),
    FOREIGN KEY (creator_id) REFERENCES users(id),
    INDEX idx_assignee_week (assignee_id, week_start_date),
    INDEX idx_status (status),
    INDEX idx_dates (start_date, planned_completion_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='任务表';

-- 任务历史记录表
CREATE TABLE task_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    task_id BIGINT NOT NULL COMMENT '任务ID',
    user_id BIGINT NOT NULL COMMENT '操作用户ID',
    action_type ENUM('create', 'update', 'delete', 'status_change', 'progress_update') NOT NULL COMMENT '操作类型',
    old_value TEXT COMMENT '旧值(JSON格式)',
    new_value TEXT COMMENT '新值(JSON格式)',
    description VARCHAR(500) COMMENT '操作描述',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    FOREIGN KEY (task_id) REFERENCES tasks(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_task_time (task_id, created_at),
    INDEX idx_user_time (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='任务历史记录表';

-- 通知消息表
CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL COMMENT '接收用户ID',
    title VARCHAR(200) NOT NULL COMMENT '通知标题',
    content TEXT NOT NULL COMMENT '通知内容',
    type ENUM('task', 'system', 'deadline', 'reminder') DEFAULT 'system' COMMENT '通知类型',
    related_task_id BIGINT NULL COMMENT '关联任务ID',
    is_read BOOLEAN DEFAULT FALSE COMMENT '是否已读',
    priority ENUM('low', 'medium', 'high') DEFAULT 'medium' COMMENT '优先级',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    read_at TIMESTAMP NULL COMMENT '阅读时间',
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (related_task_id) REFERENCES tasks(id),
    INDEX idx_user_read (user_id, is_read),
    INDEX idx_created_time (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='通知消息表';

-- 插入测试用户数据
INSERT INTO users (dingtalk_user_id, name, department, position) VALUES
('test_user_001', '张三', '信息科', '高级工程师'),
('test_user_002', '李四', '信息科', '软件工程师'),
('test_user_003', '王五', '信息科', '产品经理'),
('test_user_004', '赵六', '信息科', '系统管理员'),
('test_user_005', '钱七', '信息科', '测试工程师');

-- 插入测试任务数据
INSERT INTO tasks (title, content, assignee_id, creator_id, status, progress, start_date, planned_completion_date, week_start_date, week_end_date) VALUES
('完成季度报告初稿', '编写2025年第二季度工作总结报告，包括项目进展、数据分析等内容', 1, 1, 'in-progress', 50, '2025-06-02', '2025-06-09', '2025-06-02', '2025-06-08'),
('新功能模块开发与测试', '开发用户管理模块的新功能，包括权限控制和数据验证', 2, 1, 'not-started', 0, '2025-06-03', '2025-06-11', '2025-06-02', '2025-06-08'),
('客户需求调研与分析', '收集客户反馈，分析产品改进需求，制定优化方案', 3, 1, 'completed', 100, '2025-06-02', '2025-06-08', '2025-06-02', '2025-06-08'),
('服务器日常维护和巡检', '检查服务器运行状态，更新安全补丁，备份重要数据', 4, 1, 'not-normal', 10, '2025-06-04', '2025-06-10', '2025-06-02', '2025-06-08'),
('开发1', '前端界面优化开发任务', 1, 1, 'in-progress', 36, '2025-06-04', '2025-06-06', '2025-06-02', '2025-06-08'),
('开发2', '后端API接口开发任务', 2, 1, 'in-progress', 78, '2025-06-04', '2025-06-06', '2025-06-02', '2025-06-08'),
('开发3', '数据库优化任务', 5, 1, 'completed', 100, '2025-06-04', '2025-06-06', '2025-06-02', '2025-06-08');

-- 插入上周任务数据
INSERT INTO tasks (title, content, assignee_id, creator_id, status, progress, start_date, planned_completion_date, actual_completion_date, week_start_date, week_end_date) VALUES
('制定本季度工作计划', '制定2025年第二季度详细工作计划和目标', 1, 1, 'completed', 100, '2025-05-26', '2025-05-28', '2025-05-28', '2025-05-26', '2025-06-01'),
('部门周会', '召开信息科周例会，讨论工作进展和问题', 1, 1, 'completed', 100, '2025-05-30', '2025-05-30', '2025-05-30', '2025-05-26', '2025-06-01'),
('软件更新部署', '部署新版本软件到生产环境', 2, 1, 'not-normal', 80, '2025-05-29', '2025-06-01', NULL, '2025-05-26', '2025-06-01'),
('服务器维护', '定期服务器维护和性能优化', 4, 1, 'completed', 100, '2025-05-27', '2025-05-29', '2025-05-29', '2025-05-26', '2025-06-01');

-- 插入历史任务数据
INSERT INTO tasks (title, content, assignee_id, creator_id, status, progress, start_date, planned_completion_date, actual_completion_date, week_start_date, week_end_date) VALUES
('上季度数据分析报告', '分析第一季度业务数据，生成详细报告', 1, 1, 'completed', 100, '2025-04-10', '2025-04-20', '2025-04-19', '2025-04-07', '2025-04-13'),
('系统升级维护', '升级核心系统版本，确保稳定运行', 2, 1, 'completed', 100, '2025-04-21', '2025-04-25', '2025-04-24', '2025-04-21', '2025-04-27'),
('客户满意度调查', '开展客户满意度调查，收集反馈意见', 3, 1, 'completed', 100, '2025-04-23', '2025-04-30', '2025-04-29', '2025-04-21', '2025-04-27');

-- 插入测试通知数据
INSERT INTO notifications (user_id, title, content, type, related_task_id) VALUES
(1, '任务提醒', '您的任务"完成季度报告初稿"即将到期，请及时完成', 'deadline', 1),
(1, '系统消息', '系统将于今晚22:00-23:00进行维护，请及时保存工作内容', 'system', NULL),
(2, '任务分配', '您有一个新的任务已分配："新功能模块开发与测试"', 'task', 2);

-- 创建视图：当前周任务视图
CREATE VIEW current_week_tasks AS
SELECT 
    t.*,
    u.name as assignee_name,
    creator.name as creator_name
FROM tasks t
JOIN users u ON t.assignee_id = u.id
JOIN users creator ON t.creator_id = creator.id
WHERE t.week_start_date = (
    SELECT DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
) AND t.is_deleted = FALSE;

-- 创建视图：任务统计视图
CREATE VIEW task_statistics AS
SELECT 
    DATE(week_start_date) as week_start,
    COUNT(*) as total_tasks,
    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
    SUM(CASE WHEN status = 'in-progress' THEN 1 ELSE 0 END) as in_progress_tasks,
    SUM(CASE WHEN status = 'not-started' THEN 1 ELSE 0 END) as not_started_tasks,
    SUM(CASE WHEN status = 'not-normal' THEN 1 ELSE 0 END) as abnormal_tasks,
    AVG(progress) as avg_progress
FROM tasks 
WHERE is_deleted = FALSE
GROUP BY week_start_date;

COMMIT;
