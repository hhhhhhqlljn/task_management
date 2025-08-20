package com.dingtalk.taskmanagement.dto;

import com.dingtalk.taskmanagement.entity.Notification;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 通知数据传输对象
 */
@Data
public class NotificationDTO {
    private Long id;
    private String title;
    private String content;
    private String type;
    private String typeDescription;
    private Long relatedTaskId;
    private Boolean isRead;
    private String priority;
    private String priorityDescription;
    private LocalDateTime createdAt;
    private LocalDateTime readAt;

    // 用户信息
    private Long userId;
    private String userDingtalkId;
    private String userName;

    // 关联任务信息（可选）
    private String taskTitle;

    /**
     * 从实体类转换
     */
    public static NotificationDTO fromEntity(Notification notification) {
        NotificationDTO dto = new NotificationDTO();

        // 基础信息
        dto.setId(notification.getId());
        dto.setTitle(notification.getTitle());
        dto.setContent(notification.getContent());

        // 枚举类型信息
        dto.setType(notification.getType().getCode());
        dto.setTypeDescription(notification.getType().getDescription());
        dto.setPriority(notification.getPriority().getCode());
        dto.setPriorityDescription(notification.getPriority().getDescription());

        // 状态信息
        dto.setIsRead(notification.getIsRead());
        dto.setCreatedAt(notification.getCreatedAt());
        dto.setReadAt(notification.getReadAt());

        // 用户信息
        if (notification.getUser() != null) {
            dto.setUserId(notification.getUser().getId());
            dto.setUserDingtalkId(notification.getUser().getDingtalkUserId());
            dto.setUserName(notification.getUser().getName());
        }

        // 关联任务信息
        if (notification.getRelatedTask() != null) {
            dto.setRelatedTaskId(notification.getRelatedTask().getId());
            dto.setTaskTitle(notification.getRelatedTask().getTitle());
        }

        return dto;
    }

    /**
     * 转换为实体类（用于创建/更新操作）
     */
    public Notification toEntity() {
        Notification notification = new Notification();
        notification.setTitle(this.title);
        notification.setContent(this.content);
        // 注意：枚举类型需要在Service层处理转换
        return notification;
    }
}