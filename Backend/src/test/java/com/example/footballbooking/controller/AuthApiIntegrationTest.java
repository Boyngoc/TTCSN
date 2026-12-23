package com.example.footballbooking.controller;

import com.example.footballbooking.dto.auth.LoginRequest;
import com.example.footballbooking.dto.auth.RegisterRequest;
import com.example.footballbooking.entity.EmailOtp;
import com.example.footballbooking.repository.EmailOtpRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Integration test luồng xác thực OTP Gmail và phân quyền qua các API thật (dùng H2).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private EmailOtpRepository emailOtpRepository;

    private void seedValidOtp(String email, String code) {
        EmailOtp otp = new EmailOtp();
        otp.setEmail(email);
        otp.setOtpCode(code);
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(15));
        otp.setUsed(false);
        otp.setAttempts(0);
        emailOtpRepository.save(otp);
    }

    @Test
    @DisplayName("Đăng ký có OTP hợp lệ → 201, đăng nhập → 200 kèm accessToken, xem hồ sơ bằng token → 200")
    void register_login_getProfile_flow() throws Exception {
        seedValidOtp("tester@gmail.com", "123456");

        RegisterRequest register = new RegisterRequest("Tester", "tester@gmail.com", "123456", "0901234567", "123456");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value(201))
                .andExpect(jsonPath("$.data.email").value("tester@gmail.com"));

        String token = loginAndGetToken("tester@gmail.com", "123456");

        mockMvc.perform(get("/api/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("tester@gmail.com"))
                .andExpect(jsonPath("$.data.role").value("USER"));
    }

    @Test
    @DisplayName("Đăng ký không có mã OTP hợp lệ → 400")
    void register_withoutOtp_returns400() throws Exception {
        RegisterRequest register = new RegisterRequest("NoOtp", "nootp@gmail.com", "123456", "0901234567", "999999");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @DisplayName("Không có token khi gọi API bảo mật → 401")
    void protectedEndpoint_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("USER gọi API dành cho ADMIN → 403")
    void userCallingAdminApi_returns403() throws Exception {
        seedValidOtp("normal@gmail.com", "654321");

        RegisterRequest register = new RegisterRequest("Normal", "normal@gmail.com", "123456", "0901234567", "654321");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated());

        String token = loginAndGetToken("normal@gmail.com", "123456");

        mockMvc.perform(get("/api/admin/users").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Đăng ký dữ liệu không hợp lệ (email sai định dạng) → 400")
    void register_invalidData_returns400() throws Exception {
        RegisterRequest invalid = new RegisterRequest("", "not-an-email", "123", null, "12");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalid)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(body).path("data").path("accessToken").asText();
    }
}
