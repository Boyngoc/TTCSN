package com.example.footballbooking.dto.admin;

/**
 * Thông tin cấu hình SMTP Gmail trả về cho Admin (không bao giờ trả mật khẩu gốc).
 */
public record SmtpSettingsResponse(
        boolean enabled,
        String host,
        int port,
        String username,
        boolean hasPassword,
        String fromName
) {
}
