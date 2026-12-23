package com.example.footballbooking.service;

import com.example.footballbooking.dto.auth.LoginRequest;
import com.example.footballbooking.dto.auth.LoginResponse;
import com.example.footballbooking.dto.auth.RegisterRequest;
import com.example.footballbooking.entity.EmailOtp;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.Role;
import com.example.footballbooking.enums.UserStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.UnauthorizedException;
import com.example.footballbooking.repository.EmailOtpRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.security.JwtService;
import com.example.footballbooking.service.impl.AuthServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit test cho nghiệp vụ xác thực (OTP Gmail, đăng ký, đăng nhập).
 */
@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private EmailOtpRepository emailOtpRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;
    @Mock
    private EmailNotificationService emailNotificationService;

    @InjectMocks
    private AuthServiceImpl authService;

    private EmailOtp validOtp(String email, String code) {
        EmailOtp otp = new EmailOtp();
        otp.setEmail(email);
        otp.setOtpCode(code);
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(15));
        otp.setUsed(false);
        otp.setAttempts(0);
        return otp;
    }

    @Test
    @DisplayName("Đăng ký trùng email → 409 CONFLICT")
    void register_duplicateEmail_throwsConflict() {
        when(userRepository.existsByEmail("a@gmail.com")).thenReturn(true);
        RegisterRequest request = new RegisterRequest("A", "a@gmail.com", "123456", "0901234567", "654321");
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    @DisplayName("Đăng ký với mã OTP 6 số hợp lệ: mật khẩu được mã hóa, OTP bị đánh dấu đã dùng")
    void register_success_encodesPasswordAndConsumesOtp() {
        EmailOtp otp = validOtp("a@gmail.com", "654321");
        when(userRepository.existsByEmail("a@gmail.com")).thenReturn(false);
        when(emailOtpRepository.findTopByEmailOrderByCreatedAtDesc("a@gmail.com")).thenReturn(Optional.of(otp));
        when(passwordEncoder.encode("123456")).thenReturn("HASHED");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        authService.register(new RegisterRequest("A", "a@gmail.com", "123456", "0901234567", "654321"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getPassword()).isEqualTo("HASHED");
        assertThat(saved.getRole()).isEqualTo(Role.USER);
        assertThat(saved.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(saved.isOwnerApproved()).isTrue();
        assertThat(otp.isUsed()).isTrue();
    }

    @Test
    @DisplayName("Đăng ký tài khoản chủ sân (OWNER) mặc định chưa được Admin duyệt (ownerApproved=false)")
    void register_owner_startsUnapproved() {
        EmailOtp otp = validOtp("owner-new@gmail.com", "654321");
        when(userRepository.existsByEmail("owner-new@gmail.com")).thenReturn(false);
        when(emailOtpRepository.findTopByEmailOrderByCreatedAtDesc("owner-new@gmail.com")).thenReturn(Optional.of(otp));
        when(passwordEncoder.encode("123456")).thenReturn("HASHED");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        var response = authService.register(
                new RegisterRequest("Chủ Sân Mới", "owner-new@gmail.com", "123456", "0901234567", Role.OWNER, "654321"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getRole()).isEqualTo(Role.OWNER);
        assertThat(saved.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(saved.isOwnerApproved()).isFalse();
        assertThat(response.ownerApproved()).isFalse();
    }

    @Test
    @DisplayName("Đăng ký sai mã OTP → 400 BAD REQUEST và tăng số lần thử sai")
    void register_wrongOtp_throwsBadRequest() {
        EmailOtp otp = validOtp("a@gmail.com", "654321");
        when(userRepository.existsByEmail("a@gmail.com")).thenReturn(false);
        when(emailOtpRepository.findTopByEmailOrderByCreatedAtDesc("a@gmail.com")).thenReturn(Optional.of(otp));

        RegisterRequest request = new RegisterRequest("A", "a@gmail.com", "123456", "0901234567", "000000");
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BadRequestException.class);
        assertThat(otp.getAttempts()).isEqualTo(1);
    }

    @Test
    @DisplayName("Đăng ký với mã OTP đã hết hạn 15 phút → 400 BAD REQUEST")
    void register_expiredOtp_throwsBadRequest() {
        EmailOtp otp = validOtp("a@gmail.com", "654321");
        otp.setExpiresAt(LocalDateTime.now().minusMinutes(1));
        when(userRepository.existsByEmail("a@gmail.com")).thenReturn(false);
        when(emailOtpRepository.findTopByEmailOrderByCreatedAtDesc("a@gmail.com")).thenReturn(Optional.of(otp));

        RegisterRequest request = new RegisterRequest("A", "a@gmail.com", "123456", "0901234567", "654321");
        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    @DisplayName("Đăng nhập thành công → trả JWT dạng Bearer")
    void login_success_returnsToken() {
        User user = new User();
        user.setId(1L);
        user.setFullName("A");
        user.setEmail("a@gmail.com");
        user.setRole(Role.USER);
        when(userRepository.findByEmail("a@gmail.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken("a@gmail.com", "USER")).thenReturn("jwt-token");

        LoginResponse response = authService.login(new LoginRequest("a@gmail.com", "123456"));

        assertThat(response.accessToken()).isEqualTo("jwt-token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.user().role()).isEqualTo(Role.USER);
    }

    @Test
    @DisplayName("Sai thông tin đăng nhập → 401 UNAUTHORIZED")
    void login_badCredentials_throwsUnauthorized() {
        when(authenticationManager.authenticate(any()))
                .thenThrow(new BadCredentialsException("bad"));
        assertThatThrownBy(() -> authService.login(new LoginRequest("a@gmail.com", "wrong")))
                .isInstanceOf(UnauthorizedException.class);
    }
}
