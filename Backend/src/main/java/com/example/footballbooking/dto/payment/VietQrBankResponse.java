package com.example.footballbooking.dto.payment;

/**
 * Thông tin ngân hàng lấy từ VietQR API để chủ sân lựa chọn khi cấu hình nhận đặt cọc.
 */
public record VietQrBankResponse(
        String code,
        String bin,
        String shortName,
        String name,
        String logo
) {
}
