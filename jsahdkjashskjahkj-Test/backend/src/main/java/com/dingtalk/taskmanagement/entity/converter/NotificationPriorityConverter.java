package com.dingtalk.taskmanagement.entity.converter;

import com.dingtalk.taskmanagement.entity.Notification;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import lombok.extern.slf4j.Slf4j;

/**
 * 通知优先级枚举转换器
 * 用于处理枚举与数据库存储值之间的转换
 */
@Slf4j
@Converter(autoApply = true)
public class NotificationPriorityConverter implements AttributeConverter<Notification.NotificationPriority, String> {

    @Override
    public String convertToDatabaseColumn(Notification.NotificationPriority attribute) {
        return attribute == null ? "medium" : attribute.getCode();
    }

    @Override
    public Notification.NotificationPriority convertToEntityAttribute(String dbData) {
        if (dbData == null) {
            return Notification.NotificationPriority.medium;
        }

        // 精确匹配（不区分大小写）
        for (Notification.NotificationPriority priority : Notification.NotificationPriority.values()) {
            if (priority.getCode().equalsIgnoreCase(dbData)) {
                return priority;
            }
        }

        log.warn("无法识别的优先级: {}，使用默认medium", dbData);
        return Notification.NotificationPriority.medium;
    }
}