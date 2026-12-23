package com.example.footballbooking.service;

import com.example.footballbooking.dto.auth.LoginRequest;
import com.example.footballbooking.dto.auth.LoginResponse;
import com.example.footballbooking.dto.auth.RegisterRequest;
import com.example.footballbooking.dto.user.UserResponse;

/**
 * Nghiệp vụ xác thực: gửi OTP xác thực Gmail, đăng ký và đăng nhập.
 */
public interface AuthService {

    /** Gửi mã OTP 6 số có hiệu lực 15 phút tới Gmail trước khi đăng ký. */
    void sendRegistrationOtp(String email);

    /** Đăng ký tài khoản mới sau khi xác thực đúng mã OTP. */
    UserResponse register(RegisterRequest request);

    /** Đăng nhập, trả về JWT nếu thông tin hợp lệ. */
    LoginResponse login(LoginRequest request);
}
