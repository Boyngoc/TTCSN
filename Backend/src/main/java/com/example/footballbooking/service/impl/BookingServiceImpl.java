package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.booking.BookedSlotResponse;
import com.example.footballbooking.dto.booking.BookingResponse;
import com.example.footballbooking.dto.booking.CreateBookingRequest;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.Field;
import com.example.footballbooking.entity.Payment;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.ActiveStatus;
import com.example.footballbooking.enums.BookingStatus;
import com.example.footballbooking.enums.PaymentMethod;
import com.example.footballbooking.enums.PaymentStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.ForbiddenException;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.mapper.BookingMapper;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.PaymentRepository;
import com.example.footballbooking.repository.ReviewRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.BookingService;
import com.example.footballbooking.service.EmailNotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

/**
 * Hiện thực nghiệp vụ đặt sân, bao gồm giữ chỗ 5 phút và xác nhận đặt cọc VietQR.
 */
@Service
public class BookingServiceImpl implements BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingServiceImpl.class);

    // Các trạng thái đang thực sự giữ chỗ khung giờ (dùng để kiểm tra trùng lịch)
    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES =
            List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED);

    private static final int MINUTES_PER_HOUR = 60;
    private static final long HOLD_DURATION_MINUTES = 5;
    private static final int DEFAULT_DEPOSIT_PERCENT = 30;

    private final BookingRepository bookingRepository;
    private final FieldRepository fieldRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;
    private final ReviewRepository reviewRepository;
    private final EmailNotificationService emailNotificationService;

    public BookingServiceImpl(BookingRepository bookingRepository,
                              FieldRepository fieldRepository,
                              UserRepository userRepository,
                              PaymentRepository paymentRepository,
                              ReviewRepository reviewRepository,
                              EmailNotificationService emailNotificationService) {
        this.bookingRepository = bookingRepository;
        this.fieldRepository = fieldRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
        this.reviewRepository = reviewRepository;
        this.emailNotificationService = emailNotificationService;
    }

    @Override
    // READ_COMMITTED: bước dọn đơn quá hạn đọc dữ liệu TRƯỚC khi khóa sân. Với REPEATABLE_READ (mặc định
    // của MySQL), bước kiểm tra trùng lịch sẽ dùng lại snapshot cũ đó và bỏ sót booking vừa được commit.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public BookingResponse create(Long userId, CreateBookingRequest request) {
        // (1) Kiểm tra tính hợp lệ của thời gian trước khi chạm database
        validateTime(request);

        // (2) Giải phóng ngay các đơn quá hạn 5 phút chưa xác nhận đặt cọc trước khi kiểm tra trùng
        expireOverdueBookingsInternal();

        // (3) Khóa dòng sân (PESSIMISTIC_WRITE) để tuần tự hóa các yêu cầu đặt cùng một sân.
        //     Nhờ đó bước "kiểm tra trùng lịch → lưu" là nguyên tử trước tình huống chạy song song,
        //     ngăn chặn double booking (hai người đặt trùng khung giờ cùng lúc).
        Field field = fieldRepository.findByIdForUpdate(request.fieldId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng"));

        // (4) Chỉ nhận đặt sân đang hoạt động
        if (field.getStatus() != ActiveStatus.ACTIVE) {
            throw new BadRequestException("Sân hiện không nhận đặt (không ở trạng thái ACTIVE)");
        }

        // (5) Kiểm tra trùng khung giờ trên cùng sân, cùng ngày
        boolean overlapped = bookingRepository.existsOverlappingBooking(
                field.getId(), request.bookingDate(), request.startTime(), request.endTime(),
                ACTIVE_BOOKING_STATUSES);
        if (overlapped) {
            throw new ConflictException("Khung giờ này đã có người đặt hoặc đang được giữ chỗ, vui lòng chọn khung giờ khác");
        }

        // (6) Backend tự tính tổng tiền và tiền đặt cọc, tuyệt đối không tin giá do Frontend gửi
        BigDecimal totalPrice = calculateTotalPrice(field.getPricePerHour(),
                request.startTime(), request.endTime());
        int depositPercent = (field.getOwner() != null && field.getOwner().getDepositPercent() != null)
                ? field.getOwner().getDepositPercent()
                : DEFAULT_DEPOSIT_PERCENT;
        BigDecimal depositAmount = totalPrice
                .multiply(BigDecimal.valueOf(depositPercent))
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        // (7) Tạo và lưu booking kèm mốc giữ chỗ 5 phút
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setField(field);
        booking.setBookingDate(request.bookingDate());
        booking.setStartTime(request.startTime());
        booking.setEndTime(request.endTime());
        booking.setTotalPrice(totalPrice);
        booking.setDepositAmount(depositAmount);
        booking.setHoldExpiresAt(LocalDateTime.now().plusMinutes(HOLD_DURATION_MINUTES));
        booking.setDepositConfirmedAt(null);
        booking.setStatus(BookingStatus.PENDING);
        Booking saved = bookingRepository.save(booking);

        // (8) Tạo bản ghi thanh toán đặt cọc chuyển khoản (chờ xác nhận)
        Payment payment = new Payment();
        payment.setBooking(saved);
        payment.setAmount(totalPrice);
        payment.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
        payment.setStatus(PaymentStatus.PENDING);
        if (saved.getId() != null) {
            payment.setTransactionCode("DATCOC SAN " + saved.getId());
        }
        paymentRepository.save(payment);

        // Booking vừa tạo chắc chắn chưa có đánh giá
        return BookingMapper.toResponse(saved, false);
    }

    @Override
    @Transactional
    public BookingResponse confirmDeposit(Long userId, Long bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        if (!booking.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn chỉ có thể xác nhận đặt cọc cho lượt đặt của chính mình");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ConflictException("Lượt đặt không còn ở trạng thái chờ đặt cọc");
        }
        if (booking.getDepositConfirmedAt() != null) {
            return toResponse(booking);
        }
        if (booking.getHoldExpiresAt() != null && booking.getHoldExpiresAt().isBefore(LocalDateTime.now())) {
            booking.setStatus(BookingStatus.CANCELLED);
            closePayment(bookingId);
            throw new ConflictException("Đã hết thời hạn 5 phút giữ chỗ. Đơn đặt sân đã tự động bị hủy, vui lòng đặt lại ca.");
        }

        booking.setDepositConfirmedAt(LocalDateTime.now());
        // Bỏ mốc hết hạn giữ chỗ sau khi người chơi đã xác nhận đặt cọc để chờ chủ sân duyệt
        booking.setHoldExpiresAt(null);
        paymentRepository.findByBookingId(bookingId).ifPresent(payment -> {
            payment.setPaymentMethod(PaymentMethod.BANK_TRANSFER);
            if (payment.getTransactionCode() == null || payment.getTransactionCode().isBlank()) {
                payment.setTransactionCode("DATCOC SAN " + booking.getId());
            }
        });
        emailNotificationService.notifyOwnerDepositConfirmed(toEmailPayload(booking));
        return toResponse(booking);
    }

    @Override
    @Scheduled(fixedRate = 15000)
    @Transactional
    public int expireOverdueBookings() {
        return expireOverdueBookingsInternal();
    }

    @Override
    @Transactional
    public BookingResponse getById(Long currentUserId, boolean isAdmin, Long bookingId) {
        expireOverdueBookingsInternal();
        Booking booking = findBookingOrThrow(bookingId);
        boolean isBookingOwner = booking.getUser().getId().equals(currentUserId);
        boolean isFieldOwner = booking.getField().getOwner().getId().equals(currentUserId);
        // Chỉ chủ booking, chủ sân của booking đó, hoặc admin mới được xem
        if (!isAdmin && !isBookingOwner && !isFieldOwner) {
            throw new ForbiddenException("Bạn không có quyền xem lượt đặt này");
        }
        return toResponse(booking);
    }

    @Override
    @Transactional
    public PageResponse<BookingResponse> getMyBookings(Long userId, Pageable pageable) {
        expireOverdueBookingsInternal();
        Page<Booking> page = bookingRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return toPageResponse(page);
    }

    @Override
    @Transactional
    public BookingResponse cancel(Long userId, Long bookingId) {
        expireOverdueBookingsInternal();
        Booking booking = findBookingOrThrow(bookingId);
        if (!booking.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn chỉ có thể hủy lượt đặt của chính mình");
        }
        if (booking.getStatus() != BookingStatus.PENDING && booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ConflictException("Không thể hủy lượt đặt ở trạng thái hiện tại");
        }
        booking.setStatus(BookingStatus.CANCELLED);
        closePayment(bookingId);
        return toResponse(booking);
    }

    @Override
    @Transactional
    public BookingResponse confirm(Long ownerId, Long bookingId) {
        expireOverdueBookingsInternal();
        Booking booking = findBookingOrThrow(bookingId);
        verifyFieldOwner(booking, ownerId);
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ConflictException("Chỉ có thể xác nhận lượt đặt đang chờ duyệt (PENDING)");
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        paymentRepository.findByBookingId(bookingId)
                .ifPresent(payment -> payment.setStatus(PaymentStatus.PAID));
        emailNotificationService.notifyUserBookingConfirmed(toEmailPayload(booking));
        return toResponse(booking);
    }

    @Override
    @Transactional
    public BookingResponse reject(Long ownerId, Long bookingId) {
        expireOverdueBookingsInternal();
        Booking booking = findBookingOrThrow(bookingId);
        verifyFieldOwner(booking, ownerId);
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ConflictException("Chỉ có thể từ chối lượt đặt đang chờ (PENDING)");
        }
        booking.setStatus(BookingStatus.REJECTED);
        closePayment(bookingId);
        emailNotificationService.notifyUserBookingRejected(toEmailPayload(booking));
        return toResponse(booking);
    }

    private static final String OWNER_PENDING_APPROVAL_MESSAGE =
            "Tài khoản chủ sân của bạn đang chờ Quản trị viên xét duyệt hồ sơ. "
                    + "Vui lòng liên hệ Admin để gửi hồ sơ xét duyệt trước khi sử dụng chức năng quản lý sân.";

    @Override
    @Transactional
    public PageResponse<BookingResponse> getOwnerBookings(Long ownerId, Pageable pageable) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        expireOverdueBookingsInternal();
        Page<Booking> page = bookingRepository.findByFieldOwnerIdOrderByCreatedAtDesc(ownerId, pageable);
        return toPageResponse(page);
    }

    @Override
    @Transactional
    public BookingResponse complete(Long ownerId, Long bookingId) {
        Booking booking = findBookingOrThrow(bookingId);
        verifyFieldOwner(booking, ownerId);
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ConflictException("Chỉ có thể hoàn thành lượt đặt đã xác nhận (CONFIRMED)");
        }
        booking.setStatus(BookingStatus.COMPLETED);
        return toResponse(booking);
    }

    @Override
    @Transactional
    public List<BookedSlotResponse> getBookedSlots(Long fieldId, LocalDate date) {
        expireOverdueBookingsInternal();
        if (!fieldRepository.existsById(fieldId)) {
            throw new ResourceNotFoundException("Không tìm thấy sân bóng");
        }
        LocalDate targetDate = (date != null) ? date : LocalDate.now();
        return bookingRepository.findBookedSlots(fieldId, targetDate, ACTIVE_BOOKING_STATUSES);
    }

    // ============================ Hàm hỗ trợ nội bộ ============================

    private int expireOverdueBookingsInternal() {
        List<Booking> expired = bookingRepository.findExpiredPendingBookings(
                BookingStatus.PENDING, LocalDateTime.now());
        if (expired == null || expired.isEmpty()) {
            return 0;
        }
        for (Booking booking : expired) {
            booking.setStatus(BookingStatus.CANCELLED);
            closePayment(booking.getId());
        }
        log.info("Đã tự động hủy {} lượt đặt quá hạn giữ chỗ 5 phút chưa xác nhận đặt cọc.", expired.size());
        return expired.size();
    }

    /**
     * Khép lại bản ghi thanh toán khi lượt đặt không còn hiệu lực (bị hủy hoặc bị từ chối):
     * đã thu tiền (PAID) → hoàn tiền (REFUNDED); chưa thu (PENDING) → không thu nữa (FAILED).
     */
    private void closePayment(Long bookingId) {
        if (bookingId == null) {
            return;
        }
        paymentRepository.findByBookingId(bookingId).ifPresent(payment -> {
            if (payment.getStatus() == PaymentStatus.PAID) {
                payment.setStatus(PaymentStatus.REFUNDED);
            } else if (payment.getStatus() == PaymentStatus.PENDING) {
                payment.setStatus(PaymentStatus.FAILED);
            }
        });
    }

    private BookingResponse toResponse(Booking booking) {
        return BookingMapper.toResponse(booking, reviewRepository.existsByBookingId(booking.getId()));
    }

    private PageResponse<BookingResponse> toPageResponse(Page<Booking> page) {
        List<Long> ids = page.getContent().stream().map(Booking::getId).toList();
        Set<Long> reviewed = ids.isEmpty() ? Set.of() : reviewRepository.findReviewedBookingIds(ids);
        return BookingMapper.toPageResponse(page, reviewed);
    }

    private void validateTime(CreateBookingRequest request) {
        if (request.bookingDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Ngày đặt không được ở quá khứ");
        }
        if (!request.startTime().isBefore(request.endTime())) {
            throw new BadRequestException("Giờ bắt đầu phải trước giờ kết thúc");
        }
        // Nếu đặt trong ngày hôm nay, giờ bắt đầu phải ở tương lai
        if (request.bookingDate().isEqual(LocalDate.now())
                && !request.startTime().isAfter(LocalTime.now())) {
            throw new BadRequestException("Giờ bắt đầu phải ở thời điểm trong tương lai");
        }
    }

    private static final LocalTime PEAK_START = LocalTime.of(17, 0);
    private static final LocalTime PEAK_END = LocalTime.of(21, 30);
    private static final BigDecimal PEAK_PRICE_MULTIPLIER = new BigDecimal("1.2");

    /**
     * Tính tổng tiền theo phút thực tế:
     * - Phần thời gian nằm trong khung giờ vàng (17:00 – 21:30): tính đơn giá × 1,2 (+20%).
     * - Phần thời gian ngoài khung giờ vàng: tính theo đơn giá niêm yết của sân.
     */
    private BigDecimal calculateTotalPrice(BigDecimal pricePerHour, LocalTime start, LocalTime end) {
        long totalMinutes = Duration.between(start, end).toMinutes();
        LocalTime overlapStart = start.isAfter(PEAK_START) ? start : PEAK_START;
        LocalTime overlapEnd = end.isBefore(PEAK_END) ? end : PEAK_END;
        long peakMinutes = overlapStart.isBefore(overlapEnd)
                ? Duration.between(overlapStart, overlapEnd).toMinutes()
                : 0;
        long normalMinutes = totalMinutes - peakMinutes;

        BigDecimal normalHours = BigDecimal.valueOf(normalMinutes)
                .divide(BigDecimal.valueOf(MINUTES_PER_HOUR), 6, RoundingMode.HALF_UP);
        BigDecimal peakHours = BigDecimal.valueOf(peakMinutes)
                .divide(BigDecimal.valueOf(MINUTES_PER_HOUR), 6, RoundingMode.HALF_UP);

        BigDecimal normalCost = pricePerHour.multiply(normalHours);
        BigDecimal peakCost = pricePerHour.multiply(PEAK_PRICE_MULTIPLIER).multiply(peakHours);
        return normalCost.add(peakCost).setScale(0, RoundingMode.HALF_UP);
    }

    private Booking findBookingOrThrow(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lượt đặt"));
    }

    private void verifyFieldOwner(Booking booking, Long ownerId) {
        if (!booking.getField().getOwner().getId().equals(ownerId)) {
            throw new ForbiddenException("Bạn không phải chủ sân của lượt đặt này");
        }
        if (!booking.getField().getOwner().isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
    }

    private EmailNotificationService.BookingEmailPayload toEmailPayload(Booking booking) {
        Field field = booking.getField();
        User owner = field != null ? field.getOwner() : null;
        User user = booking.getUser();
        return new EmailNotificationService.BookingEmailPayload(
                booking.getId(),
                field != null ? field.getName() : null,
                field != null ? field.getAddress() : null,
                field != null ? field.getPhone() : null,
                owner != null ? owner.getFullName() : null,
                owner != null ? owner.getEmail() : null,
                user != null ? user.getFullName() : null,
                user != null ? user.getEmail() : null,
                user != null ? user.getPhone() : null,
                booking.getBookingDate(),
                booking.getStartTime(),
                booking.getEndTime(),
                booking.getTotalPrice(),
                booking.getDepositAmount(),
                booking.getId() != null ? "DATCOC SAN " + booking.getId() : null
        );
    }
}
