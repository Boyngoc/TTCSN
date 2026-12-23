package com.example.footballbooking.controller;

import com.example.footballbooking.dto.ApiResponse;
import com.example.footballbooking.dto.user.UserResponse;
import com.example.footballbooking.entity.ContactMessage;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.mapper.UserMapper;
import com.example.footballbooking.repository.ContactMessageRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;

/**
 * REST API cho chủ sân gửi hồ sơ xét duyệt tới Quản trị viên (được phép dùng ngay cả khi chưa duyệt).
 */
@RestController
@RequestMapping("/api/owner/verification-request")
@Tag(name = "Owner - Verification", description = "Chủ sân gửi hồ sơ xét duyệt tới Admin")
@SecurityRequirement(name = "bearerAuth")
public class OwnerVerificationController {

    private final UserRepository userRepository;
    private final ContactMessageRepository contactMessageRepository;

    public OwnerVerificationController(UserRepository userRepository,
                                       ContactMessageRepository contactMessageRepository) {
        this.userRepository = userRepository;
        this.contactMessageRepository = contactMessageRepository;
    }

    public record VerificationRequest(
            @NotBlank(message = "Vui lòng nhập thông tin hồ sơ cụm sân cần xét duyệt")
            @Size(max = 950, message = "Nội dung hồ sơ tối đa 950 ký tự")
            String note
    ) {
    }

    @PostMapping
    @Transactional
    @Operation(summary = "Chủ sân gửi hoặc cập nhật hồ sơ xét duyệt cho Admin")
    public ResponseEntity<ApiResponse<UserResponse>> submit(@Valid @RequestBody VerificationRequest request) {
        User owner = userRepository.findById(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));

        String trimmedNote = request.note().trim();
        owner.setOwnerVerificationNote(trimmedNote);
        owner.setOwnerVerificationSubmittedAt(LocalDateTime.now());
        User saved = userRepository.save(owner);

        // Đồng thời lưu vào mục Liên hệ để Admin dễ theo dõi thông báo mới
        ContactMessage contact = new ContactMessage();
        contact.setFullName(owner.getFullName());
        contact.setPhone(owner.getPhone() != null && !owner.getPhone().isBlank() ? owner.getPhone() : "Chưa cập nhật");
        contact.setRole("OWNER");
        String prefix = "[HỒ SƠ XÉT DUYỆT CHỦ SÂN - " + owner.getEmail() + "] ";
        String fullMsg = prefix + trimmedNote;
        contact.setMessage(fullMsg.length() > 1000 ? fullMsg.substring(0, 1000) : fullMsg);
        contactMessageRepository.save(contact);

        return ResponseEntity.ok(ApiResponse.success(
                "Đã gửi hồ sơ xét duyệt tới Quản trị viên thành công",
                UserMapper.toResponse(saved)
        ));
    }
}
