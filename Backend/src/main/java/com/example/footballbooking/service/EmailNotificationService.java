package com.example.footballbooking.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Dịch vụ gửi email thông báo qua SMTP Gmail cấu hình bởi Admin.
 */
public interface EmailNotificationService {

    /** Dữ liệu phẳng đã trích xuất trong transaction để gửi mail bất đồng bộ an toàn (tránh LazyInitializationException). */
    record BookingEmailPayload(
            Long bookingId,
            String fieldName,
            String fieldAddress,
            String fieldPhone,
            String ownerName,
            String ownerEmail,
            String userFullName,
            String userEmail,
            String userPhone,
            LocalDate bookingDate,
            LocalTime startTime,
            LocalTime endTime,
            BigDecimal totalPrice,
            BigDecimal depositAmount,
            String transferContent
    ) {
    }

    /** Gửi email cho chủ sân khi người chơi xác nhận đã đặt cọc. */
    void notifyOwnerDepositConfirmed(BookingEmailPayload payload);

    /** Gửi email cho người chơi khi chủ sân duyệt xác nhận đặt sân. */
    void notifyUserBookingConfirmed(BookingEmailPayload payload);

    /** Gửi email cho người chơi khi chủ sân từ chối / hủy lượt đặt. */
    void notifyUserBookingRejected(BookingEmailPayload payload);

    /** Gửi email thử nghiệm đồng bộ để Admin kiểm tra cấu hình SMTP Gmail. */
    void sendTestEmail(String toEmail);

    /** Gửi mã OTP 6 chữ số xác thực Gmail khi đăng ký tài khoản (đồng bộ để báo lỗi ngay nếu gửi thất bại). */
    void sendRegistrationOtp(String toEmail, String otpCode, int expiryMinutes);
}
