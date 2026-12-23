package com.example.footballbooking.service;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.review.CreateReviewRequest;
import com.example.footballbooking.dto.review.ReviewResponse;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.Field;
import com.example.footballbooking.entity.Review;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.BookingStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.ForbiddenException;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.ReviewRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.impl.ReviewServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReviewServiceImplTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private FieldRepository fieldRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReviewServiceImpl reviewService;

    private User player;
    private User owner;
    private Field field;
    private Booking completedBooking;

    @BeforeEach
    void setUp() {
        player = new User();
        player.setId(10L);
        player.setFullName("Nguyễn Văn A");

        owner = new User();
        owner.setId(20L);
        owner.setFullName("Chủ sân B");
        owner.setRole(com.example.footballbooking.enums.Role.OWNER);
        owner.setOwnerApproved(true);

        field = new Field();
        field.setId(100L);
        field.setName("Sân bóng Mỹ Đình");
        field.setOwner(owner);

        completedBooking = new Booking();
        completedBooking.setId(500L);
        completedBooking.setUser(player);
        completedBooking.setField(field);
        completedBooking.setStatus(BookingStatus.COMPLETED);
    }

    @Test
    @DisplayName("Đánh giá thành công khi lượt đặt đã COMPLETED và không nhập bình luận")
    void create_completedWithoutComment_succeeds() {
        when(bookingRepository.findById(500L)).thenReturn(Optional.of(completedBooking));
        when(reviewRepository.existsByBookingId(500L)).thenReturn(false);
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> {
            Review r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });

        ReviewResponse response = reviewService.create(10L, new CreateReviewRequest(500L, 5, "   "));

        assertThat(response.rating()).isEqualTo(5);
        assertThat(response.comment()).isNull();
        assertThat(response.fieldId()).isEqualTo(100L);
        assertThat(response.fieldName()).isEqualTo("Sân bóng Mỹ Đình");
        assertThat(response.bookingId()).isEqualTo(500L);
    }

    @Test
    @DisplayName("Đánh giá thất bại khi lượt đặt mới ở trạng thái CONFIRMED (chưa hoàn thành trận)")
    void create_confirmedBooking_throwsBadRequest() {
        completedBooking.setStatus(BookingStatus.CONFIRMED);
        when(bookingRepository.findById(500L)).thenReturn(Optional.of(completedBooking));

        assertThatThrownBy(() -> reviewService.create(10L, new CreateReviewRequest(500L, 5, "Sân đẹp")))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("hoàn thành");
    }

    @Test
    @DisplayName("Đánh giá thất bại khi không phải chủ lượt đặt")
    void create_notBookingOwner_throwsForbidden() {
        when(bookingRepository.findById(500L)).thenReturn(Optional.of(completedBooking));

        assertThatThrownBy(() -> reviewService.create(999L, new CreateReviewRequest(500L, 4, "Ổn")))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    @DisplayName("Đánh giá thất bại khi lượt đặt đã được đánh giá trước đó")
    void create_duplicateReview_throwsConflict() {
        when(bookingRepository.findById(500L)).thenReturn(Optional.of(completedBooking));
        when(reviewRepository.existsByBookingId(500L)).thenReturn(true);

        assertThatThrownBy(() -> reviewService.create(10L, new CreateReviewRequest(500L, 5, "Lần 2")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("Chủ sân xem đánh giá lọc theo sân thuộc sở hữu của mình")
    void getOwnerReviews_ownField_succeeds() {
        Review review = new Review();
        review.setId(7L);
        review.setBooking(completedBooking);
        review.setField(field);
        review.setUser(player);
        review.setRating(4);
        review.setComment("Mặt cỏ tốt");

        PageRequest pageable = PageRequest.of(0, 10);
        when(userRepository.findById(20L)).thenReturn(Optional.of(owner));
        when(fieldRepository.findById(100L)).thenReturn(Optional.of(field));
        when(reviewRepository.findByOwnerIdAndFilters(20L, 100L, 4, pageable))
                .thenReturn(new PageImpl<>(List.of(review), pageable, 1));

        PageResponse<ReviewResponse> page = reviewService.getOwnerReviews(20L, 100L, 4, pageable);

        assertThat(page.content()).hasSize(1);
        assertThat(page.content().get(0).fieldName()).isEqualTo("Sân bóng Mỹ Đình");
        verify(reviewRepository).findByOwnerIdAndFilters(20L, 100L, 4, pageable);
    }

    @Test
    @DisplayName("Chủ sân không được xem đánh giá của sân thuộc chủ khác")
    void getOwnerReviews_otherOwnerField_throwsForbidden() {
        User otherOwner = new User();
        otherOwner.setId(999L);
        otherOwner.setRole(com.example.footballbooking.enums.Role.OWNER);
        otherOwner.setOwnerApproved(true);
        when(userRepository.findById(999L)).thenReturn(Optional.of(otherOwner));
        when(fieldRepository.findById(100L)).thenReturn(Optional.of(field));

        assertThatThrownBy(() -> reviewService.getOwnerReviews(999L, 100L, null, PageRequest.of(0, 10)))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    @DisplayName("Chủ sân chưa được Admin duyệt không được xem đánh giá")
    void getOwnerReviews_unapprovedOwner_throwsForbidden() {
        owner.setOwnerApproved(false);
        when(userRepository.findById(20L)).thenReturn(Optional.of(owner));

        assertThatThrownBy(() -> reviewService.getOwnerReviews(20L, 100L, null, PageRequest.of(0, 10)))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("xét duyệt");
    }
}
