package com.dingtalk.taskmanagement.dto;

import com.dingtalk.taskmanagement.entity.User;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 用户数据传输对象
 */
@Data
public class UserDTO {

    private Long id;
    private String dingtalkUserId;
    private String name;
    private String nameInitial;
    private String avatarUrl;
    private String department;
    private String position;
    private String phone;
    private String email;
    private Boolean isActive;
    
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime createdAt;
    
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime updatedAt;

    /**
     * 从实体转换为DTO
     */
    public static UserDTO fromEntity(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setDingtalkUserId(user.getDingtalkUserId());
        dto.setName(user.getName());
        dto.setNameInitial(user.getNameInitial());
        dto.setAvatarUrl(user.getAvatarUrl());
        dto.setDepartment(user.getDepartment());
        dto.setPosition(user.getPosition());
        dto.setPhone(user.getPhone());
        dto.setEmail(user.getEmail());
        dto.setIsActive(user.getIsActive());
        dto.setCreatedAt(user.getCreatedAt());
        dto.setUpdatedAt(user.getUpdatedAt());
        return dto;
    }
}
