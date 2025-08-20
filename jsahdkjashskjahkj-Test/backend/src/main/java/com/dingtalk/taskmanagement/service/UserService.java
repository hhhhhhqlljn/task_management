package com.dingtalk.taskmanagement.service;

import com.dingtalk.taskmanagement.dto.UserDTO;
import com.dingtalk.taskmanagement.entity.User;
import com.dingtalk.taskmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * 用户服务类
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private final UserRepository userRepository;

    /**
     * 根据钉钉用户ID获取或创建用户
     */
    public UserDTO getOrCreateUser(String dingtalkUserId, String name, String department) {
        log.info("获取或创建用户: {}, 姓名: {}", dingtalkUserId, name);
        
        Optional<User> existingUser = userRepository.findByDingtalkUserId(dingtalkUserId);
        
        if (existingUser.isPresent()) {
            User user = existingUser.get();
            // 更新用户信息
            if (name != null && !name.equals(user.getName())) {
                user.setName(name);
            }
            if (department != null && !department.equals(user.getDepartment())) {
                user.setDepartment(department);
            }
            User savedUser = userRepository.save(user);
            return UserDTO.fromEntity(savedUser);
        } else {
            // 创建新用户
            User newUser = new User();
            newUser.setDingtalkUserId(dingtalkUserId);
            newUser.setName(name);
            newUser.setDepartment(department);
            newUser.setIsActive(true);
            
            User savedUser = userRepository.save(newUser);
            log.info("创建新用户成功，ID: {}", savedUser.getId());
            return UserDTO.fromEntity(savedUser);
        }
    }

    /**
     * 根据ID获取用户
     */
    @Transactional(readOnly = true)
    public UserDTO getUserById(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        return UserDTO.fromEntity(user);
    }

    /**
     * 根据钉钉用户ID获取用户
     */
    @Transactional(readOnly = true)
    public UserDTO getUserByDingtalkUserId(String dingtalkUserId) {
        User user = userRepository.findByDingtalkUserId(dingtalkUserId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        return UserDTO.fromEntity(user);
    }

    /**
     * 获取所有激活用户
     */
    @Transactional(readOnly = true)
    public List<UserDTO> getAllActiveUsers() {
        List<User> users = userRepository.findByIsActiveTrue();
        return users.stream()
                .map(UserDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 根据部门获取用户
     */
    @Transactional(readOnly = true)
    public List<UserDTO> getUsersByDepartment(String department) {
        List<User> users = userRepository.findByDepartmentAndIsActiveTrue(department);
        return users.stream()
                .map(UserDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 搜索用户
     */
    @Transactional(readOnly = true)
    public List<UserDTO> searchUsers(String keyword) {
        List<User> users = userRepository.findByNameContaining(keyword);
        return users.stream()
                .map(UserDTO::fromEntity)
                .collect(Collectors.toList());
    }

    /**
     * 更新用户信息
     */
    public UserDTO updateUser(Long userId, UserDTO userDTO) {
        log.info("更新用户信息: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));

        if (userDTO.getName() != null) {
            user.setName(userDTO.getName());
        }
        if (userDTO.getDepartment() != null) {
            user.setDepartment(userDTO.getDepartment());
        }
        if (userDTO.getPosition() != null) {
            user.setPosition(userDTO.getPosition());
        }
        if (userDTO.getPhone() != null) {
            user.setPhone(userDTO.getPhone());
        }
        if (userDTO.getEmail() != null) {
            user.setEmail(userDTO.getEmail());
        }
        if (userDTO.getAvatarUrl() != null) {
            user.setAvatarUrl(userDTO.getAvatarUrl());
        }

        User savedUser = userRepository.save(user);
        log.info("用户信息更新成功，ID: {}", savedUser.getId());
        
        return UserDTO.fromEntity(savedUser);
    }

    /**
     * 停用用户
     */
    public void deactivateUser(Long userId) {
        log.info("停用用户: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        
        user.setIsActive(false);
        userRepository.save(user);
        
        log.info("用户停用成功，ID: {}", userId);
    }

    /**
     * 激活用户
     */
    public void activateUser(Long userId) {
        log.info("激活用户: {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("用户不存在"));
        
        user.setIsActive(true);
        userRepository.save(user);
        
        log.info("用户激活成功，ID: {}", userId);
    }
}
