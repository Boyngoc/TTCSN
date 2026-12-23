package com.example.footballbooking.dto.auth;

import com.example.footballbooking.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Dữ liệu đăng ký tài khoản (yêu cầu mã OTP 6 chữ số đã gửi về Gmail).
 */
public record RegisterRequest(

        @NotBlank(message = "Họ tên không được để trống")
        String fullName,

        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không đúng định dạng")
        String email,

        @NotBlank(message = "Mật khẩu không được để trống")
        @Size(min = 6, message = "Mật khẩu phải có ít nhất 6 ký tự")
        String password,

        @Pattern(regexp = "^(0\\d{9})?$", message = "Số điện thoại phải gồm 10 chữ số bắt đầu bằng 0")
        String phone,

        Role role,

        @NotBlank(message = "Vui lòng nhập mã OTP xác thực email")
        @Pattern(regexp = "^\\d{6}$", message = "Mã OTP phải gồm đúng 6 chữ số")
        String otpCode
) {
    public RegisterRequest(String fullName, String email, String password, String phone) {
        this(fullName, email, password, phone, Role.USER, null);
    }

    public RegisterRequest(String fullName, String email, String password, String phone, String otpCode) {
        this(fullName, email, password, phone, Role.USER, otpCode);
    }
}
