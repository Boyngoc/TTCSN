package com.example.footballbooking.dto.payment;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Yêu cầu cập nhật cấu hình tài khoản ngân hàng nhận đặt cọc VietQR của chủ sân.
 */
public record UpdateOwnerPaymentSettingsRequest(
        @NotBlank(message = "Mã ngân hàng không được để trống")
        @Size(max = 30, message = "Mã ngân hàng tối đa 30 ký tự")
        String bankCode,

        @NotBlank(message = "Tên ngân hàng không được để trống")
        @Size(max = 150, message = "Tên ngân hàng tối đa 150 ký tự")
        String bankName,

        @NotBlank(message = "Số tài khoản không được để trống")
        @Size(max = 50, message = "Số tài khoản tối đa 50 ký tự")
        String bankAccountNumber,

        @NotBlank(message = "Tên chủ tài khoản không được để trống")
        @Size(max = 150, message = "Tên chủ tài khoản tối đa 150 ký tự")
        String bankAccountName,

        @NotNull(message = "Tỷ lệ đặt cọc không được để trống")
        @Min(value = 10, message = "Tỷ lệ đặt cọc tối thiểu 10%")
        @Max(value = 100, message = "Tỷ lệ đặt cọc tối đa 100%")
        Integer depositPercent
) {
}
