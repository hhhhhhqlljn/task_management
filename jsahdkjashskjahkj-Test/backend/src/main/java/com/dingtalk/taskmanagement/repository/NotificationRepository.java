package com.dingtalk.taskmanagement.repository;

import com.dingtalk.taskmanagement.entity.Notification;
import com.dingtalk.taskmanagement.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 通知消息数据访问层
 */
@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /**
     * 根据用户查找通知（分页）
     */
    Page<Notification> findByUserOrderByCreatedAtDesc(User user, Pageable pageable);

    /**
     * 根据用户查找未读通知
     */
    List<Notification> findByUserAndIsReadFalseOrderByCreatedAtDesc(User user);

    /**
     * 统计用户未读通知数量
     */
    long countByUserAndIsReadFalse(User user);

    /**
     * 根据用户和通知类型查找通知
     */
    List<Notification> findByUserAndTypeOrderByCreatedAtDesc(User user, Notification.NotificationType type);

    /**
     * 根据用户和已读状态查找通知
     */
    Page<Notification> findByUserAndIsReadOrderByCreatedAtDesc(User user, Boolean isRead, Pageable pageable);

    /**
     * 批量标记用户的所有通知为已读
     */
    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true, n.readAt = :readAt WHERE n.user = :user AND n.isRead = false")
    int markAllAsReadByUser(@Param("user") User user, @Param("readAt") LocalDateTime readAt);

    /**
     * 删除指定时间之前的已读通知
     */
    @Modifying
    @Query("DELETE FROM Notification n WHERE n.isRead = true AND n.readAt < :beforeDate")
    int deleteReadNotificationsBefore(@Param("beforeDate") LocalDateTime beforeDate);

    /**
     * 根据优先级查找通知
     */
    List<Notification> findByUserAndPriorityOrderByCreatedAtDesc(User user, Notification.NotificationPriority priority);

    /**
     * 查找最近的通知
     */
    @Query("SELECT n FROM Notification n WHERE n.user = :user ORDER BY n.createdAt DESC")
    List<Notification> findRecentNotifications(@Param("user") User user, Pageable pageable);

    /**
     * 根据关联任务查找通知
     */
    List<Notification> findByRelatedTaskIdOrderByCreatedAtDesc(Long taskId);

    /**
     * 根据用户ID查找通知（分页，按创建时间倒序）
     */
    Page<Notification> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    /**
     * 统计用户未读通知数量（根据用户ID）
     */
    long countByUserIdAndIsReadFalse(Long userId);

    /**
     * 批量标记用户的所有通知为已读（根据用户ID）
     */
    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true, n.readAt = :readAt WHERE n.user.id = :userId AND n.isRead = false")
    int markAllAsReadByUserId(@Param("userId") Long userId, @Param("readAt") LocalDateTime readAt);

    /**
     * 批量删除通知
     */
    @Modifying
    @Query("DELETE FROM Notification n WHERE n.id IN :ids")
    int deleteByIdIn(@Param("ids") List<Long> ids);
}
