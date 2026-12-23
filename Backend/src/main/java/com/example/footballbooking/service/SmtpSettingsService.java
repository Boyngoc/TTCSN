package com.example.footballbooking.service;

import com.example.footballbooking.dto.admin.SmtpSettingsResponse;
import com.example.footballbooking.dto.admin.UpdateSmtpSettingsRequest;

/**
 * Quản lý cấu hình SMTP Gmail do Admin thiết lập (lưu trong bảng {@code system_settings}).
 */
public interface SmtpSettingsService {

    /** Cấu hình nội bộ đầy đủ (gồm mật khẩu ứng dụng) chỉ dùng trong tầng Service để gửi mail. */
    record SmtpConfig(
            boolean enabled,
            String host,
            int port,
            String username,
            String password,
            String fromName
    ) {
        public boolean isReady() {
            return enabled
                    && host != null && !host.isBlank()
                    && username != null && !username.isBlank()
                    && password != null && !password.isBlank();
        }
    }

    /** Lấy cấu hình SMTP để hiển thị cho Admin (đã ẩn mật khẩu). */
    SmtpSettingsResponse getSettings();

    /** Lấy cấu hình đầy đủ cho dịch vụ gửi email nội bộ. */
    SmtpConfig getRawConfig();

    /** Cập nhật cấu hình SMTP Gmail. */
    SmtpSettingsResponse updateSettings(UpdateSmtpSettingsRequest request);
}
