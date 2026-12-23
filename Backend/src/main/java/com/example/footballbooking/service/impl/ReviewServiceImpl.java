package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.review.CreateReviewRequest;
import com.example.footballbooking.dto.review.ReviewResponse;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.Review;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.BookingStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.ForbiddenException;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.mapper.ReviewMapper;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.ReviewRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.ReviewService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Hiện thực nghiệp vụ đánh giá sân.
 */
@Service
public class ReviewServiceImpl implements ReviewService {

    private static final String OWNER_PENDING_APPROVAL_MESSAGE =
            "Tài khoản chủ sân của bạn đang chờ Quản trị viên xét duyệt hồ sơ. "
                    + "Vui lòng liên hệ Admin để gửi hồ sơ xét duyệt trước khi sử dụng chức năng quản lý sân.";

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final FieldRepository fieldRepository;
    private final UserRepository userRepository;

    public ReviewServiceImpl(ReviewRepository reviewRepository,
                             BookingRepository bookingRepository,
                             FieldRepository fieldRepository,
                             UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.bookingRepository = bookingRepository;
        this.fieldRepository = fieldRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public ReviewResponse create(Long userId, CreateReviewRequest request) {
        Booking booking = bookingRepository.findById(request.bookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy lượt đặt để đánh giá"));

        // Chỉ được đánh giá lượt đặt của chính mình
        if (!booking.getUser().getId().equals(userId)) {
            throw new ForbiddenException("Bạn chỉ được đánh giá lượt đặt của chính mình");
        }

        // Chỉ lượt đặt đã hoàn thành trận bóng (COMPLETED) mới được đánh giá
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new BadRequestException("Chỉ có thể đánh giá sau khi lượt đặt đã hoàn thành trận bóng");
        }

        // Mỗi lượt đặt chỉ được đánh giá một lần
        if (reviewRepository.existsByBookingId(booking.getId())) {
            throw new ConflictException("Lượt đặt này đã được đánh giá");
        }

        String normalizedComment = (request.comment() != null && !request.comment().isBlank())
                ? request.comment().trim()
                : null;

        Review review = new Review();
        review.setUser(booking.getUser());
        review.setField(booking.getField());
        review.setBooking(booking);
        review.setRating(request.rating());
        review.setComment(normalizedComment);

        return ReviewMapper.toResponse(reviewRepository.save(review));
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getFieldReviews(Long fieldId, Pageable pageable) {
        if (!fieldRepository.existsById(fieldId)) {
            throw new ResourceNotFoundException("Không tìm thấy sân bóng");
        }
        Page<Review> page = reviewRepository.findByFieldIdOrderByCreatedAtDesc(fieldId, pageable);
        return PageResponse.from(page, ReviewMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> getOwnerReviews(Long ownerId, Long fieldId, Integer rating, Pageable pageable) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new BadRequestException("Số sao lọc phải từ 1 đến 5");
        }
        if (fieldId != null) {
            var field = fieldRepository.findById(fieldId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng"));
            if (!field.getOwner().getId().equals(ownerId)) {
                throw new ForbiddenException("Bạn không có quyền xem đánh giá của sân không thuộc sở hữu của mình");
            }
        }
        Page<Review> page = reviewRepository.findByOwnerIdAndFilters(ownerId, fieldId, rating, pageable);
        return PageResponse.from(page, ReviewMapper::toResponse);
    }
}
