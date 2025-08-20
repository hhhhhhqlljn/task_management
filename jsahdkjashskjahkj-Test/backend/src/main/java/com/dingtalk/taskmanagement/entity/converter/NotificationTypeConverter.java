package com.dingtalk.taskmanagement.entity.converter;

import com.dingtalk.taskmanagement.entity.Notification;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Converter(autoApply = true)
public class NotificationTypeConverter implements AttributeConverter<Notification.NotificationType, String> {

    @Override
    public String convertToDatabaseColumn(Notification.NotificationType attribute) {
        return attribute == null ? "system" : attribute.getCode();
    }

    @Override
    public Notification.NotificationType convertToEntityAttribute(String dbData) {
        if (dbData == null) {
            return Notification.NotificationType.SYSTEM;
        }

        // 精确匹配（不区分大小写）
        for (Notification.NotificationType type : Notification.NotificationType.values()) {
            if (type.getCode().equalsIgnoreCase(dbData)) {
                return type;
            }
        }

        // 模糊匹配（兼容处理）
        if (dbData.toLowerCase().contains("syst")) {
            return Notification.NotificationType.SYSTEM;
        } else if (dbData.toLowerCase().contains("task")) {
            return Notification.NotificationType.TASK;
        }

        log.warn("无法识别的通知类型: {}，使用默认SYSTEM", dbData);
        return Notification.NotificationType.SYSTEM;
    }
}