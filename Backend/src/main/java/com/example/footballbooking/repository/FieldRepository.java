package com.example.footballbooking.repository;

import com.example.footballbooking.entity.Field;
import com.example.footballbooking.enums.ActiveStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * Truy cập dữ liệu sân bóng.
 *
 * <p>Kế thừa {@link JpaSpecificationExecutor} để hỗ trợ tìm kiếm động
 * (theo từ khóa, địa chỉ, loại sân, khoảng giá) mà không cần viết nhiều truy vấn.</p>
 */
public interface FieldRepository extends JpaRepository<Field, Long>, JpaSpecificationExecutor<Field> {

    /** Liệt kê sân của một chủ sân, có phân trang. */
    Page<Field> findByOwnerId(Long ownerId, Pageable pageable);

    /**
     * Lấy sân kèm khóa ghi bi quan (PESSIMISTIC_WRITE).
     *
     * <p>Dùng trong quy trình tạo booking: khóa dòng sân để tuần tự hóa các yêu cầu
     * đặt cùng một sân, nhờ đó việc "kiểm tra trùng lịch rồi mới lưu" trở nên an toàn
     * trước tình huống chạy song song (race condition), tránh đặt trùng (double booking).</p>
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Field f WHERE f.id = :id")
    Optional<Field> findByIdForUpdate(@Param("id") Long id);

    /** Tìm kiếm toàn bộ sân cho Admin theo tên sân, địa chỉ, loại sân hoặc chủ sân. */
    @Query("""
            SELECT f FROM Field f
            LEFT JOIN f.fieldType ft
            LEFT JOIN f.owner o
            WHERE (:keyword IS NULL OR :keyword = ''
                   OR LOWER(f.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(f.address) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(ft.name, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(o.fullName, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(COALESCE(o.email, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY f.id DESC
            """)
    Page<Field> searchAdminFields(@Param("keyword") String keyword, Pageable pageable);

    /** Lấy danh sách địa chỉ của các sân đang hoạt động để tổng hợp khu vực lọc. */
    @Query("SELECT f.address FROM Field f WHERE f.status = :status")
    List<String> findAddressesByStatus(@Param("status") ActiveStatus status);

    /** Lấy các mức giá theo giờ khác nhau của các sân đang hoạt động. */
    @Query("SELECT DISTINCT f.pricePerHour FROM Field f WHERE f.status = :status ORDER BY f.pricePerHour ASC")
    List<BigDecimal> findDistinctPricesByStatus(@Param("status") ActiveStatus status);
}
