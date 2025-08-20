package com.dingtalk.taskmanagement.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

/**
 * 钉钉认证服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DingTalkAuthService {

    @Value("${dingtalk.app-key}")
    private String appKey;

    @Value("${dingtalk.app-secret}")
    private String appSecret;

    @Value("${dingtalk.corp-id}")
    private String corpId;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * 通过authCode获取用户信息
     */
    public Map<String, Object> getUserInfoByAuthCode(String authCode) {
        try {
            // 1. 获取access_token
            String accessToken = getAccessToken();
            
            // 2. 通过authCode获取用户ID
            String userId = getUserIdByAuthCode(accessToken, authCode);
            
            // 3. 获取用户详细信息
            return getUserDetailInfo(accessToken, userId);
            
        } catch (Exception e) {
            log.error("获取钉钉用户信息失败", e);
            throw new RuntimeException("获取用户信息失败: " + e.getMessage());
        }
    }

    /**
     * 获取钉钉access_token
     */
    private String getAccessToken() {
        String url = "https://oapi.dingtalk.com/gettoken?appkey=" + appKey + "&appsecret=" + appSecret;
        
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);
            Map<String, Object> result = response.getBody();
            
            if (result != null && "0".equals(String.valueOf(result.get("errcode")))) {
                return (String) result.get("access_token");
            } else {
                throw new RuntimeException("获取access_token失败: " + result.get("errmsg"));
            }
        } catch (Exception e) {
            log.error("获取access_token失败", e);
            throw new RuntimeException("获取access_token失败: " + e.getMessage());
        }
    }

    /**
     * 通过authCode获取用户ID
     */
    private String getUserIdByAuthCode(String accessToken, String authCode) {
        String url = "https://oapi.dingtalk.com/topapi/v2/user/getuserinfo?access_token=" + accessToken;
        
        Map<String, String> requestBody = new HashMap<>();
        requestBody.put("code", authCode);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, String>> entity = new HttpEntity<>(requestBody, headers);
        
        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            Map<String, Object> result = response.getBody();
            
            if (result != null && "0".equals(String.valueOf(result.get("errcode")))) {
                Map<String, Object> resultData = (Map<String, Object>) result.get("result");
                return (String) resultData.get("userid");
            } else {
                throw new RuntimeException("获取用户ID失败: " + result.get("errmsg"));
            }
        } catch (Exception e) {
            log.error("通过authCode获取用户ID失败", e);
            throw new RuntimeException("获取用户ID失败: " + e.getMessage());
        }
    }

    /**
     * 获取用户详细信息
     */
    private Map<String, Object> getUserDetailInfo(String accessToken, String userId) {
        String url = "https://oapi.dingtalk.com/topapi/v2/user/get?access_token=" + accessToken;
        
        Map<String, String> requestBody = new HashMap<>();
        requestBody.put("userid", userId);
        
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, String>> entity = new HttpEntity<>(requestBody, headers);
        
        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(url, entity, Map.class);
            Map<String, Object> result = response.getBody();
            
            if (result != null && "0".equals(String.valueOf(result.get("errcode")))) {
                Map<String, Object> resultData = (Map<String, Object>) result.get("result");
                
                Map<String, Object> userInfo = new HashMap<>();
                userInfo.put("dingtalkUserId", resultData.get("userid"));
                userInfo.put("name", resultData.get("name"));
                userInfo.put("position", resultData.get("position"));
                userInfo.put("avatarUrl", resultData.get("avatar"));
                
                // 获取部门信息
                Object deptIdList = resultData.get("dept_id_list");
                if (deptIdList != null) {
                    // 这里可以进一步调用API获取部门名称
                    userInfo.put("department", "信息科"); // 暂时使用默认部门
                } else {
                    userInfo.put("department", "信息科");
                }
                
                return userInfo;
            } else {
                throw new RuntimeException("获取用户详细信息失败: " + result.get("errmsg"));
            }
        } catch (Exception e) {
            log.error("获取用户详细信息失败", e);
            throw new RuntimeException("获取用户详细信息失败: " + e.getMessage());
        }
    }
}
