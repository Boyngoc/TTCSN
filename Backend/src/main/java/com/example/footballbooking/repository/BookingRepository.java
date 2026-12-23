package com.example.footballbooking.repository;

import com.example.footballbooking.dto.booking.BookedSlotResponse;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.enums.BookingStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;

/**
 * Truy cập dữ liệu booking.
 */
public interface BookingRepository extends JpaRepository<Booking, Long> {

    /** Booking của một người dùng, phân trang, mới nhất trước. */
    Page<Booking> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    /** Booking thuộc các sân của một chủ sân, phân trang, mới nhất trước. */
    Page<Booking> findByFieldOwnerIdOrderByCreatedAtDesc(Long ownerId, Pageable pageable);

    /** Tất cả booking (cho Admin), phân trang, mới nhất trước. */
    Page<Booking> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Tìm kiếm toàn bộ booking cho Admin theo mã đơn, tên sân hoặc người đặt. */
    @Query("""
            SELECT b FROM Booking b
            JOIN b.field f
            JOIN b.user u
            WHERE (:keyword IS NULL OR :keyword = ''
                   OR CAST(b.id AS string) LIKE CONCAT('%', :keyword, '%')
                   OR LOWER(f.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY b.createdAt DESC
            """)
    Page<Booking> searchAdminBookings(@Param("keyword") String keyword, Pageable pageable);

    /**
     * Kiểm tra có tồn tại booking trùng khung giờ trên cùng sân, cùng ngày hay không.
     *
     * <p>Hai khoảng [s1,e1) và [s2,e2) giao nhau khi {@code s1 < e2 AND s2 < e1}.
     * Chỉ xét các booking đang giữ chỗ (PENDING/CONFIRMED); booking đã hủy/từ chối
     * không chiếm khung giờ.</p>
     */
    @Query("""
            SELECT CASE WHEN COUNT(b) > 0 THEN true ELSE false END
            FROM Booking b
            WHERE b.field.id = :fieldId
              AND b.bookingDate = :bookingDate
              AND b.status IN :activeStatuses
              AND b.startTime < :endTime
              AND b.endTime > :startTime
            """)
    boolean existsOverlappingBooking(@Param("fieldId") Long fieldId,
                                     @Param("bookingDate") LocalDate bookingDate,
                                     @Param("startTime") LocalTime startTime,
                                     @Param("endTime") LocalTime endTime,
                                     @Param("activeStatuses") Collection<BookingStatus> activeStatuses);

    /** Sân đã từng có lượt đặt hay chưa (dùng để chặn xóa sân đang có booking). */
    boolean existsByFieldId(Long fieldId);

    /** Đếm booking theo trạng thái (dùng cho thống kê). */
    long countByStatus(BookingStatus status);

    /** Tổng doanh thu từ các booking ở những trạng thái tính tiền (dùng cho thống kê). */
    @Query("SELECT COALESCE(SUM(b.totalPrice), 0) FROM Booking b WHERE b.status IN :statuses")
    BigDecimal sumTotalPriceByStatuses(@Param("statuses") Collection<BookingStatus> statuses);

    /** Lấy danh sách booking đang thực sự giữ chỗ (chưa quá hạn 5 phút cọc) cho nhiều sân trong 1 ngày. */
    @Query("""
            SELECT b FROM Booking b
            WHERE b.field.id IN :fieldIds
              AND b.bookingDate = :bookingDate
              AND (b.status = com.example.footballbooking.enums.BookingStatus.CONFIRMED
                   OR (b.status = com.example.footballbooking.enums.BookingStatus.PENDING
                       AND (b.depositConfirmedAt IS NOT NULL
                            OR b.holdExpiresAt IS NULL
                            OR b.holdExpiresAt > :now)))
            """)
    List<Booking> findActiveBookingsForFieldsOnDate(@Param("fieldIds") Collection<Long> fieldIds,
                                                    @Param("bookingDate") LocalDate bookingDate,
                                                    @Param("now") LocalDateTime now);

    /** Lấy danh sách khung giờ đã có người giữ chỗ trên một sân trong một ngày. */
    @Query("""
            SELECT new com.example.footballbooking.dto.booking.BookedSlotResponse(
                b.bookingDate, b.startTime, b.endTime)
            FROM Booking b
            WHERE b.field.id = :fieldId
              AND b.bookingDate = :bookingDate
              AND b.status IN :activeStatuses
            ORDER BY b.startTime ASC
            """)
    List<BookedSlotResponse> findBookedSlots(@Param("fieldId") Long fieldId,
                                             @Param("bookingDate") LocalDate bookingDate,
                                             @Param("activeStatuses") Collection<BookingStatus> activeStatuses);

    /** Thống kê có lọc theo khoảng ngày thi đấu. */
    @Query("""
            SELECT COUNT(b) FROM Booking b
            WHERE (:fromDate IS NULL OR b.bookingDate >= :fromDate)
              AND (:toDate IS NULL OR b.bookingDate <= :toDate)
            """)
    long countInDateRange(@Param("fromDate") LocalDate fromDate, @Param("toDate") LocalDate toDate);

    @Query("""
            SELECT COUNT(b) FROM Booking b
            WHERE b.status = :status
              AND (:fromDate IS NULL OR b.bookingDate >= :fromDate)
              AND (:toDate IS NULL OR b.bookingDate <= :toDate)
            """)
    long countByStatusInDateRange(@Param("status") BookingStatus status,
                                  @Param("fromDate") LocalDate fromDate,
                                  @Param("toDate") LocalDate toDate);

    @Query("""
            SELECT COALESCE(SUM(b.totalPrice), 0) FROM Booking b
            WHERE b.status IN :statuses
              AND (:fromDate IS NULL OR b.bookingDate >= :fromDate)
              AND (:toDate IS NULL OR b.bookingDate <= :toDate)
            """)
    BigDecimal sumTotalPriceInDateRange(@Param("statuses") Collection<BookingStatus> statuses,
                                        @Param("fromDate") LocalDate fromDate,
                                        @Param("toDate") LocalDate toDate);

    /**
     * Tìm các booking đang giữ chỗ (PENDING), chưa xác nhận đặt cọc và đã quá hạn 5 phút.
     * Khi người chơi đã bấm xác nhận đặt cọc (depositConfirmedAt != null), đơn chuyển sang chờ chủ sân duyệt không giới hạn thời gian.
     */
    @Query("""
            SELECT b FROM Booking b
            WHERE b.status = :status
              AND b.depositConfirmedAt IS NULL
              AND b.holdExpiresAt IS NOT NULL
              AND b.holdExpiresAt < :now
            """)
    List<Booking> findExpiredPendingBookings(@Param("status") BookingStatus status,
                                             @Param("now") LocalDateTime now);
}
