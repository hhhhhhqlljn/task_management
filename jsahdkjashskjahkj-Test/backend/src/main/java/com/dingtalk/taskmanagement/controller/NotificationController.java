package com.dingtalk.taskmanagement.controller;

import com.dingtalk.taskmanagement.entity.Notification;
import com.dingtalk.taskmanagement.entity.User;
import com.dingtalk.taskmanagement.repository.NotificationRepository;
import com.dingtalk.taskmanagement.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.apache.hc.client5.http.classic.methods.HttpPost;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.core5.http.ContentType;
import org.apache.hc.core5.http.io.entity.StringEntity;
import org.apache.hc.core5.http.io.entity.EntityUtils;
import com.dingtalk.taskmanagement.dto.NotificationDTO;
import java.util.List;
import java.util.stream.Collectors;
import java.time.LocalDateTime;
import java.util.ArrayList;

import java.util.HashMap;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Optional;
import org.springframework.transaction.annotation.Transactional;

/**
 * 通知管理控制器
 */
@Slf4j
@RestController
@RequestMapping("/notifications")
@RequiredArgsConstructor
@Tag(name = "通知管理", description = "通知相关的API接口")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    @Value("${dingtalk.app-key}")
    private String appKey;

    @Value("${dingtalk.app-secret}")
    private String appSecret;

    @Value("${dingtalk.agent-id}")
    private Integer agentId;

    @Value("${dingtalk.corp-id}")
    private String corpId;

    @Value("${dingtalk.mock-mode:false}")
    private boolean mockMode;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Operation(summary = "获取用户通知", description = "获取指定用户的通知列表（分页）")
    @GetMapping("/user/{userId}")
    public ResponseEntity<Map<String, Object>> getUserNotifications(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        Map<String, Object> response = new HashMap<>();
        try {
            Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
            Page<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);

            // 转换为DTO
            List<NotificationDTO> dtos = notifications.getContent().stream()
                    .map(notification -> {
                        NotificationDTO dto = new NotificationDTO();
                        dto.setId(notification.getId());
                        dto.setTitle(notification.getTitle());
                        dto.setContent(notification.getContent());
                        dto.setType(notification.getType().getCode());
                        dto.setIsRead(notification.getIsRead());
                        dto.setCreatedAt(notification.getCreatedAt());
                        dto.setReadAt(notification.getReadAt());
                        dto.setPriority(notification.getPriority().getCode());
                        // 如果有关联任务，设置任务ID
                        if (notification.getRelatedTask() != null) {
//                            dto.setRelatedId(notification.getRelatedTask().getId());
                        }
                        return dto;
                    })
                    .collect(Collectors.toList());

            response.put("success", true);
            response.put("data", dtos);
            response.put("totalElements", notifications.getTotalElements());
            response.put("totalPages", notifications.getTotalPages());
            response.put("currentPage", page);
            response.put("pageSize", size);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取用户通知失败", e);
            response.put("success", false);
            response.put("message", "获取通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @Operation(summary = "获取未读通知数量", description = "获取指定用户的未读通知数量")
    @GetMapping("/user/{userId}/unread-count")
    public ResponseEntity<Map<String, Object>> getUnreadNotificationCount(@PathVariable Long userId) {

        log.info("获取未读通知数量: userId={}", userId);

        Map<String, Object> response = new HashMap<>();

        try {
            long unreadCount = notificationRepository.countByUserIdAndIsReadFalse(userId);

            response.put("success", true);
            response.put("data", unreadCount);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("获取未读通知数量失败", e);
            response.put("success", false);
            response.put("message", "获取未读通知数量失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @Operation(summary = "标记通知为已读", description = "将指定通知标记为已读")
    @PutMapping("/{notificationId}/read")
    public ResponseEntity<Map<String, Object>> markNotificationAsRead(@PathVariable Long notificationId) {

        log.info("标记通知为已读: notificationId={}", notificationId);

        Map<String, Object> response = new HashMap<>();

        try {
            Notification notification = notificationRepository.findById(notificationId)
                    .orElseThrow(() -> new RuntimeException("通知不存在"));

            notification.markAsRead();
            notificationRepository.save(notification);

            response.put("success", true);
            response.put("message", "通知已标记为已读");

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("标记通知为已读失败", e);
            response.put("success", false);
            response.put("message", "标记通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @Operation(summary = "批量标记通知为已读", description = "将指定用户的所有未读通知标记为已读")
    @PutMapping("/user/{userId}/mark-all-read")
    @Transactional // 添加事务注解
    public ResponseEntity<Map<String, Object>> markAllNotificationsAsRead(
            @PathVariable Long userId,
            @RequestBody(required = false) Map<String, Object> requestBody) {

        log.info("批量标记通知为已读: userId={}", userId);

        Map<String, Object> response = new HashMap<>();

        try {
            // 1. 验证用户是否存在
            Optional<User> userOptional = userRepository.findById(userId);
            if (!userOptional.isPresent()) {
                response.put("success", false);
                response.put("message", "用户不存在");
                return ResponseEntity.badRequest().body(response);
            }

            // 2. 执行批量更新
            int updatedCount = notificationRepository.markAllAsReadByUserId(userId, LocalDateTime.now());

            response.put("success", true);
            response.put("message", "已标记 " + updatedCount + " 条通知为已读");
            response.put("updatedCount", updatedCount);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("批量标记通知为已读失败", e);
            response.put("success", false);
            response.put("message", "批量标记通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @Operation(summary = "创建系统通知", description = "创建新的系统通知")
    @PostMapping
    public ResponseEntity<Map<String, Object>> createNotification(
            @RequestBody Map<String, Object> requestBody) {

        log.info("创建系统通知请求: requestBody={}", requestBody);

        Map<String, Object> response = new HashMap<>();

        try {
            // 1. 获取请求参数
            Long userId = Long.valueOf(requestBody.get("userId").toString());
            String message = requestBody.get("message").toString();
            String title = requestBody.get("title") != null ? requestBody.get("title").toString() : "系统通知";
            String typeCode = requestBody.get("type") != null ? requestBody.get("type").toString() : "system";
            String priorityCode = requestBody.get("priority") != null ? requestBody.get("priority").toString() : "medium";
            Long relatedTaskId = requestBody.get("relatedId") != null ? Long.valueOf(requestBody.get("relatedId").toString()) : null;

            // 2. 查找用户信息
            Optional<User> userOptional = userRepository.findById(userId);
            if (!userOptional.isPresent()) {
                response.put("success", false);
                response.put("message", "用户不存在");
                return ResponseEntity.badRequest().body(response);
            }

            User user = userOptional.get();

            // 3. 创建并保存系统内通知
            Notification systemNotification = new Notification();
            systemNotification.setUser(user);
            systemNotification.setTitle(title);
            systemNotification.setContent(message);

            // 设置通知类型
            Notification.NotificationType notificationType = convertToNotificationType(typeCode);
            systemNotification.setType(notificationType);

            // 设置优先级
            Notification.NotificationPriority priority = convertToNotificationPriority(priorityCode);
            systemNotification.setPriority(priority);

            systemNotification.setIsRead(false);

            notificationRepository.save(systemNotification);
            log.info("已创建系统内通知: userId={}, notificationId={}", userId, systemNotification.getId());

            response.put("success", true);
            response.put("message", "系统通知创建成功");
            response.put("notificationId", systemNotification.getId());
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("创建系统通知失败", e);
            response.put("success", false);
            response.put("message", "创建系统通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @Operation(summary = "删除通知", description = "删除指定通知")
    @DeleteMapping("/{notificationId}")
    @Transactional // 添加事务注解
    public ResponseEntity<Map<String, Object>> deleteNotification(@PathVariable Long notificationId) {

        log.info("删除通知: notificationId={}", notificationId);

        Map<String, Object> response = new HashMap<>();

        try {
            Optional<Notification> notificationOptional = notificationRepository.findById(notificationId);
            if (!notificationOptional.isPresent()) {
                response.put("success", false);
                response.put("message", "通知不存在");
                return ResponseEntity.badRequest().body(response);
            }

            notificationRepository.deleteById(notificationId);

            response.put("success", true);
            response.put("message", "通知删除成功");

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("删除通知失败", e);
            response.put("success", false);
            response.put("message", "删除通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }



    @Operation(summary = "批量删除通知", description = "批量删除多个通知")
    @PostMapping("/delete-batch")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteMultipleNotifications(
            @RequestBody Map<String, Object> requestBody) {

        log.info("批量删除通知请求: requestBody={}", requestBody);

        Map<String, Object> response = new HashMap<>();

        try {
            @SuppressWarnings("unchecked")
            List<Object> notificationIds = (List<Object>) requestBody.get("notificationIds");

            if (notificationIds == null || notificationIds.isEmpty()) {
                response.put("success", false);
                response.put("message", "请提供要删除的通知ID列表");
                return ResponseEntity.badRequest().body(response);
            }

            log.info("开始批量删除通知，ID列表: {}", notificationIds);

            // 修复：正确处理不同类型的ID
            List<Long> idsToDelete = new ArrayList<>();
            for (Object id : notificationIds) {
                if (id instanceof Integer) {
                    idsToDelete.add(((Integer) id).longValue());
                } else if (id instanceof String) {
                    try {
                        idsToDelete.add(Long.parseLong((String) id));
                    } catch (NumberFormatException e) {
                        log.warn("无效的ID格式: {}", id);
                        continue; // 跳过无效的ID
                    }
                } else if (id instanceof Long) {
                    idsToDelete.add((Long) id);
                } else {
                    log.warn("不支持的ID类型: {}", id.getClass().getName());
                }
            }

            if (idsToDelete.isEmpty()) {
                response.put("success", false);
                response.put("message", "没有有效的通知ID");
                return ResponseEntity.badRequest().body(response);
            }

            log.info("转换后的ID列表: {}", idsToDelete);

            // 使用批量删除方法
            int deletedCount = notificationRepository.deleteByIdIn(idsToDelete);

            log.info("批量删除完成，成功删除 {} 条通知", deletedCount);

            response.put("success", true);
            response.put("message", "成功删除 " + deletedCount + " 条通知");
            response.put("deletedCount", deletedCount);

            return ResponseEntity.ok(response);

        } catch (ClassCastException e) {
            log.error("请求体格式错误", e);
            response.put("success", false);
            response.put("message", "请求格式错误: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        } catch (Exception e) {
            log.error("批量删除通知失败", e);
            response.put("success", false);
            response.put("message", "批量删除通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }



    /**
     * 发送钉钉通知
     */
    @Operation(summary = "发送钉钉通知", description = "向指定用户发送钉钉通知消息")
    @PostMapping("/dingtalk")
    public ResponseEntity<Map<String, Object>> sendDingTalkNotification(
            @RequestBody Map<String, Object> requestBody) {

        log.info("发送钉钉通知请求: requestBody={}", requestBody);

        Map<String, Object> response = new HashMap<>();

        try {
            // 1. 获取请求参数
            Long userId = Long.valueOf(requestBody.get("userId").toString());
            String message = requestBody.get("message").toString();

            // 2. 查找用户信息
            Optional<User> userOptional = userRepository.findById(userId);
            if (!userOptional.isPresent()) {
                response.put("success", false);
                response.put("message", "用户不存在");
                return ResponseEntity.badRequest().body(response);
            }

            User user = userOptional.get();
            String dingtalkUserId = user.getDingtalkUserId();

            if (dingtalkUserId == null || dingtalkUserId.isEmpty()) {
                response.put("success", false);
                response.put("message", "用户未绑定钉钉账号");
                return ResponseEntity.badRequest().body(response);
            }

            // 3. 获取钉钉访问令牌
            String accessToken = getAccessToken();

            // 4. 构建通知消息
            Map<String, Object> notificationMessage = new HashMap<>();
            notificationMessage.put("agent_id", agentId);
            notificationMessage.put("userid_list", dingtalkUserId);
            notificationMessage.put("msg", Map.of(
                    "msgtype", "text",
                    "text", Map.of("content", message)
            ));

            // 4. 发送通知到钉钉
            sendToDingTalkAPI(accessToken, notificationMessage);

            // 5. 创建并保存系统内通知
            Notification systemNotification = new Notification();
            systemNotification.setUser(user);
            systemNotification.setTitle("钉钉通知");
            systemNotification.setContent(message);
            systemNotification.setType(Notification.NotificationType.SYSTEM);
            systemNotification.setPriority(Notification.NotificationPriority.medium);
            systemNotification.setIsRead(false);

            notificationRepository.save(systemNotification);
            log.info("已创建系统内通知: userId={}, notificationId={}", userId, systemNotification.getId());

            response.put("success", true);
            response.put("message", "钉钉通知和系统内通知发送成功");
            response.put("systemNotificationId", systemNotification.getId());
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("发送钉钉通知失败", e);
            response.put("success", false);
            response.put("message", "发送钉钉通知失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    /**
     * 将字符串转换为通知类型枚举
     */
    private Notification.NotificationType convertToNotificationType(String typeCode) {
        for (Notification.NotificationType type : Notification.NotificationType.values()) {
            if (type.getCode().equalsIgnoreCase(typeCode)) {
                return type;
            }
        }
        return Notification.NotificationType.SYSTEM;
    }

    /**
     * 将字符串转换为通知优先级枚举
     */
    private Notification.NotificationPriority convertToNotificationPriority(String priorityCode) {
        for (Notification.NotificationPriority priority : Notification.NotificationPriority.values()) {
            if (priority.getCode().equalsIgnoreCase(priorityCode)) {
                return priority;
            }
        }
        return Notification.NotificationPriority.medium;
    }

    /**
     * 获取钉钉访问令牌
     */
    private String getAccessToken() throws Exception {
        // 在模拟模式下直接返回模拟的访问令牌
        if (mockMode) {
            log.info("钉钉接口模拟模式: 返回模拟的访问令牌");
            return "mock_access_token_123456";
        }

        String url = "https://oapi.dingtalk.com/gettoken?appkey=" + appKey + "&appsecret=" + appSecret;

        try (CloseableHttpClient client = HttpClients.createDefault()) {
            HttpPost post = new HttpPost(url);
            try (org.apache.hc.core5.http.ClassicHttpResponse response = client.execute(post)) {
                String responseBody = EntityUtils.toString(response.getEntity());
                Map<String, Object> result = objectMapper.readValue(responseBody, Map.class);

                if (result.containsKey("errcode") && (int)result.get("errcode") == 0) {
                    return (String) result.get("access_token");
                } else {
                    throw new RuntimeException("获取钉钉访问令牌失败: " + responseBody);
                }
            }
        }
    }

    /**
     * 发送请求到钉钉API
     */
    private void sendToDingTalkAPI(String accessToken, Map<String, Object> message) throws Exception {
        // 在模拟模式下不实际调用API
        if (mockMode) {
            log.info("钉钉接口模拟模式: 模拟发送钉钉通知消息={}", message);
            return;
        }

        String url = "https://oapi.dingtalk.com/topapi/message/corpconversation/asyncsend_v2?access_token=" + accessToken;

        try (CloseableHttpClient client = HttpClients.createDefault()) {
            HttpPost post = new HttpPost(url);
            post.setHeader("Content-Type", "application/json");

            String messageJson = objectMapper.writeValueAsString(message);
            post.setEntity(new StringEntity(messageJson, ContentType.APPLICATION_JSON));

            try (org.apache.hc.core5.http.ClassicHttpResponse response = client.execute(post)) {
                String responseBody = EntityUtils.toString(response.getEntity());
                Map<String, Object> result = objectMapper.readValue(responseBody, Map.class);

                if (result.containsKey("errcode") && (int)result.get("errcode") != 0) {
                    throw new RuntimeException("发送钉钉通知失败: " + responseBody);
                }
            }
        }
    }
}