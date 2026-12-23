package com.example.footballbooking.repository;

import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Truy cập dữ liệu người dùng.
 */
public interface UserRepository extends JpaRepository<User, Long> {

    /** Tìm người dùng theo email (dùng khi đăng nhập/xác thực). */
    Optional<User> findByEmail(String email);

    /** Kiểm tra email đã tồn tại chưa (dùng khi đăng ký). */
    boolean existsByEmail(String email);

    /** Liệt kê người dùng theo vai trò, có phân trang (dùng cho Admin). */
    Page<User> findByRole(Role role, Pageable pageable);

    /** Liệt kê người dùng theo vai trò có tìm kiếm theo tên/email/SĐT, mới nhất trước. */
    @Query("""
            SELECT u FROM User u
            WHERE u.role = :role
              AND (:keyword IS NULL OR :keyword = ''
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(u.phone, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY u.id DESC
            """)
    Page<User> searchUsersByRole(@Param("role") Role role, @Param("keyword") String keyword, Pageable pageable);

    /** Liệt kê chủ sân có tìm kiếm, ưu tiên hồ sơ chờ xét duyệt lên đầu, sau đó mới nhất trước. */
    @Query("""
            SELECT u FROM User u
            WHERE u.role = :role
              AND (:keyword IS NULL OR :keyword = ''
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(u.phone, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY CASE WHEN u.ownerApproved = false THEN 0 ELSE 1 END ASC, u.id DESC
            """)
    Page<User> findOwnersPrioritizingPending(@Param("role") Role role, @Param("keyword") String keyword, Pageable pageable);

    /** Đếm số người dùng theo vai trò (dùng cho thống kê). */
    long countByRole(Role role);
}
