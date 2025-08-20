package com.dingtalk.taskmanagement.controller;

import com.dingtalk.taskmanagement.dto.TaskCreateRequest;
import com.dingtalk.taskmanagement.dto.TaskDTO;
import com.dingtalk.taskmanagement.dto.TaskUpdateRequest;
import com.dingtalk.taskmanagement.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 任务管理控制器
 */
@Slf4j
@RestController
@RequestMapping("/tasks")
@RequiredArgsConstructor
@Tag(name = "任务管理", description = "任务相关的API接口")
public class TaskController {

    private final TaskService taskService;

    @Operation(summary = "创建任务", description = "创建新的任务")
    @PostMapping
    public ResponseEntity<Map<String, Object>> createTask(
            @Valid @RequestBody TaskCreateRequest request,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") Long creatorId) {
        
        log.info("创建任务请求: {}", request.getTitle());
        
        try {
            TaskDTO task = taskService.createTask(request, creatorId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "任务创建成功");
            response.put("data", task);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("创建任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "创建任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "批量创建任务", description = "批量创建多个任务")
    @PostMapping("/batch")
    public ResponseEntity<Map<String, Object>> createTasks(
            @Valid @RequestBody List<TaskCreateRequest> requests,
            @RequestHeader(value = "X-User-Id", defaultValue = "1") Long creatorId) {
        
        log.info("批量创建任务请求，数量: {}", requests.size());
        
        try {
            List<TaskDTO> tasks = taskService.createTasks(requests, creatorId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "任务批量创建成功");
            response.put("data", tasks);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("批量创建任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "批量创建任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "更新任务", description = "更新指定任务的信息")
    @PutMapping("/{taskId}")
    public ResponseEntity<Map<String, Object>> updateTask(
            @Parameter(description = "任务ID") @PathVariable Long taskId,
            @Valid @RequestBody TaskUpdateRequest request) {
        
        log.info("更新任务请求: {}", taskId);
        
        try {
            TaskDTO task = taskService.updateTask(taskId, request);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "任务更新成功");
            response.put("data", task);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("更新任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "更新任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取任务详情", description = "根据ID获取任务详细信息")
    @GetMapping("/{taskId}")
    public ResponseEntity<Map<String, Object>> getTask(
            @Parameter(description = "任务ID") @PathVariable Long taskId) {
        
        try {
            TaskDTO task = taskService.getTaskById(taskId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", task);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "删除任务", description = "删除指定的任务")
    @DeleteMapping("/{taskId}")
    public ResponseEntity<Map<String, Object>> deleteTask(
            @Parameter(description = "任务ID") @PathVariable Long taskId) {
        
        try {
            taskService.deleteTask(taskId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "任务删除成功");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("删除任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "删除任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取当前周任务", description = "获取当前周的所有任务")
    @GetMapping("/current-week")
    public ResponseEntity<Map<String, Object>> getCurrentWeekTasks() {
        try {
            List<TaskDTO> tasks = taskService.getCurrentWeekTasks();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tasks);
            response.put("count", tasks.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取当前周任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取当前周任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取指定周任务", description = "获取指定周的所有任务")
    @GetMapping("/week")
    public ResponseEntity<Map<String, Object>> getWeekTasks(
            @Parameter(description = "周开始日期") 
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate weekStart) {
        
        try {
            List<TaskDTO> tasks = taskService.getWeekTasks(weekStart);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tasks);
            response.put("count", tasks.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取指定周任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取指定周任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取历史任务", description = "获取指定日期范围内的历史任务")
    @GetMapping("/history")
    public ResponseEntity<Map<String, Object>> getHistoryTasks(
            @Parameter(description = "开始日期") 
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate startDate,
            @Parameter(description = "结束日期") 
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM-dd") LocalDate endDate) {
        
        try {
            List<TaskDTO> tasks = taskService.getHistoryTasks(startDate, endDate);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tasks);
            response.put("count", tasks.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取历史任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取历史任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    @Operation(summary = "获取用户任务", description = "获取指定用户的任务列表")
    @GetMapping("/user/{userId}")
    public ResponseEntity<Map<String, Object>> getUserTasks(
            @Parameter(description = "用户ID") @PathVariable Long userId,
            @Parameter(description = "页码") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "每页大小") @RequestParam(defaultValue = "20") int size) {
        
        try {
            Pageable pageable = PageRequest.of(page, size);
            Page<TaskDTO> tasks = taskService.getUserTasks(userId, pageable);
            
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tasks.getContent());
            response.put("totalElements", tasks.getTotalElements());
            response.put("totalPages", tasks.getTotalPages());
            response.put("currentPage", tasks.getNumber());
            response.put("size", tasks.getSize());
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("获取用户任务失败", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", "获取用户任务失败: " + e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }
}
