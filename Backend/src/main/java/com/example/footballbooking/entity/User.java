package com.example.footballbooking.entity;

import com.example.footballbooking.enums.Role;
import com.example.footballbooking.enums.UserStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Thực thể người dùng, ánh xạ bảng {@code users}.
 *
 * <p>Mật khẩu luôn được lưu ở dạng đã mã hóa BCrypt (xử lý ở tầng Service),
 * không bao giờ lưu plaintext.</p>
 */
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    // Email là định danh đăng nhập nên phải là duy nhất
    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status;

    /**
     * Trạng thái xét duyệt hồ sơ chủ sân bởi Admin.
     * - Với chủ sân đăng ký mới: {@code false} (chờ Admin xét duyệt, bị khóa toàn bộ chức năng quản lý sân).
     * - Với tài khoản đã duyệt hoặc dữ liệu chủ sân có sẵn ({@code null}/{@code true}): được phép sử dụng.
     */
    @Column(name = "owner_approved")
    private Boolean ownerApproved;

    /** Nội dung hồ sơ xét duyệt do chủ sân gửi cho Quản trị viên. */
    @Column(name = "owner_verification_note", length = 1000)
    private String ownerVerificationNote;

    /** Thời điểm chủ sân gửi hồ sơ xét duyệt gần nhất. */
    @Column(name = "owner_verification_submitted_at")
    private LocalDateTime ownerVerificationSubmittedAt;

    // Cấu hình tài khoản ngân hàng nhận đặt cọc VietQR (dùng cho tài khoản chủ sân OWNER)
    @Column(name = "bank_code", length = 30)
    private String bankCode;

    @Column(name = "bank_name", length = 150)
    private String bankName;

    @Column(name = "bank_account_number", length = 50)
    private String bankAccountNumber;

    @Column(name = "bank_account_name", length = 150)
    private String bankAccountName;

    @Column(name = "deposit_percent")
    private Integer depositPercent;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public void setStatus(UserStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public String getBankCode() {
        return bankCode;
    }

    public void setBankCode(String bankCode) {
        this.bankCode = bankCode;
    }

    public String getBankName() {
        return bankName;
    }

    public void setBankName(String bankName) {
        this.bankName = bankName;
    }

    public String getBankAccountNumber() {
        return bankAccountNumber;
    }

    public void setBankAccountNumber(String bankAccountNumber) {
        this.bankAccountNumber = bankAccountNumber;
    }

    public String getBankAccountName() {
        return bankAccountName;
    }

    public void setBankAccountName(String bankAccountName) {
        this.bankAccountName = bankAccountName;
    }

    public Integer getDepositPercent() {
        return depositPercent;
    }

    public void setDepositPercent(Integer depositPercent) {
        this.depositPercent = depositPercent;
    }

    public Boolean getOwnerApproved() {
        return ownerApproved;
    }

    public void setOwnerApproved(Boolean ownerApproved) {
        this.ownerApproved = ownerApproved;
    }

    public String getOwnerVerificationNote() {
        return ownerVerificationNote;
    }

    public void setOwnerVerificationNote(String ownerVerificationNote) {
        this.ownerVerificationNote = ownerVerificationNote;
    }

    public LocalDateTime getOwnerVerificationSubmittedAt() {
        return ownerVerificationSubmittedAt;
    }

    public void setOwnerVerificationSubmittedAt(LocalDateTime ownerVerificationSubmittedAt) {
        this.ownerVerificationSubmittedAt = ownerVerificationSubmittedAt;
    }

    /** Tài khoản không phải chủ sân hoặc chủ sân đã được Admin duyệt (null coi như đã duyệt cho dữ liệu cũ). */
    public boolean isOwnerApproved() {
        return role != Role.OWNER || !Boolean.FALSE.equals(ownerApproved);
    }

    public boolean hasBankSettingsConfigured() {
        return bankCode != null && !bankCode.isBlank()
                && bankAccountNumber != null && !bankAccountNumber.isBlank()
                && bankAccountName != null && !bankAccountName.isBlank();
    }
}
