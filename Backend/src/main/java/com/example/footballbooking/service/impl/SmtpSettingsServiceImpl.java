package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.admin.SmtpSettingsResponse;
import com.example.footballbooking.dto.admin.UpdateSmtpSettingsRequest;
import com.example.footballbooking.entity.SystemSetting;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.repository.SystemSettingRepository;
import com.example.footballbooking.service.SmtpSettingsService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lưu và đọc cấu hình SMTP Gmail trong bảng {@code system_settings} với khóa {@code smtp_settings}.
 * Khóa này tách biệt hoàn toàn với {@code site_settings} nên không bao giờ bị lộ qua API công khai.
 */
@Service
public class SmtpSettingsServiceImpl implements SmtpSettingsService {

    private static final Logger log = LoggerFactory.getLogger(SmtpSettingsServiceImpl.class);
    private static final String SMTP_SETTINGS_KEY = "smtp_settings";
    private static final String DEFAULT_HOST = "smtp.gmail.com";
    private static final int DEFAULT_PORT = 587;
    private static final String DEFAULT_FROM_NAME = "Sân Nhà - Đặt sân bóng đá";

    private final SystemSettingRepository systemSettingRepository;
    private final ObjectMapper objectMapper;

    public SmtpSettingsServiceImpl(SystemSettingRepository systemSettingRepository, ObjectMapper objectMapper) {
        this.systemSettingRepository = systemSettingRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public SmtpSettingsResponse getSettings() {
        return toResponse(getRawConfig());
    }

    @Override
    @Transactional(readOnly = true)
    public SmtpConfig getRawConfig() {
        return systemSettingRepository.findById(SMTP_SETTINGS_KEY)
                .map(setting -> {
                    try {
                        if (setting.getSettingValue() != null && !setting.getSettingValue().isBlank()) {
                            return objectMapper.readValue(setting.getSettingValue(), SmtpConfig.class);
                        }
                    } catch (Exception ex) {
                        log.error("Không thể giải mã cấu hình smtp_settings từ DB: {}", ex.getMessage());
                    }
                    return defaultConfig();
                })
                .orElseGet(this::defaultConfig);
    }

    @Override
    @Transactional
    public SmtpSettingsResponse updateSettings(UpdateSmtpSettingsRequest request) {
        SmtpConfig existing = getRawConfig();
        String host = request.host() != null && !request.host().isBlank()
                ? request.host().trim()
                : DEFAULT_HOST;
        int port = request.port() > 0 ? request.port() : DEFAULT_PORT;
        String username = request.username() != null ? request.username().trim() : "";
        String incomingPassword = request.password() != null ? request.password().trim() : "";
        // Nếu Admin không nhập lại mật khẩu mới thì giữ nguyên mật khẩu ứng dụng đã lưu
        String resolvedPassword = !incomingPassword.isEmpty()
                ? incomingPassword
                : (existing.password() != null ? existing.password() : "");
        String fromName = request.fromName() != null && !request.fromName().isBlank()
                ? request.fromName().trim()
                : DEFAULT_FROM_NAME;

        if (request.enabled()) {
            if (username.isEmpty()) {
                throw new BadRequestException("Vui lòng nhập địa chỉ Gmail trước khi bật thông báo SMTP");
            }
            if (resolvedPassword.isEmpty()) {
                throw new BadRequestException("Vui lòng nhập Mật khẩu ứng dụng Gmail (App Password) trước khi bật thông báo SMTP");
            }
        }

        SmtpConfig updated = new SmtpConfig(request.enabled(), host, port, username, resolvedPassword, fromName);
        try {
            String json = objectMapper.writeValueAsString(updated);
            SystemSetting entity = systemSettingRepository.findById(SMTP_SETTINGS_KEY)
                    .orElseGet(() -> new SystemSetting(SMTP_SETTINGS_KEY, json));
            entity.setSettingValue(json);
            systemSettingRepository.save(entity);
            log.info("Admin đã cập nhật cấu hình SMTP Gmail (enabled={}, host={}, port={}, user={}).",
                    updated.enabled(), updated.host(), updated.port(), updated.username());
        } catch (Exception ex) {
            log.error("Lỗi khi lưu cấu hình SMTP vào DB: {}", ex.getMessage(), ex);
            throw new RuntimeException("Không thể lưu cấu hình SMTP: " + ex.getMessage());
        }
        return toResponse(updated);
    }

    private SmtpConfig defaultConfig() {
        return new SmtpConfig(false, DEFAULT_HOST, DEFAULT_PORT, "", "", DEFAULT_FROM_NAME);
    }

    private SmtpSettingsResponse toResponse(SmtpConfig config) {
        return new SmtpSettingsResponse(
                config.enabled(),
                config.host() != null && !config.host().isBlank() ? config.host() : DEFAULT_HOST,
                config.port() > 0 ? config.port() : DEFAULT_PORT,
                config.username() != null ? config.username() : "",
                config.password() != null && !config.password().isBlank(),
                config.fromName() != null && !config.fromName().isBlank() ? config.fromName() : DEFAULT_FROM_NAME
        );
    }
}
