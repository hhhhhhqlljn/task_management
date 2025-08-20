package com.dingtalk.taskmanagement.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.time.LocalDate;

/**
 * 创建任务请求DTO
 */
@Data
public class TaskCreateRequest {

    @NotBlank(message = "任务标题不能为空")
    private String title;

    private String content;

    @NotNull(message = "负责人ID不能为空")
    private Long assigneeId;

    @NotNull(message = "开始日期不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

    @NotNull(message = "计划完成日期不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate plannedCompletionDate;

    @NotNull(message = "周开始日期不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate weekStartDate;

    @NotNull(message = "周结束日期不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate weekEndDate;

    private String priority = "medium";

    @Min(value = 0, message = "进度不能小于0")
    @Max(value = 100, message = "进度不能大于100")
    private Integer progress = 0;

    private String status = "not-started";
}
