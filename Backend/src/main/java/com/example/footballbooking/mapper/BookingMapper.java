package com.example.footballbooking.mapper;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.booking.BookingResponse;
import com.example.footballbooking.dto.booking.DepositInfoResponse;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.service.impl.VietQrServiceImpl;
import org.springframework.data.domain.Page;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Set;

/**
 * Chuyển đổi entity {@link Booking} sang DTO.
 */
public final class BookingMapper {

    private static final int DEFAULT_DEPOSIT_PERCENT = 30;

    private BookingMapper() {
    }

    public static BookingResponse toResponse(Booking booking, boolean reviewed) {
        DepositInfoResponse depositInfo = buildDepositInfo(booking);
        return new BookingResponse(
                booking.getId(),
                booking.getField().getId(),
                booking.getField().getName(),
                booking.getUser().getId(),
                booking.getUser().getFullName(),
                booking.getBookingDate(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getTotalPrice(),
                booking.getStatus(),
                booking.getCreatedAt(),
                reviewed,
                booking.getDepositAmount(),
                booking.getHoldExpiresAt(),
                booking.getDepositConfirmedAt() != null,
                booking.getDepositConfirmedAt(),
                depositInfo
        );
    }

    private static DepositInfoResponse buildDepositInfo(Booking booking) {
        User owner = booking.getField() != null ? booking.getField().getOwner() : null;
        int percent = (owner != null && owner.getDepositPercent() != null)
                ? owner.getDepositPercent()
                : DEFAULT_DEPOSIT_PERCENT;
        BigDecimal depositAmount = booking.getDepositAmount();
        if (depositAmount == null && booking.getTotalPrice() != null) {
            depositAmount = booking.getTotalPrice()
                    .multiply(BigDecimal.valueOf(percent))
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        }
        String transferContent = booking.getId() != null ? "DATCOC SAN " + booking.getId() : "DATCOC SAN";
        boolean configured = owner != null && owner.hasBankSettingsConfigured();
        String qrUrl = configured
                ? VietQrServiceImpl.buildVietQrUrl(
                        owner.getBankCode(),
                        owner.getBankAccountNumber(),
                        owner.getBankAccountName(),
                        depositAmount,
                        transferContent)
                : null;
        return new DepositInfoResponse(
                configured ? owner.getBankCode() : null,
                configured ? owner.getBankName() : null,
                configured ? owner.getBankAccountNumber() : null,
                configured ? owner.getBankAccountName() : null,
                percent,
                depositAmount,
                transferContent,
                qrUrl,
                configured
        );
    }

    /** Map một trang booking; {@code reviewedBookingIds} là id các booking đã được đánh giá. */
    public static PageResponse<BookingResponse> toPageResponse(Page<Booking> page, Set<Long> reviewedBookingIds) {
        return PageResponse.from(page, booking -> toResponse(booking, reviewedBookingIds.contains(booking.getId())));
    }
}
