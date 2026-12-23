package com.example.footballbooking.controller;

import com.example.footballbooking.dto.ApiResponse;
import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.admin.ContactMessageResponse;
import com.example.footballbooking.dto.admin.StatisticsResponse;
import com.example.footballbooking.dto.admin.UpdateFieldStatusRequest;
import com.example.footballbooking.dto.admin.UpdateOwnerApprovalRequest;
import com.example.footballbooking.dto.admin.UpdateUserStatusRequest;
import com.example.footballbooking.dto.booking.BookingResponse;
import com.example.footballbooking.dto.field.FieldResponse;
import com.example.footballbooking.dto.user.UserResponse;
import com.example.footballbooking.service.AdminService;
import com.example.footballbooking.service.StatisticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * REST API quản trị hệ thống (chỉ ADMIN, được chặn ở SecurityConfig).
 */
@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin", description = "Quản trị hệ thống và thống kê")
@SecurityRequirement(name = "bearerAuth")
public class AdminController {

    private final AdminService adminService;
    private final StatisticsService statisticsService;

    public AdminController(AdminService adminService, StatisticsService statisticsService) {
        this.adminService = adminService;
        this.statisticsService = statisticsService;
    }

    @GetMapping("/users")
    @Operation(summary = "Danh sách người dùng (USER)")
    public ResponseEntity<ApiResponse<PageResponse<UserResponse>>> users(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getUsers(keyword, PageRequest.of(page, size))));
    }

    @GetMapping("/owners")
    @Operation(summary = "Danh sách chủ sân (OWNER)")
    public ResponseEntity<ApiResponse<PageResponse<UserResponse>>> owners(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getOwners(keyword, PageRequest.of(page, size))));
    }

    @GetMapping("/fields")
    @Operation(summary = "Danh sách toàn bộ sân")
    public ResponseEntity<ApiResponse<PageResponse<FieldResponse>>> fields(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getFields(keyword, PageRequest.of(page, size))));
    }

    @GetMapping("/bookings")
    @Operation(summary = "Danh sách toàn bộ lượt đặt")
    public ResponseEntity<ApiResponse<PageResponse<BookingResponse>>> bookings(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getBookings(keyword, PageRequest.of(page, size))));
    }

    @GetMapping("/contacts")
    @Operation(summary = "Danh sách liên hệ / đăng ký đối tác từ trang chủ")
    public ResponseEntity<ApiResponse<PageResponse<ContactMessageResponse>>> contacts(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getContactMessages(keyword, PageRequest.of(page, size))));
    }

    @PutMapping("/users/{id}/status")
    @Operation(summary = "Cập nhật trạng thái người dùng")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateUserStatusRequest request) {
        UserResponse user = adminService.updateUserStatus(id, request.status());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái người dùng thành công", user));
    }

    @PutMapping("/owners/{id}/approval")
    @Operation(summary = "Xét duyệt hoặc thu hồi xét duyệt hồ sơ chủ sân")
    public ResponseEntity<ApiResponse<UserResponse>> updateOwnerApproval(
            @PathVariable Long id, @Valid @RequestBody UpdateOwnerApprovalRequest request) {
        UserResponse owner = adminService.updateOwnerApproval(id, Boolean.TRUE.equals(request.approved()));
        String msg = Boolean.TRUE.equals(request.approved())
                ? "Đã duyệt hồ sơ chủ sân thành công"
                : "Đã chuyển hồ sơ chủ sân về trạng thái chờ xét duyệt";
        return ResponseEntity.ok(ApiResponse.success(msg, owner));
    }

    @PutMapping("/fields/{id}/status")
    @Operation(summary = "Cập nhật trạng thái sân")
    public ResponseEntity<ApiResponse<FieldResponse>> updateFieldStatus(
            @PathVariable Long id, @Valid @RequestBody UpdateFieldStatusRequest request) {
        FieldResponse field = adminService.updateFieldStatus(id, request.status());
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái sân thành công", field));
    }

    @GetMapping("/statistics")
    @Operation(summary = "Thống kê tổng quan hệ thống (hỗ trợ lọc theo khoảng ngày)")
    public ResponseEntity<ApiResponse<StatisticsResponse>> statistics(
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) LocalDate toDate) {
        return ResponseEntity.ok(ApiResponse.success(statisticsService.getStatistics(fromDate, toDate)));
    }
}
