package com.dingtalk.taskmanagement.controller;

import com.dingtalk.taskmanagement.dto.UserDTO;
import com.dingtalk.taskmanagement.service.DingTalkAuthService;
import com.dingtalk.taskmanagement.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 钉钉认证控制器
 */
@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "钉钉认证", description = "钉钉用户认证相关的API接口")
public class AuthController {

    private final DingTalkAuthService dingTalkAuthService;
    private final UserService userService;

    @Operation(summary = "钉钉用户认证", description = "通过钉钉authCode获取用户信息")
    @PostMapping("/dingtalk")
    public ResponseEntity<Map<String, Object>> authenticateWithDingTalk(
            @RequestBody Map<String, String> request) {
        
        String authCode = request.get("authCode");
        log.info("钉钉用户认证请求，authCode: {}", authCode);
        
        try {
            // 1. 从钉钉获取用户信息
            Map<String, Object> userInfo = dingTalkAuthService.getUserInfoByAuthCode(authCode);

            // 2. 自动创建或更新用户到数据库
            String dingtalkUserId = (String) userInfo.get("dingtalkUserId");
            String name = (String) userInfo.get("name");
            String department = (String) userInfo.get("department");
            String position = (String) userInfo.get("position");
            String avatarUrl = (String) userInfo.get("avatarUrl");

            UserDTO user = userService.getOrCreateUser(dingtalkUserId, name, department);

            // 3. 更新用户的其他信息（职位、头像等）
            if (position != null || avatarUrl != null) {
                UserDTO updateDTO = new UserDTO();
                updateDTO.setPosition(position);
                updateDTO.setAvatarUrl(avatarUrl);
                user = userService.updateUser(user.getId(), updateDTO);
            }

            // 4. 返回完整的用户信息
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("userId", user.getId());
            response.put("dingtalkUserId", user.getDingtalkUserId());
            response.put("name", user.getName());
            response.put("department", user.getDepartment());
            response.put("position", user.getPosition());
            response.put("avatarUrl", user.getAvatarUrl());
            response.put("isNewUser", !userInfo.containsKey("existingUser")); // 标识是否为新用户

            log.info("钉钉用户认证成功，用户ID: {}, 钉钉用户ID: {}", user.getId(), user.getDingtalkUserId());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("钉钉用户认证失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "认证失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }
}
