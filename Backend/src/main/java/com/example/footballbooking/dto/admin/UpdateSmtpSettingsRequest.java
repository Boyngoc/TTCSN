package com.example.footballbooking.dto.admin;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Yêu cầu cập nhật cấu hình SMTP Gmail từ trang quản trị Admin.
 */
public record UpdateSmtpSettingsRequest(
        boolean enabled,

        @NotBlank(message = "SMTP Host không được để trống")
        @Size(max = 150, message = "SMTP Host tối đa 150 ký tự")
        String host,

        @Min(value = 1, message = "SMTP Port không hợp lệ")
        @Max(value = 65535, message = "SMTP Port không hợp lệ")
        int port,

        @Size(max = 150, message = "Email gửi tối đa 150 ký tự")
        String username,

        /** Nếu để trống khi cập nhật, hệ thống sẽ giữ nguyên mật khẩu ứng dụng đã lưu trước đó. */
        @Size(max = 200, message = "Mật khẩu ứng dụng tối đa 200 ký tự")
        String password,

        @Size(max = 150, message = "Tên người gửi tối đa 150 ký tự")
        String fromName
) {
}
