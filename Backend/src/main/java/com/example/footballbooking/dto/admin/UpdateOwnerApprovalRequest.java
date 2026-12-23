package com.example.footballbooking.dto.admin;

import jakarta.validation.constraints.NotNull;

/**
 * Dữ liệu Admin xét duyệt hoặc thu hồi quyền hoạt động của hồ sơ chủ sân.
 */
public record UpdateOwnerApprovalRequest(
        @NotNull(message = "Thiếu trạng thái xét duyệt hồ sơ chủ sân")
        Boolean approved
) {
}
