package com.dingtalk.taskmanagement.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import com.dingtalk.taskmanagement.entity.converter.NotificationPriorityConverter;
import com.dingtalk.taskmanagement.entity.converter.NotificationTypeConverter;

import java.time.LocalDateTime;

/**
 * 通知消息实体类
 */
@Data
@Entity
@Table(name = "notifications")
@EntityListeners(AuditingEntityListener.class)
@EqualsAndHashCode(callSuper = false)
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "type", columnDefinition = "ENUM('task','system','deadline','reminder')")
    @Convert(converter = NotificationTypeConverter.class)
    private NotificationType type = NotificationType.SYSTEM;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_task_id")
    private Task relatedTask;

    @Column(name = "is_read")
    private Boolean isRead = false;

    @Column(name = "priority", columnDefinition = "ENUM('low','medium','high')")
    @Convert(converter = NotificationPriorityConverter.class)
    private NotificationPriority priority = NotificationPriority.medium;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    /**
     * 通知类型枚举
     */
    public enum NotificationType {
        TASK("task", "任务"),
        SYSTEM("system", "系统"),
        DEADLINE("deadline", "截止日期"),
        REMINDER("reminder", "提醒");

        private final String code;
        private final String description;

        NotificationType(String code, String description) {
            this.code = code;
            this.description = description;
        }

        public String getCode() {
            return code;
        }

        public String getDescription() {
            return description;
        }
    }

    /**
     * 通知优先级枚举
     */
    public enum NotificationPriority {
        low("low", "低"),
        medium("medium", "中"),
        high("high", "高");

        private final String code;
        private final String description;

        NotificationPriority(String code, String description) {
            this.code = code;
            this.description = description;
        }

        public String getCode() {
            return code;
        }

        public String getDescription() {
            return description;
        }
    }

    /**
     * 标记为已读
     */
    public void markAsRead() {
        this.isRead = true;
        this.readAt = LocalDateTime.now();
    }
}
