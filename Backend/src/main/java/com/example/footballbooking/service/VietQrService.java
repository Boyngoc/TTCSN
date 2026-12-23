package com.example.footballbooking.service;

import com.example.footballbooking.dto.payment.VietQrBankResponse;

import java.math.BigDecimal;
import java.util.List;

/**
 * Dịch vụ tích hợp VietQR API: lấy danh sách ngân hàng và sinh URL mã QR chuyển khoản.
 */
public interface VietQrService {

    /** Lấy danh sách ngân hàng từ VietQR API (có cache và danh sách dự phòng). */
    List<VietQrBankResponse> getBanks();

    /** Sinh URL ảnh QR theo chuẩn VietQR Quick Link API. */
    String buildQrUrl(String bankCode,
                      String accountNumber,
                      String accountName,
                      BigDecimal amount,
                      String transferContent);
}
