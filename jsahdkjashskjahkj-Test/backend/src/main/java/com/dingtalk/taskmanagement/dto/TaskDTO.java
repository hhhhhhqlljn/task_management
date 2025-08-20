package com.dingtalk.taskmanagement.dto;

import com.dingtalk.taskmanagement.entity.Task;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 任务数据传输对象
 */
@Data
public class TaskDTO {

    private Long id;
    private String title;
    private String content;
    private Long assigneeId;
    private String assigneeName;
    private String assigneeInitial;
    private Long creatorId;
    private String creatorName;
    private String status;
    private String statusText;
    private Integer progress;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate plannedCompletionDate;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate actualCompletionDate;
    
    private String reason;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate weekStartDate;
    
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate weekEndDate;
    
    private String priority;
    private String priorityText;
    private Boolean isOverdue;
    private Long durationDays;
    
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;
    
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;

    /**
     * 从实体转换为DTO
     */
    public static TaskDTO fromEntity(Task task) {
        TaskDTO dto = new TaskDTO();
        dto.setId(task.getId());
        dto.setTitle(task.getTitle());
        dto.setContent(task.getContent());
        
        if (task.getAssignee() != null) {
            dto.setAssigneeId(task.getAssignee().getId());
            dto.setAssigneeName(task.getAssignee().getName());
            dto.setAssigneeInitial(task.getAssignee().getNameInitial());
        }
        
        if (task.getCreator() != null) {
            dto.setCreatorId(task.getCreator().getId());
            dto.setCreatorName(task.getCreator().getName());
        }
        
        dto.setStatus(task.getStatus().getCode());
        dto.setStatusText(task.getStatus().getDescription());
        dto.setProgress(task.getProgress());
        dto.setStartDate(task.getStartDate());
        dto.setPlannedCompletionDate(task.getPlannedCompletionDate());
        dto.setActualCompletionDate(task.getActualCompletionDate());
        dto.setReason(task.getReason());
        dto.setWeekStartDate(task.getWeekStartDate());
        dto.setWeekEndDate(task.getWeekEndDate());
        dto.setPriority(task.getPriority().getCode());
        dto.setPriorityText(task.getPriority().getDescription());
        dto.setIsOverdue(task.isOverdue());
        dto.setDurationDays(task.getDurationDays());
        dto.setCreatedAt(task.getCreatedAt());
        dto.setUpdatedAt(task.getUpdatedAt());
        
        return dto;
    }
}
