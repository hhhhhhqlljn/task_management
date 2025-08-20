package com.dingtalk.taskmanagement.repository;

import com.dingtalk.taskmanagement.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * 用户数据访问层
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * 根据钉钉用户ID查找用户
     */
    Optional<User> findByDingtalkUserId(String dingtalkUserId);

    /**
     * 根据钉钉用户ID查找用户（忽略大小写）
     */
    Optional<User> findByDingtalkUserIdIgnoreCase(String dingtalkUserId);

    /**
     * 查找激活状态的用户
     */
    List<User> findByIsActiveTrue();

    /**
     * 根据部门查找用户
     */
    List<User> findByDepartmentAndIsActiveTrue(String department);

    /**
     * 根据姓名模糊查询用户
     */
    @Query("SELECT u FROM User u WHERE u.name LIKE %:name% AND u.isActive = true")
    List<User> findByNameContaining(@Param("name") String name);

    /**
     * 检查钉钉用户ID是否存在
     */
    boolean existsByDingtalkUserId(String dingtalkUserId);

    /**
     * 根据邮箱查找用户
     */
    Optional<User> findByEmailAndIsActiveTrue(String email);

    /**
     * 根据手机号查找用户
     */
    Optional<User> findByPhoneAndIsActiveTrue(String phone);
}
