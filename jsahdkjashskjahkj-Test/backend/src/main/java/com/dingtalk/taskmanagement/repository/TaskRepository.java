package com.dingtalk.taskmanagement.repository;

import com.dingtalk.taskmanagement.entity.Task;
import com.dingtalk.taskmanagement.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * 任务数据访问层
 */
@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {

    /**
     * 根据负责人和周开始日期查找任务
     */
    List<Task> findByAssigneeAndWeekStartDateAndIsDeletedFalse(User assignee, LocalDate weekStartDate);

    /**
     * 根据周开始日期查找所有任务
     */
    List<Task> findByWeekStartDateAndIsDeletedFalse(LocalDate weekStartDate);

    /**
     * 根据日期范围查找任务
     */
    @Query("SELECT t FROM Task t WHERE t.weekStartDate >= :startDate AND t.weekEndDate <= :endDate AND t.isDeleted = false")
    List<Task> findByDateRange(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /**
     * 根据负责人查找任务（分页）
     */
    Page<Task> findByAssigneeAndIsDeletedFalse(User assignee, Pageable pageable);

    /**
     * 根据状态查找任务
     */
    List<Task> findByStatusValueAndIsDeletedFalse(String statusValue);

    /**
     * 根据负责人和状态查找任务
     */
    List<Task> findByAssigneeAndStatusValueAndIsDeletedFalse(User assignee, String statusValue);

    /**
     * 查找即将到期的任务（未完成且计划完成日期在指定天数内）
     */
    @Query("SELECT t FROM Task t WHERE t.statusValue != 'completed' AND t.plannedCompletionDate BETWEEN :startDate AND :endDate AND t.isDeleted = false")
    List<Task> findUpcomingTasks(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /**
     * 查找过期任务
     */
    @Query("SELECT t FROM Task t WHERE t.statusValue != 'completed' AND t.plannedCompletionDate < :currentDate AND t.isDeleted = false")
    List<Task> findOverdueTasks(@Param("currentDate") LocalDate currentDate);

    /**
     * 根据创建人查找任务
     */
    List<Task> findByCreatorAndIsDeletedFalse(User creator);

    /**
     * 根据标题模糊查询任务
     */
    @Query("SELECT t FROM Task t WHERE t.title LIKE %:keyword% AND t.isDeleted = false")
    List<Task> findByTitleContaining(@Param("keyword") String keyword);

    /**
     * 统计用户在指定周的任务数量
     */
    @Query("SELECT COUNT(t) FROM Task t WHERE t.assignee = :assignee AND t.weekStartDate = :weekStartDate AND t.isDeleted = false")
    long countByAssigneeAndWeekStartDate(@Param("assignee") User assignee, @Param("weekStartDate") LocalDate weekStartDate);

    /**
     * 统计指定状态的任务数量
     */
    long countByStatusValueAndIsDeletedFalse(String statusValue);

    /**
     * 查找当前周任务
     */
    @Query("SELECT t FROM Task t WHERE t.weekStartDate = :weekStart AND t.isDeleted = false ORDER BY t.startDate, t.createdAt")
    List<Task> findCurrentWeekTasks(@Param("weekStart") LocalDate weekStart);

    /**
     * 查找历史任务（指定日期范围）
     */
    @Query("SELECT t FROM Task t WHERE t.plannedCompletionDate BETWEEN :startDate AND :endDate AND t.isDeleted = false ORDER BY t.plannedCompletionDate DESC")
    List<Task> findHistoryTasks(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /**
     * 根据负责人查找当前周任务
     */
    @Query("SELECT t FROM Task t WHERE t.assignee = :assignee AND t.weekStartDate = :weekStart AND t.isDeleted = false ORDER BY t.startDate")
    List<Task> findCurrentWeekTasksByAssignee(@Param("assignee") User assignee, @Param("weekStart") LocalDate weekStart);
}
