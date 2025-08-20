package com.dingtalk.taskmanagement.service;

import com.dingtalk.taskmanagement.dto.TaskCreateRequest;
import com.dingtalk.taskmanagement.dto.TaskDTO;
import com.dingtalk.taskmanagement.dto.TaskUpdateRequest;
import com.dingtalk.taskmanagement.entity.Task;
import com.dingtalk.taskmanagement.entity.User;
import com.dingtalk.taskmanagement.repository.TaskRepository;
import com.dingtalk.taskmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.DayOfWeek;
import java.util.List;
import java.util.stream.Collectors;

/**
 * 任务服务类
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    /**
     * 创建任务
     */
    public TaskDTO createTask(TaskCreateRequest request, Long creatorId) {
        log.info("创建任务: {}, 创建人ID: {}", request.getTitle(), creatorId);
        
        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new RuntimeException("创建人不存在"));
        
        User assignee = userRepository.findById(request.getAssigneeId())
                .orElseThrow(() -> new RuntimeException("负责人不存在"));

        Task task = new Task();
        task.setTitle(request.getTitle());
        task.setContent(request.getContent());
        task.setAssignee(assignee);
        task.setCreator(creator);
        task.setStatus(Task.TaskStatus.valueOf(request.getStatus().toUpperCase().replace("-", "_")));
        task.setProgress(request.getProgress());
        task.setStartDate(request.getStartDate());
        task.setPlannedCompletionDate(request.getPlannedCompletionDate());
        task.setWeekStartDate(request.getWeekStartDate());
        task.setWeekEndDate(request.getWeekEndDate());
        task.setPriority(Task.TaskPriority.valueOf(request.getPriority().toLowerCase()));

        Task savedTask = taskRepository.save(task);
        log.info("任务创建成功，ID: {}", savedTask.getId());
        
        return TaskDTO.fromEntity(savedTask);
    }

    /**
     * 更新任务
     */
    public TaskDTO updateTask(Long taskId, TaskUpdateRequest request) {
        log.info("更新任务: {}", taskId);
        
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("任务不存在"));

        if (request.getTitle() != null) {
            task.setTitle(request.getTitle());
        }
        if (request.getContent() != null) {
            task.setContent(request.getContent());
        }
        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new RuntimeException("负责人不存在"));
            task.setAssignee(assignee);
        }
        if (request.getStatus() != null) {
            Task.TaskStatus newStatus = Task.TaskStatus.fromCode(request.getStatus());
            task.setStatus(newStatus);

            // 如果状态改为已完成，设置实际完成日期
            if (newStatus == Task.TaskStatus.COMPLETED && task.getActualCompletionDate() == null) {
                task.setActualCompletionDate(LocalDate.now());
                task.setProgress(100);
            }
        }
        if (request.getProgress() != null) {
            task.setProgress(request.getProgress());
        }
        if (request.getStartDate() != null) {
            task.setStartDate(request.getStartDate());
        }
        if (request.getPlannedCompletionDate() != null) {
            task.setPlannedCompletionDate(request.getPlannedCompletionDate());
        }
        if (request.getActualCompletionDate() != null) {
            task.setActualCompletionDate(request.getActualCompletionDate());
        }
        if (request.getReason() != null) {
            task.setReason(request.getReason());
        }
        if (request.getPriority() != null) {
            Task.TaskPriority priority = Task.TaskPriority.fromCode(request.getPriority());
            task.setPriority(priority);
        }

        Task savedTask = taskRepository.save(task);
        log.info("任务更新成功，ID: {}", savedTask.getId());
        
        return TaskDTO.fromEntity(savedTask);
    }

    /**
     * 获取任务详情
     */
    @Transactional(readOnly = true)
    public TaskDTO getTaskById(Long taskId) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("任务不存在"));
        return TaskDTO.fromEntity(task);
    }

    /**
     * 删除任务（软删除）
     */
    public void deleteTask(Long taskId) {
        log.info("删除任务: {}", taskId);
        
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new RuntimeException("任务不存在"));
        
        task.setIsDeleted(true);
        taskRepository.save(task);
        
        log.info("任务删除成功，ID: {}", taskId);
    }

    /**
     * 获取当前周任务
     */
    @Transactional(readOnly = true)
    public List<TaskDTO> getCurrentWeekTasks() {
        LocalDate weekStart = getWeekStart(LocalDate.now());
        log.info("获取当前周任务，计算的周开始日期: {}", weekStart);

        List<Task> tasks = taskRepository.findCurrentWeekTasks(weekStart);
        log.info("找到当前周任务数量: {}", tasks.size());

        // 如果没有找到任务，尝试查询所有任务的weekStartDate来调试
        if (tasks.isEmpty()) {
            List<Task> allTasks = taskRepository.findAll();
            log.info("数据库中总任务数量: {}", allTasks.size());
            allTasks.forEach(task -> {
                log.info("任务ID: {}, 标题: {}, weekStartDate: {}, weekEndDate: {}",
                    task.getId(), task.getTitle(), task.getWeekStartDate(), task.getWeekEndDate());
            });
        }

        return tasks.stream()
                .map(TaskDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 获取指定周的任务
     */
    @Transactional(readOnly = true)
    public List<TaskDTO> getWeekTasks(LocalDate weekStart) {
        List<Task> tasks = taskRepository.findCurrentWeekTasks(weekStart);
        return tasks.stream()
                .map(TaskDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 获取历史任务
     */
    @Transactional(readOnly = true)
    public List<TaskDTO> getHistoryTasks(LocalDate startDate, LocalDate endDate) {
        List<Task> tasks = taskRepository.findHistoryTasks(startDate, endDate);
        return tasks.stream()
                .map(TaskDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 获取用户任务
     */
    @Transactional(readOnly = true)
    public Page<TaskDTO> getUserTasks(Long userId, Pageable pageable) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        
        Page<Task> tasks = taskRepository.findByAssigneeAndIsDeletedFalse(user, pageable);
        return tasks.map(TaskDTO::fromEntity);
    }

    /**
     * 获取周开始日期（周一）
     */
    private LocalDate getWeekStart(LocalDate date) {
        return date.with(DayOfWeek.MONDAY);
    }

    /**
     * 获取周结束日期（周日）
     */
    private LocalDate getWeekEnd(LocalDate date) {
        return date.with(DayOfWeek.SUNDAY);
    }

    /**
     * 批量创建任务
     */
    public List<TaskDTO> createTasks(List<TaskCreateRequest> requests, Long creatorId) {
        log.info("批量创建任务，数量: {}, 创建人ID: {}", requests.size(), creatorId);
        
        return requests.stream()
                .map(request -> createTask(request, creatorId))
                .collect(Collectors.toList());
    }
}
