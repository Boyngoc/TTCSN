package com.example.footballbooking.dto.admin;

import java.time.LocalDateTime;

/**
 * DTO phản hồi thông tin liên hệ / đăng ký đối tác cho trang quản trị.
 */
public record ContactMessageResponse(
        Long id,
        String fullName,
        String phone,
        String role,
        String message,
        LocalDateTime createdAt
) {
}
