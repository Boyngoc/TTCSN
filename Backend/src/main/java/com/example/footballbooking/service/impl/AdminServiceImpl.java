package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.admin.ContactMessageResponse;
import com.example.footballbooking.dto.booking.BookingResponse;
import com.example.footballbooking.dto.field.FieldResponse;
import com.example.footballbooking.dto.user.UserResponse;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.Field;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.ActiveStatus;
import com.example.footballbooking.enums.Role;
import com.example.footballbooking.enums.UserStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.mapper.BookingMapper;
import com.example.footballbooking.mapper.FieldMapper;
import com.example.footballbooking.mapper.UserMapper;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.ContactMessageRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.ReviewRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.AdminService;
import com.example.footballbooking.service.BookingService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/**
 * Hiện thực nghiệp vụ quản trị hệ thống.
 */
@Service
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final ContactMessageRepository contactMessageRepository;
    private final BookingService bookingService;

    public AdminServiceImpl(UserRepository userRepository,
                            FieldRepository fieldRepository,
                            BookingRepository bookingRepository,
                            ReviewRepository reviewRepository,
                            ContactMessageRepository contactMessageRepository,
                            BookingService bookingService) {
        this.userRepository = userRepository;
        this.fieldRepository = fieldRepository;
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
        this.contactMessageRepository = contactMessageRepository;
        this.bookingService = bookingService;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getUsers(String keyword, Pageable pageable) {
        return PageResponse.from(
                userRepository.searchUsersByRole(Role.USER, normalizeKeyword(keyword), pageable),
                UserMapper::toResponse
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> getOwners(String keyword, Pageable pageable) {
        return PageResponse.from(
                userRepository.findOwnersPrioritizingPending(Role.OWNER, normalizeKeyword(keyword), pageable),
                UserMapper::toResponse
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<FieldResponse> getFields(String keyword, Pageable pageable) {
        return PageResponse.from(
                fieldRepository.searchAdminFields(normalizeKeyword(keyword), pageable),
                FieldMapper::toResponse
        );
    }

    @Override
    @Transactional
    public PageResponse<BookingResponse> getBookings(String keyword, Pageable pageable) {
        bookingService.expireOverdueBookings();
        String kw = normalizeKeyword(keyword);
        if (kw != null && kw.startsWith("#")) {
            kw = kw.substring(1).trim();
        }
        Page<Booking> page = bookingRepository.searchAdminBookings(kw, pageable);
        List<Long> ids = page.getContent().stream().map(Booking::getId).toList();
        Set<Long> reviewed = ids.isEmpty() ? Set.of() : reviewRepository.findReviewedBookingIds(ids);
        return BookingMapper.toPageResponse(page, reviewed);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ContactMessageResponse> getContactMessages(String keyword, Pageable pageable) {
        return PageResponse.from(
                contactMessageRepository.searchContacts(normalizeKeyword(keyword), pageable),
                msg -> new ContactMessageResponse(
                        msg.getId(),
                        msg.getFullName(),
                        msg.getPhone(),
                        msg.getRole(),
                        msg.getMessage(),
                        msg.getCreatedAt()
                )
        );
    }

    private String normalizeKeyword(String keyword) {
        if (keyword == null) return null;
        String trimmed = keyword.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Override
    @Transactional
    public UserResponse updateUserStatus(Long userId, UserStatus status) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        if (user.getRole() == Role.ADMIN && status != UserStatus.ACTIVE) {
            throw new BadRequestException("Không thể khóa hoặc tạm ngưng tài khoản quản trị viên");
        }
        user.setStatus(status);
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponse updateOwnerApproval(Long ownerId, boolean approved) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));
        if (owner.getRole() != Role.OWNER) {
            throw new BadRequestException("Tài khoản này không phải vai trò chủ sân");
        }
        owner.setOwnerApproved(approved);
        return UserMapper.toResponse(userRepository.save(owner));
    }

    @Override
    @Transactional
    public FieldResponse updateFieldStatus(Long fieldId, ActiveStatus status) {
        Field field = fieldRepository.findById(fieldId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng"));
        field.setStatus(status);
        return FieldMapper.toResponse(fieldRepository.save(field));
    }
}
