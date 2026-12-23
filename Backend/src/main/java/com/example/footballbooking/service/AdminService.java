package com.example.footballbooking.service;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.admin.ContactMessageResponse;
import com.example.footballbooking.dto.booking.BookingResponse;
import com.example.footballbooking.dto.field.FieldResponse;
import com.example.footballbooking.dto.user.UserResponse;
import com.example.footballbooking.enums.ActiveStatus;
import com.example.footballbooking.enums.UserStatus;
import org.springframework.data.domain.Pageable;

/**
 * Nghiệp vụ quản trị hệ thống (chỉ ADMIN).
 */
public interface AdminService {

    /** Danh sách tài khoản người dùng (vai trò USER), hỗ trợ tìm kiếm theo từ khóa. */
    PageResponse<UserResponse> getUsers(String keyword, Pageable pageable);

    /** Danh sách tài khoản chủ sân (vai trò OWNER), ưu tiên chờ duyệt và hỗ trợ tìm kiếm. */
    PageResponse<UserResponse> getOwners(String keyword, Pageable pageable);

    /** Danh sách toàn bộ sân (mọi trạng thái), hỗ trợ tìm kiếm. */
    PageResponse<FieldResponse> getFields(String keyword, Pageable pageable);

    /** Danh sách toàn bộ lượt đặt, hỗ trợ tìm kiếm. */
    PageResponse<BookingResponse> getBookings(String keyword, Pageable pageable);

    /** Danh sách yêu cầu liên hệ / đăng ký đối tác gửi từ trang chủ, hỗ trợ tìm kiếm. */
    PageResponse<ContactMessageResponse> getContactMessages(String keyword, Pageable pageable);

    /** Cập nhật trạng thái tài khoản người dùng. */
    UserResponse updateUserStatus(Long userId, UserStatus status);

    /** Xét duyệt hoặc thu hồi trạng thái duyệt hồ sơ chủ sân. */
    UserResponse updateOwnerApproval(Long ownerId, boolean approved);

    /** Cập nhật trạng thái sân. */
    FieldResponse updateFieldStatus(Long fieldId, ActiveStatus status);
}
