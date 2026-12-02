package com.example.footballbooking.dto.field;

import java.math.BigDecimal;
import java.util.List;

/**
 * Các lựa chọn bộ lọc sân bóng được tổng hợp từ dữ liệu thực tế trong cơ sở dữ liệu.
 */
public record FieldFilterOptionsResponse(
        List<String> areas,
        List<FieldTypeResponse> fieldTypes,
        List<PriceRangeOption> priceRanges
) {
    /** Một khoảng giá để hiển thị ở bộ lọc dạng lựa chọn. */
    public record PriceRangeOption(
            String id,
            String label,
            BigDecimal minPrice,
            BigDecimal maxPrice
    ) {
    }
}
