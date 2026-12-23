package com.example.footballbooking.dto.booking;

import java.math.BigDecimal;

/**
 * Thông tin chuyển khoản đặt cọc VietQR gắn với một lượt đặt sân.
 */
public record DepositInfoResponse(
        String bankCode,
        String bankName,
        String bankAccountNumber,
        String bankAccountName,
        Integer depositPercent,
        BigDecimal depositAmount,
        String transferContent,
        String qrUrl,
        boolean configured
) {
}
