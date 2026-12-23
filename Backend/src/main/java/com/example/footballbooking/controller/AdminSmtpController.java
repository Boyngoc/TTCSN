package com.example.footballbooking.controller;

import com.example.footballbooking.dto.ApiResponse;
import com.example.footballbooking.dto.admin.SmtpSettingsResponse;
import com.example.footballbooking.dto.admin.TestEmailRequest;
import com.example.footballbooking.dto.admin.UpdateSmtpSettingsRequest;
import com.example.footballbooking.service.EmailNotificationService;
import com.example.footballbooking.service.SmtpSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * REST API quản trị cấu hình SMTP Gmail cho hệ thống thông báo email (chỉ ADMIN).
 */
@RestController
@RequestMapping("/api/admin/smtp-settings")
@Tag(name = "Admin - SMTP Settings", description = "Cấu hình SMTP Gmail gửi email thông báo")
@SecurityRequirement(name = "bearerAuth")
public class AdminSmtpController {

    private final SmtpSettingsService smtpSettingsService;
    private final EmailNotificationService emailNotificationService;

    public AdminSmtpController(SmtpSettingsService smtpSettingsService,
                               EmailNotificationService emailNotificationService) {
        this.smtpSettingsService = smtpSettingsService;
        this.emailNotificationService = emailNotificationService;
    }

    @GetMapping
    @Operation(summary = "Lấy cấu hình SMTP Gmail hiện tại (ẩn mật khẩu)")
    public ResponseEntity<ApiResponse<SmtpSettingsResponse>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success(smtpSettingsService.getSettings()));
    }

    @PutMapping
    @Operation(summary = "Lưu cấu hình SMTP Gmail")
    public ResponseEntity<ApiResponse<SmtpSettingsResponse>> updateSettings(
            @Valid @RequestBody UpdateSmtpSettingsRequest request) {
        SmtpSettingsResponse updated = smtpSettingsService.updateSettings(request);
        return ResponseEntity.ok(ApiResponse.success("Đã lưu cấu hình SMTP Gmail thành công", updated));
    }

    @PostMapping("/test")
    @Operation(summary = "Gửi email kiểm tra kết nối SMTP Gmail")
    public ResponseEntity<ApiResponse<Void>> sendTest(@Valid @RequestBody TestEmailRequest request) {
        emailNotificationService.sendTestEmail(request.toEmail());
        return ResponseEntity.ok(ApiResponse.success(
                "Đã gửi email kiểm tra thành công tới " + request.toEmail().trim(), null));
    }
}
