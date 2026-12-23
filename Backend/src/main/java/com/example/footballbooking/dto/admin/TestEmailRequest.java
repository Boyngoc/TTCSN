package com.example.footballbooking.dto.admin;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Yêu cầu gửi email thử nghiệm để kiểm tra cấu hình SMTP Gmail.
 */
public record TestEmailRequest(
        @NotBlank(message = "Email nhận thử nghiệm không được để trống")
        @Email(message = "Email nhận không đúng định dạng")
        String toEmail
) {
}
