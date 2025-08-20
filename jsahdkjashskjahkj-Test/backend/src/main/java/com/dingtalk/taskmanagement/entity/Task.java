package com.dingtalk.taskmanagement.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * 任务实体类
 */
@Data
@Entity
@Table(name = "tasks")
@EntityListeners(AuditingEntityListener.class)
@EqualsAndHashCode(callSuper = false)
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignee_id", nullable = false)
    private User assignee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "creator_id", nullable = false)
    private User creator;

    @Column(name = "status")
    private String statusValue = "not-started";

    public TaskStatus getStatus() {
        return TaskStatus.fromCode(statusValue);
    }

    public void setStatus(TaskStatus status) {
        this.statusValue = status.getCode();
    }

    @Column(name = "progress")
    private Integer progress = 0;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "planned_completion_date", nullable = false)
    private LocalDate plannedCompletionDate;

    @Column(name = "actual_completion_date")
    private LocalDate actualCompletionDate;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "week_start_date", nullable = false)
    private LocalDate weekStartDate;

    @Column(name = "week_end_date", nullable = false)
    private LocalDate weekEndDate;

    @Column(name = "priority")
    private String priorityValue = "medium";

    public TaskPriority getPriority() {
        return TaskPriority.fromCode(priorityValue);
    }

    public void setPriority(TaskPriority priority) {
        this.priorityValue = priority.getCode();
    }

    @Column(name = "is_deleted")
    private Boolean isDeleted = false;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /**
     * 任务状态枚举
     */
    public enum TaskStatus {
        NOT_STARTED("not-started", "未开始"),
        IN_PROGRESS("in-progress", "进行中"),
        COMPLETED("completed", "已完成"),
        NOT_NORMAL("not-normal", "未正常进行");

        private final String code;
        private final String description;

        TaskStatus(String code, String description) {
            this.code = code;
            this.description = description;
        }

        public String getCode() {
            return code;
        }

        public String getDescription() {
            return description;
        }

        @Override
        public String toString() {
            return code;
        }

        public static TaskStatus fromCode(String code) {
            for (TaskStatus status : values()) {
                if (status.code.equals(code)) {
                    return status;
                }
            }
            return NOT_STARTED; // 默认值
        }
    }

    /**
     * 任务优先级枚举
     */
    public enum TaskPriority {
        low("low", "低"),
        medium("medium", "中"),
        high("high", "高"),
        urgent("urgent", "紧急");

        private final String code;
        private final String description;

        TaskPriority(String code, String description) {
            this.code = code;
            this.description = description;
        }

        public String getCode() {
            return code;
        }

        public String getDescription() {
            return description;
        }

        public static TaskPriority fromCode(String code) {
            for (TaskPriority priority : values()) {
                if (priority.code.equals(code)) {
                    return priority;
                }
            }
            return medium; // 默认值
        }
    }

    /**
     * 检查任务是否过期
     */
    public boolean isOverdue() {
        if (getStatus() == TaskStatus.COMPLETED) {
            return false;
        }
        return LocalDate.now().isAfter(plannedCompletionDate);
    }

    /**
     * 获取任务持续天数
     */
    public long getDurationDays() {
        return startDate.until(plannedCompletionDate).getDays() + 1;
    }
}
