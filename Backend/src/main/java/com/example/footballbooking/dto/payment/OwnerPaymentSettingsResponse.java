package com.example.footballbooking.dto.payment;

/**
 * Cấu hình tài khoản ngân hàng nhận đặt cọc VietQR của chủ sân.
 */
public record OwnerPaymentSettingsResponse(
        String bankCode,
        String bankName,
        String bankAccountNumber,
        String bankAccountName,
        Integer depositPercent,
        boolean configured
) {
}
