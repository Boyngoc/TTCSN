package com.example.footballbooking.service;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.field.CreateFieldRequest;
import com.example.footballbooking.dto.field.FieldFilterOptionsResponse;
import com.example.footballbooking.dto.field.FieldResponse;
import com.example.footballbooking.dto.field.UpdateFieldRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Nghiệp vụ quản lý sân bóng.
 *
 * <p>Các thao tác sửa/xóa đều kiểm tra quyền sở hữu tài nguyên: chỉ chính chủ sân
 * mới được thao tác trên sân của mình (chống IDOR / Broken Access Control).</p>
 */
public interface FieldService {

    /** Tìm kiếm sân công khai (chỉ sân ACTIVE), có lọc và phân trang. */
    default PageResponse<FieldResponse> search(String keyword, String address, Long fieldTypeId,
                                               BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable) {
        return search(keyword, address, fieldTypeId, minPrice, maxPrice, null, pageable);
    }

    /** Tìm kiếm sân công khai kèm kiểm tra trạng thái full lịch theo ngày (mặc định hôm nay). */
    PageResponse<FieldResponse> search(String keyword, String address, Long fieldTypeId,
                                       BigDecimal minPrice, BigDecimal maxPrice, LocalDate date, Pageable pageable);

    /** Xem chi tiết một sân, kèm điểm đánh giá trung bình. */
    FieldResponse getById(Long fieldId);

    /** Tạo sân mới; chủ sân là người đang đăng nhập. */
    FieldResponse create(Long ownerId, CreateFieldRequest request);

    /** Cập nhật sân; chỉ chủ sân của chính sân đó mới được sửa. */
    FieldResponse update(Long ownerId, Long fieldId, UpdateFieldRequest request);

    /** Xóa sân; chỉ chủ sân của chính sân đó mới được xóa. */
    void delete(Long ownerId, Long fieldId);

    /** Danh sách sân của một chủ sân (mọi trạng thái), có phân trang. */
    PageResponse<FieldResponse> getByOwner(Long ownerId, Pageable pageable);

    /** Tổng hợp các lựa chọn bộ lọc (khu vực, loại sân, khoảng giá) từ cơ sở dữ liệu. */
    FieldFilterOptionsResponse getFilterOptions();
}
