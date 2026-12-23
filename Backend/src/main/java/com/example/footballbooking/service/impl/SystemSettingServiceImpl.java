package com.example.footballbooking.service.impl;

import com.example.footballbooking.entity.SystemSetting;
import com.example.footballbooking.repository.SystemSettingRepository;
import com.example.footballbooking.service.SystemSettingService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Hiện thực nghiệp vụ cài đặt website lưu trong bảng {@code system_settings}
 * (khóa {@code site_settings}).
 */
@Service
public class SystemSettingServiceImpl implements SystemSettingService {

    private static final Logger log = LoggerFactory.getLogger(SystemSettingServiceImpl.class);
    private static final String SITE_SETTINGS_KEY = "site_settings";

    private final SystemSettingRepository systemSettingRepository;
    private final ObjectMapper objectMapper;

    public SystemSettingServiceImpl(SystemSettingRepository systemSettingRepository, ObjectMapper objectMapper) {
        this.systemSettingRepository = systemSettingRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getSiteSettings() {
        Map<String, Object> merged = new LinkedHashMap<>(getDefaultSiteSettings());
        systemSettingRepository.findById(SITE_SETTINGS_KEY).ifPresent(setting -> {
            try {
                if (setting.getSettingValue() != null && !setting.getSettingValue().isBlank()) {
                    Map<String, Object> saved = objectMapper.readValue(
                            setting.getSettingValue(),
                            new TypeReference<Map<String, Object>>() {
                            });
                    merged.putAll(saved);
                }
            } catch (Exception e) {
                log.error("Không thể giải mã cấu hình site_settings từ cơ sở dữ liệu: {}", e.getMessage());
            }
        });
        return merged;
    }

    @Override
    @Transactional
    public Map<String, Object> updateSiteSettings(Map<String, Object> settings) {
        Map<String, Object> current = new LinkedHashMap<>(getSiteSettings());
        if (settings != null) {
            current.putAll(settings);
        }

        try {
            String json = objectMapper.writeValueAsString(current);
            SystemSetting entity = systemSettingRepository.findById(SITE_SETTINGS_KEY)
                    .orElseGet(() -> new SystemSetting(SITE_SETTINGS_KEY, json));
            entity.setSettingValue(json);
            systemSettingRepository.save(entity);
            log.info("Đã cập nhật cài đặt site_settings vào cơ sở dữ liệu MySQL.");
        } catch (Exception e) {
            log.error("Lỗi khi lưu site_settings vào DB: {}", e.getMessage(), e);
            throw new RuntimeException("Không thể lưu cấu hình hệ thống: " + e.getMessage());
        }

        return current;
    }

    @Override
    @Transactional
    public Map<String, Object> resetSiteSettings() {
        Map<String, Object> defaults = getDefaultSiteSettings();
        try {
            String json = objectMapper.writeValueAsString(defaults);
            SystemSetting entity = systemSettingRepository.findById(SITE_SETTINGS_KEY)
                    .orElseGet(() -> new SystemSetting(SITE_SETTINGS_KEY, json));
            entity.setSettingValue(json);
            systemSettingRepository.save(entity);
            log.info("Đã khôi phục cấu hình mặc định site_settings trong MySQL.");
        } catch (Exception e) {
            log.error("Lỗi khi khôi phục site_settings: {}", e.getMessage(), e);
            throw new RuntimeException("Không thể khôi phục cấu hình mặc định: " + e.getMessage());
        }
        return defaults;
    }

    private Map<String, Object> getDefaultSiteSettings() {
        Map<String, Object> defaults = new LinkedHashMap<>();
        defaults.put("siteName", "Sân Nhà");
        defaults.put("siteBadge", "Football booking");
        defaults.put("siteTitle", "Sân Nhà — Đặt sân bóng dễ dàng");
        defaults.put("siteDescription",
                "Nền tảng đặt sân bóng đá công nghệ hàng đầu, kết nối cầu thủ đam mê với các cụm sân chất lượng cao tại Hà Nội và toàn quốc.");
        defaults.put("logoType", "icon");
        defaults.put("logoUrl", "");
        defaults.put("heroBadge", "NỀN TẢNG ĐẶT SÂN BÓNG ĐÁ TRỰC TUYẾN 2026");
        defaults.put("phone", "1900 6868 / 0901 234 567");
        defaults.put("email", "hotro@sannha.vn");
        defaults.put("supportEmail", "support@footballbooking.com");
        defaults.put("address", "Hà Nội & TP. Hồ Chí Minh");
        defaults.put("workingHours", "06:00 - 23:00 (Tất cả các ngày)");
        defaults.put("zaloUrl", "https://zalo.me/0901234567");
        defaults.put("facebookUrl", "https://facebook.com/sannha");
        defaults.put("footerDescription",
                "Nền tảng đặt sân bóng đá công nghệ hàng đầu, kết nối cầu thủ đam mê với các cụm sân chất lượng cao tại Hà Nội và toàn quốc.");
        defaults.put("copyrightText", "All Rights Reserved.");
        defaults.put("announcementText",
                "Chào mừng bạn đến với Sân Nhà! Đặt sân nhanh chóng, giữ chỗ 5 phút & thanh toán cọc VietQR.");
        defaults.put("announcementEnabled", false);
        return defaults;
    }
}
