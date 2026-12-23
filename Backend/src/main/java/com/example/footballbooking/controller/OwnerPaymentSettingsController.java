package com.example.footballbooking.controller;

import com.example.footballbooking.dto.ApiResponse;
import com.example.footballbooking.dto.payment.OwnerPaymentSettingsResponse;
import com.example.footballbooking.dto.payment.UpdateOwnerPaymentSettingsRequest;
import com.example.footballbooking.dto.payment.VietQrBankResponse;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.exception.ForbiddenException;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.security.SecurityUtils;
import com.example.footballbooking.service.VietQrService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST API cấu hình tài khoản ngân hàng VietQR của chủ sân và danh sách ngân
 * hàng VietQR.
 */
@RestController
@Tag(name = "Payment & VietQR", description = "Cấu hình tài khoản nhận đặt cọc của chủ sân")
public class OwnerPaymentSettingsController {

    private static final int DEFAULT_DEPOSIT_PERCENT = 30;
    private static final String OWNER_PENDING_APPROVAL_MESSAGE =
            "Tài khoản chủ sân của bạn đang chờ Quản trị viên xét duyệt hồ sơ. "
                    + "Vui lòng liên hệ Admin để gửi hồ sơ xét duyệt trước khi sử dụng chức năng quản lý sân.";

    private final UserRepository userRepository;
    private final VietQrService vietQrService;

    public OwnerPaymentSettingsController(UserRepository userRepository, VietQrService vietQrService) {
        this.userRepository = userRepository;
        this.vietQrService = vietQrService;
    }

    @GetMapping("/api/vietqr/banks")
    @Operation(summary = "Danh sách ngân hàng hỗ trợ VietQR")
    public ResponseEntity<ApiResponse<List<VietQrBankResponse>>> getBanks() {
        return ResponseEntity.ok(ApiResponse.success(vietQrService.getBanks()));
    }

    @GetMapping("/api/owner/payment-settings")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Lấy cấu hình tài khoản ngân hàng nhận cọc của chủ sân hiện tại")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<OwnerPaymentSettingsResponse>> getOwnerPaymentSettings() {
        User owner = userRepository.findById(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        return ResponseEntity.ok(ApiResponse.success(toResponse(owner)));
    }

    @PutMapping("/api/owner/payment-settings")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "Cập nhật tài khoản ngân hàng nhận cọc VietQR của chủ sân")
    @Transactional
    public ResponseEntity<ApiResponse<OwnerPaymentSettingsResponse>> updateOwnerPaymentSettings(
            @Valid @RequestBody UpdateOwnerPaymentSettingsRequest request) {
        User owner = userRepository.findById(SecurityUtils.getCurrentUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        owner.setBankCode(request.bankCode().trim().toUpperCase());
        owner.setBankName(request.bankName().trim());
        owner.setBankAccountNumber(request.bankAccountNumber().trim().replaceAll("\\s+", ""));
        owner.setBankAccountName(request.bankAccountName().trim().toUpperCase());
        owner.setDepositPercent(request.depositPercent());
        User saved = userRepository.save(owner);
        return ResponseEntity
                .ok(ApiResponse.success("Đã lưu cấu hình tài khoản nhận đặt cọc VietQR", toResponse(saved)));
    }

    private OwnerPaymentSettingsResponse toResponse(User owner) {
        return new OwnerPaymentSettingsResponse(
                owner.getBankCode(),
                owner.getBankName(),
                owner.getBankAccountNumber(),
                owner.getBankAccountName(),
                owner.getDepositPercent() != null ? owner.getDepositPercent() : DEFAULT_DEPOSIT_PERCENT,
                owner.hasBankSettingsConfigured());
    }
}
