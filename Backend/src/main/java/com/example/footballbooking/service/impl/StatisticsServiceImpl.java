package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.admin.StatisticsResponse;
import com.example.footballbooking.enums.BookingStatus;
import com.example.footballbooking.enums.Role;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.StatisticsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Hiện thực nghiệp vụ thống kê.
 */
@Service
public class StatisticsServiceImpl implements StatisticsService {

    // Các trạng thái được tính vào doanh thu
    private static final List<BookingStatus> REVENUE_STATUSES =
            List.of(BookingStatus.CONFIRMED, BookingStatus.COMPLETED);

    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;
    private final BookingRepository bookingRepository;

    public StatisticsServiceImpl(UserRepository userRepository,
                                 FieldRepository fieldRepository,
                                 BookingRepository bookingRepository) {
        this.userRepository = userRepository;
        this.fieldRepository = fieldRepository;
        this.bookingRepository = bookingRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public StatisticsResponse getStatistics() {
        return getStatistics(null, null);
    }

    @Override
    @Transactional(readOnly = true)
    public StatisticsResponse getStatistics(LocalDate fromDate, LocalDate toDate) {
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new BadRequestException("Ngày bắt đầu không được sau ngày kết thúc");
        }
        boolean hasRange = fromDate != null || toDate != null;

        Map<BookingStatus, Long> bookingsByStatus = new EnumMap<>(BookingStatus.class);
        for (BookingStatus status : BookingStatus.values()) {
            long count = hasRange
                    ? bookingRepository.countByStatusInDateRange(status, fromDate, toDate)
                    : bookingRepository.countByStatus(status);
            bookingsByStatus.put(status, count);
        }

        long totalBookings = hasRange
                ? bookingRepository.countInDateRange(fromDate, toDate)
                : bookingRepository.count();

        BigDecimal totalRevenue = hasRange
                ? bookingRepository.sumTotalPriceInDateRange(REVENUE_STATUSES, fromDate, toDate)
                : bookingRepository.sumTotalPriceByStatuses(REVENUE_STATUSES);

        return new StatisticsResponse(
                userRepository.countByRole(Role.USER),
                userRepository.countByRole(Role.OWNER),
                fieldRepository.count(),
                totalBookings,
                bookingsByStatus,
                totalRevenue
        );
    }
}
