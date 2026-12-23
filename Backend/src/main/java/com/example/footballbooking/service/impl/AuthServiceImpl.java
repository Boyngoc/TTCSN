package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.auth.LoginRequest;
import com.example.footballbooking.dto.auth.LoginResponse;
import com.example.footballbooking.dto.auth.RegisterRequest;
import com.example.footballbooking.dto.user.UserResponse;
import com.example.footballbooking.entity.EmailOtp;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.Role;
import com.example.footballbooking.enums.UserStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.UnauthorizedException;
import com.example.footballbooking.mapper.UserMapper;
import com.example.footballbooking.repository.EmailOtpRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.security.JwtService;
import com.example.footballbooking.service.AuthService;
import com.example.footballbooking.service.EmailNotificationService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Hiện thực nghiệp vụ xác thực (gửi OTP 6 số 15 phút, đăng ký, đăng nhập).
 */
@Service
public class AuthServiceImpl implements AuthService {

    private static final String TOKEN_TYPE = "Bearer";
    private static final int OTP_EXPIRY_MINUTES = 15;
    private static final long OTP_RESEND_COOLDOWN_SECONDS = 30;
    private static final int OTP_MAX_ATTEMPTS = 5;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final EmailNotificationService emailNotificationService;

    public AuthServiceImpl(UserRepository userRepository,
                           EmailOtpRepository emailOtpRepository,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtService jwtService,
                           EmailNotificationService emailNotificationService) {
        this.userRepository = userRepository;
        this.emailOtpRepository = emailOtpRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.emailNotificationService = emailNotificationService;
    }

    @Override
    @Transactional
    public void sendRegistrationOtp(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Email đã được sử dụng, vui lòng đăng nhập hoặc chọn email khác");
        }

        // Chống gửi spam OTP liên tục trong vòng 60 giây
        emailOtpRepository.findTopByEmailOrderByCreatedAtDesc(email).ifPresent(latest -> {
            if (!latest.isUsed() && latest.getCreatedAt() != null) {
                long elapsed = Duration.between(latest.getCreatedAt(), LocalDateTime.now()).getSeconds();
                if (elapsed < OTP_RESEND_COOLDOWN_SECONDS) {
                    long wait = OTP_RESEND_COOLDOWN_SECONDS - elapsed;
                    throw new BadRequestException("Vui lòng chờ " + wait + " giây trước khi gửi lại mã OTP");
                }
            }
        });

        String otpCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));

        // Gửi email đồng bộ trước; nếu lỗi SMTP thì báo lỗi ngay và không lưu mã rác
        emailNotificationService.sendRegistrationOtp(email, otpCode, OTP_EXPIRY_MINUTES);

        EmailOtp entity = new EmailOtp();
        entity.setEmail(email);
        entity.setOtpCode(otpCode);
        entity.setExpiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES));
        entity.setUsed(false);
        entity.setAttempts(0);
        emailOtpRepository.save(entity);
    }

    @Override
    @Transactional(noRollbackFor = BadRequestException.class)
    public UserResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());

        // Email là định danh duy nhất: chặn đăng ký trùng để tránh xung đột dữ liệu
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Email đã được sử dụng");
        }

        // Xác thực mã OTP 6 chữ số đã gửi về email (hiệu lực 15 phút)
        verifyAndConsumeOtp(email, request.otpCode());

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        // Luôn mã hóa mật khẩu bằng BCrypt trước khi lưu, không lưu plaintext
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        Role assignedRole = (request.role() == Role.OWNER) ? Role.OWNER : Role.USER;
        user.setRole(assignedRole);
        user.setStatus(UserStatus.ACTIVE);
        // Tài khoản chủ sân đăng ký mới phải chờ Admin xét duyệt hồ sơ trước khi dùng chức năng quản lý sân
        user.setOwnerApproved(assignedRole != Role.OWNER);

        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        try {
            // Ủy quyền cho Spring Security kiểm tra email + mật khẩu (BCrypt) và trạng thái tài khoản
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(email, request.password()));
        } catch (AuthenticationException ex) {
            // Không tiết lộ sai ở email hay mật khẩu để tránh dò tài khoản (user enumeration)
            throw new UnauthorizedException("Email hoặc mật khẩu không đúng");
        }

        // Xác thực thành công thì chắc chắn tồn tại người dùng
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Email hoặc mật khẩu không đúng"));

        String token = jwtService.generateToken(user.getEmail(), user.getRole().name());
        LoginResponse.UserSummary summary =
                new LoginResponse.UserSummary(user.getId(), user.getFullName(), user.getRole(), user.isOwnerApproved());
        return new LoginResponse(token, TOKEN_TYPE, summary);
    }

    private void verifyAndConsumeOtp(String email, String rawOtpCode) {
        String code = rawOtpCode != null ? rawOtpCode.trim() : "";
        if (!code.matches("^\\d{6}$")) {
            throw new BadRequestException("Mã OTP phải gồm đúng 6 chữ số");
        }

        EmailOtp latest = emailOtpRepository.findTopByEmailOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new BadRequestException("Chưa có mã OTP cho email này. Vui lòng bấm \"Lấy mã OTP\" trước."));

        if (latest.isUsed()) {
            throw new BadRequestException("Mã OTP này đã được sử dụng. Vui lòng lấy mã OTP mới.");
        }
        if (latest.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Mã OTP đã hết hạn (quá 15 phút). Vui lòng bấm \"Lấy mã OTP\" để nhận mã mới.");
        }
        if (latest.getAttempts() >= OTP_MAX_ATTEMPTS) {
            throw new BadRequestException("Bạn đã nhập sai OTP quá 5 lần. Vui lòng lấy mã OTP mới.");
        }
        if (!latest.getOtpCode().equals(code)) {
            latest.setAttempts(latest.getAttempts() + 1);
            emailOtpRepository.save(latest);
            int left = Math.max(0, OTP_MAX_ATTEMPTS - latest.getAttempts());
            throw new BadRequestException(left > 0
                    ? "Mã OTP không chính xác (còn " + left + " lần thử)."
                    : "Bạn đã nhập sai OTP quá 5 lần. Vui lòng lấy mã OTP mới.");
        }

        latest.setUsed(true);
        emailOtpRepository.save(latest);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }
}
