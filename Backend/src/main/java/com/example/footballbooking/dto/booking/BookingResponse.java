package com.example.footballbooking.dto.booking;

import com.example.footballbooking.enums.BookingStatus;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * Thông tin booking trả về cho Client, kèm thông tin giữ chỗ 5 phút và đặt cọc VietQR.
 */
public record BookingResponse(
        Long id,
        Long fieldId,
        String fieldName,
        Long userId,
        String userFullName,

        @JsonFormat(pattern = "yyyy-MM-dd")
        LocalDate bookingDate,

        @JsonFormat(pattern = "HH:mm")
        LocalTime startTime,

        @JsonFormat(pattern = "HH:mm")
        LocalTime endTime,

        BigDecimal totalPrice,
        BookingStatus status,
        LocalDateTime createdAt,

        /** Booking đã có đánh giá hay chưa — Frontend dựa vào đây để ẩn nút "Viết đánh giá". */
        boolean reviewed,

        /** Số tiền cần đặt cọc cho lượt đặt này. */
        BigDecimal depositAmount,

        /** Thời điểm hết hạn giữ chỗ 5 phút (nếu chưa xác nhận cọc sẽ tự hủy sau mốc này). */
        LocalDateTime holdExpiresAt,

        /** Số giây giữ chỗ còn lại tính theo đồng hồ server (tránh lệch múi giờ / đồng hồ client). */
        Long holdRemainingSeconds,

        /** Người chơi đã bấm xác nhận đã chuyển khoản đặt cọc hay chưa. */
        boolean depositConfirmed,

        /** Thời điểm người chơi xác nhận đã đặt cọc. */
        LocalDateTime depositConfirmedAt,

        /** Thông tin tài khoản ngân hàng & mã VietQR của chủ sân để đặt cọc. */
        DepositInfoResponse depositInfo
) {
}
