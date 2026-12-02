package com.example.footballbooking.controller;

import com.example.footballbooking.dto.ApiResponse;
import com.example.footballbooking.entity.ContactMessage;
import com.example.footballbooking.repository.ContactMessageRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * REST API tiếp nhận thông tin liên hệ / đăng ký đối tác từ trang chủ.
 */
@RestController
@RequestMapping("/api/contact")
@Tag(name = "Contact", description = "Tiếp nhận liên hệ và đăng ký đối tác")
public class ContactController {

    private final ContactMessageRepository contactMessageRepository;

    public ContactController(ContactMessageRepository contactMessageRepository) {
        this.contactMessageRepository = contactMessageRepository;
    }

    public record ContactRequest(
            @NotBlank(message = "Họ tên không được để trống")
            @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
            String fullName,

            @NotBlank(message = "Số điện thoại không được để trống")
            @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
            String phone,

            @NotBlank(message = "Vai trò không được để trống")
            String role,

            @Size(max = 1000, message = "Nội dung tối đa 1000 ký tự")
            String message
    ) {
    }

    @PostMapping
    @Operation(summary = "Gửi yêu cầu liên hệ / hợp tác chủ sân")
    public ResponseEntity<ApiResponse<Map<String, Object>>> submit(@Valid @RequestBody ContactRequest request) {
        ContactMessage entity = new ContactMessage();
        entity.setFullName(request.fullName().trim());
        entity.setPhone(request.phone().trim());
        entity.setRole("USER".equalsIgnoreCase(request.role()) ? "USER" : "OWNER");
        entity.setMessage(request.message() != null ? request.message().trim() : null);
        ContactMessage saved = contactMessageRepository.save(entity);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Đã tiếp nhận thông tin liên hệ", Map.of("id", saved.getId())));
    }
}
