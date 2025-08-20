package com.dingtalk.taskmanagement.controller;

import com.dingtalk.taskmanagement.dto.UserDTO;
import com.dingtalk.taskmanagement.service.UserService;
import com.dingtalk.taskmanagement.entity.User;
import com.dingtalk.taskmanagement.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Arrays;

/**
 * 用户管理控制器
 */
@Slf4j
@RestController
@RequestMapping("/users")
@RequiredArgsConstructor
@Tag(name = "用户管理", description = "用户相关的API接口")
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;

    @Operation(summary = "获取或创建用户", description = "根据钉钉用户ID获取或创建用户")
    @PostMapping("/dingtalk")
    public ResponseEntity<Map<String, Object>> getOrCreateUser(
            @RequestParam String dingtalkUserId,
            @RequestParam String name,
            @RequestParam(required = false) String department) {
        
        log.info("获取或创建用户: {}", dingtalkUserId);
        
        try {
            UserDTO user = userService.getOrCreateUser(dingtalkUserId, name, department);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", user);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取或创建用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取或创建用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取用户详情", description = "根据用户ID获取用户详细信息")
    @GetMapping("/{userId}")
    public ResponseEntity<Map<String, Object>> getUser(
            @Parameter(description = "用户ID") @PathVariable Long userId) {
        
        try {
            UserDTO user = userService.getUserById(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", user);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "根据钉钉用户ID获取用户", description = "根据钉钉用户ID获取用户信息")
    @GetMapping("/dingtalk/{dingtalkUserId}")
    public ResponseEntity<Map<String, Object>> getUserByDingtalkUserId(
            @Parameter(description = "钉钉用户ID") @PathVariable String dingtalkUserId) {
        
        try {
            UserDTO user = userService.getUserByDingtalkUserId(dingtalkUserId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", user);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("根据钉钉用户ID获取用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取所有激活用户", description = "获取所有激活状态的用户列表")
    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllActiveUsers() {
        try {
            List<UserDTO> users = userService.getAllActiveUsers();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", users);
            response.put("count", users.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取所有激活用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取用户列表失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "根据部门获取用户", description = "获取指定部门的用户列表")
    @GetMapping("/department/{department}")
    public ResponseEntity<Map<String, Object>> getUsersByDepartment(
            @Parameter(description = "部门名称") @PathVariable String department) {
        
        try {
            List<UserDTO> users = userService.getUsersByDepartment(department);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", users);
            response.put("count", users.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("根据部门获取用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取部门用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "搜索用户", description = "根据关键词搜索用户")
    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> searchUsers(
            @Parameter(description = "搜索关键词") @RequestParam String keyword) {
        
        try {
            List<UserDTO> users = userService.searchUsers(keyword);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", users);
            response.put("count", users.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("搜索用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "搜索用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "更新用户信息", description = "更新指定用户的信息")
    @PutMapping("/{userId}")
    public ResponseEntity<Map<String, Object>> updateUser(
            @Parameter(description = "用户ID") @PathVariable Long userId,
            @RequestBody UserDTO userDTO) {
        
        try {
            UserDTO user = userService.updateUser(userId, userDTO);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "用户信息更新成功");
            response.put("data", user);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("更新用户信息失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "更新用户信息失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "停用用户", description = "停用指定的用户")
    @PostMapping("/{userId}/deactivate")
    public ResponseEntity<Map<String, Object>> deactivateUser(
            @Parameter(description = "用户ID") @PathVariable Long userId) {
        
        try {
            userService.deactivateUser(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "用户停用成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("停用用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "停用用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "激活用户", description = "激活指定的用户")
    @PostMapping("/{userId}/activate")
    public ResponseEntity<Map<String, Object>> activateUser(
            @Parameter(description = "用户ID") @PathVariable Long userId) {
        
        try {
            userService.activateUser(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "用户激活成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("激活用户失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "激活用户失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "初始化测试数据", description = "初始化测试用户数据")
    @PostMapping("/init-data")
    public ResponseEntity<Map<String, Object>> initTestData() {
        log.info("初始化测试数据");

        Map<String, Object> response = new HashMap<>();

        try {
            // 检查是否已有数据
            long userCount = userRepository.count();
            if (userCount > 0) {
                response.put("success", true);
                response.put("message", "数据已存在，无需初始化。当前用户数量: " + userCount);
                response.put("userCount", userCount);
                return ResponseEntity.ok(response);
            }

            // 创建测试用户 - 逐个创建以避免批量插入时的约束冲突
            int createdCount = 0;
            String[] userInfos = {
                "test_user_001,张三,信息科,高级工程师",
                "test_user_002,李四,信息科,软件工程师",
                "test_user_003,王五,信息科,产品经理",
                "test_user_004,赵六,信息科,系统管理员",
                "test_user_005,钱七,信息科,测试工程师"
            };

            for (String userInfo : userInfos) {
                String[] parts = userInfo.split(",");
                try {
                    // 检查用户是否已存在
                    if (!userRepository.existsByDingtalkUserId(parts[0])) {
                        User user = createUser(parts[0], parts[1], parts[2], parts[3]);
                        userRepository.save(user);
                        createdCount++;
                        log.info("创建用户成功: {}", parts[1]);
                    } else {
                        log.info("用户已存在，跳过: {}", parts[1]);
                    }
                } catch (Exception e) {
                    log.warn("创建用户失败: {}, 错误: {}", parts[1], e.getMessage());
                }
            }

            response.put("success", true);
            response.put("message", "测试数据初始化完成，创建了 " + createdCount + " 个用户");
            response.put("userCount", createdCount);

            log.info("测试数据初始化成功，创建了 {} 个用户", createdCount);
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            log.error("初始化测试数据失败", e);
            response.put("success", false);
            response.put("message", "初始化失败: " + e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    private User createUser(String dingtalkUserId, String name, String department, String position) {
        User user = new User();
        user.setDingtalkUserId(dingtalkUserId);
        user.setName(name);
        user.setDepartment(department);
        user.setPosition(position);
        user.setIsActive(true);  // 修正方法名
        return user;
    }
}
