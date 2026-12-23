package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.PageResponse;
import com.example.footballbooking.dto.field.CreateFieldRequest;
import com.example.footballbooking.dto.field.FieldFilterOptionsResponse;
import com.example.footballbooking.dto.field.FieldFilterOptionsResponse.PriceRangeOption;
import com.example.footballbooking.dto.field.FieldResponse;
import com.example.footballbooking.dto.field.FieldTypeResponse;
import com.example.footballbooking.dto.field.UpdateFieldRequest;
import com.example.footballbooking.entity.Booking;
import com.example.footballbooking.entity.Field;
import com.example.footballbooking.entity.FieldType;
import com.example.footballbooking.entity.User;
import com.example.footballbooking.enums.ActiveStatus;
import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.exception.ConflictException;
import com.example.footballbooking.exception.ForbiddenException;
import com.example.footballbooking.exception.ResourceNotFoundException;
import com.example.footballbooking.mapper.FieldMapper;
import com.example.footballbooking.repository.BookingRepository;
import com.example.footballbooking.repository.FieldRepository;
import com.example.footballbooking.repository.FieldSpecifications;
import com.example.footballbooking.repository.FieldTypeRepository;
import com.example.footballbooking.repository.ReviewRepository;
import com.example.footballbooking.repository.UserRepository;
import com.example.footballbooking.service.FieldService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Collator;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Hiện thực nghiệp vụ quản lý sân.
 */
@Service
public class FieldServiceImpl implements FieldService {

    private final FieldRepository fieldRepository;
    private final FieldTypeRepository fieldTypeRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;

    public FieldServiceImpl(FieldRepository fieldRepository,
                            FieldTypeRepository fieldTypeRepository,
                            UserRepository userRepository,
                            ReviewRepository reviewRepository,
                            BookingRepository bookingRepository) {
        this.fieldRepository = fieldRepository;
        this.fieldTypeRepository = fieldTypeRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.bookingRepository = bookingRepository;
    }

    private record TimeSlot(LocalTime start, LocalTime end) {}

    private static final List<TimeSlot> FIXED_SLOTS = List.of(
            new TimeSlot(LocalTime.of(6, 0), LocalTime.of(7, 30)),
            new TimeSlot(LocalTime.of(7, 30), LocalTime.of(9, 0)),
            new TimeSlot(LocalTime.of(9, 0), LocalTime.of(10, 30)),
            new TimeSlot(LocalTime.of(14, 0), LocalTime.of(15, 30)),
            new TimeSlot(LocalTime.of(15, 30), LocalTime.of(17, 0)),
            new TimeSlot(LocalTime.of(17, 0), LocalTime.of(18, 30)),
            new TimeSlot(LocalTime.of(18, 30), LocalTime.of(20, 0)),
            new TimeSlot(LocalTime.of(20, 0), LocalTime.of(21, 30)),
            new TimeSlot(LocalTime.of(21, 30), LocalTime.of(23, 0))
    );

    @Override
    @Transactional(readOnly = true)
    public PageResponse<FieldResponse> search(String keyword, String address, Long fieldTypeId,
                                              BigDecimal minPrice, BigDecimal maxPrice,
                                              LocalDate date, Pageable pageable) {
        Specification<Field> spec = FieldSpecifications.search(keyword, address, fieldTypeId, minPrice, maxPrice);
        Page<Field> page = fieldRepository.findAll(spec, pageable);
        List<Long> fieldIds = page.getContent().stream().map(Field::getId).toList();
        if (fieldIds.isEmpty()) {
            return PageResponse.from(page, FieldMapper::toResponse);
        }
        LocalDate targetDate = (date != null) ? date : LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        Map<Long, List<Booking>> bookingsByField = bookingRepository
                .findActiveBookingsForFieldsOnDate(fieldIds, targetDate, now)
                .stream()
                .collect(Collectors.groupingBy(b -> b.getField().getId()));
        LocalTime nowTime = now.toLocalTime();
        return PageResponse.from(page, field -> FieldMapper.toResponse(
                field,
                isFullyBooked(bookingsByField.get(field.getId()), targetDate, nowTime)
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public FieldResponse getById(Long fieldId) {
        Field field = findFieldOrThrow(fieldId);
        Double averageRating = reviewRepository.findAverageRatingByFieldId(fieldId);
        long reviewCount = reviewRepository.countByFieldId(fieldId);
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        List<Booking> activeToday = bookingRepository.findActiveBookingsForFieldsOnDate(
                List.of(fieldId), today, now);
        boolean fullyBooked = isFullyBooked(activeToday, today, now.toLocalTime());
        return FieldMapper.toResponse(field, averageRating, reviewCount, fullyBooked);
    }

    private boolean isFullyBooked(List<Booking> activeBookings, LocalDate targetDate, LocalTime nowTime) {
        if (activeBookings == null || activeBookings.isEmpty()) {
            return false;
        }
        boolean isToday = targetDate.isEqual(LocalDate.now());
        return FIXED_SLOTS.stream().allMatch(slot -> {
            boolean booked = activeBookings.stream().anyMatch(
                    b -> b.getStartTime().isBefore(slot.end()) && b.getEndTime().isAfter(slot.start()));
            boolean past = isToday && !slot.start().isAfter(nowTime);
            return booked || past;
        });
    }

    private static final String OWNER_PENDING_APPROVAL_MESSAGE =
            "Tài khoản chủ sân của bạn đang chờ Quản trị viên xét duyệt hồ sơ. "
                    + "Vui lòng liên hệ Admin để gửi hồ sơ xét duyệt trước khi sử dụng chức năng quản lý sân.";

    @Override
    @Transactional
    public FieldResponse create(Long ownerId, CreateFieldRequest request) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        FieldType fieldType = findFieldTypeOrThrow(request.fieldTypeId());

        Field field = new Field();
        field.setOwner(owner);
        field.setFieldType(fieldType);
        field.setName(request.name());
        field.setAddress(request.address());
        field.setDescription(request.description());
        field.setPricePerHour(request.pricePerHour());
        field.setImageUrl(request.imageUrl());
        field.setPhone(request.phone());
        field.setMapLink(request.mapLink());
        field.setStatus(ActiveStatus.ACTIVE);

        return FieldMapper.toResponse(fieldRepository.save(field));
    }

    @Override
    @Transactional
    public FieldResponse update(Long ownerId, Long fieldId, UpdateFieldRequest request) {
        Field field = findFieldOrThrow(fieldId);
        verifyOwnership(field, ownerId);
        FieldType fieldType = findFieldTypeOrThrow(request.fieldTypeId());

        field.setFieldType(fieldType);
        field.setName(request.name());
        field.setAddress(request.address());
        field.setDescription(request.description());
        field.setPricePerHour(request.pricePerHour());
        field.setImageUrl(request.imageUrl());
        field.setPhone(request.phone());
        field.setMapLink(request.mapLink());
        field.setStatus(request.status());

        return FieldMapper.toResponse(fieldRepository.save(field));
    }

    @Override
    @Transactional
    public void delete(Long ownerId, Long fieldId) {
        Field field = findFieldOrThrow(fieldId);
        verifyOwnership(field, ownerId);
        // Sân đã có lượt đặt thì không xóa để giữ toàn vẹn dữ liệu lịch sử; hãy chuyển INACTIVE
        if (bookingRepository.existsByFieldId(fieldId)) {
            throw new ConflictException("Không thể xóa sân đã có lượt đặt. Vui lòng chuyển sân sang trạng thái INACTIVE");
        }
        fieldRepository.delete(field);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<FieldResponse> getByOwner(Long ownerId, Pageable pageable) {
        User owner = userRepository.findById(ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chủ sân"));
        if (!owner.isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
        Page<Field> page = fieldRepository.findByOwnerId(ownerId, pageable);
        return PageResponse.from(page, FieldMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public FieldFilterOptionsResponse getFilterOptions() {
        List<String> rawAddresses = fieldRepository.findAddressesByStatus(ActiveStatus.ACTIVE);
        Map<String, Integer> areaCounts = new HashMap<>();
        for (String addr : rawAddresses) {
            String area = extractCityOrProvince(addr);
            if (!area.isEmpty()) {
                areaCounts.merge(area, 1, Integer::sum);
            }
        }
        Collator viCollator = Collator.getInstance(Locale.forLanguageTag("vi-VN"));
        List<String> areas = areaCounts.entrySet().stream()
                .sorted(Comparator.<Map.Entry<String, Integer>>comparingInt(Map.Entry::getValue).reversed()
                        .thenComparing(Map.Entry::getKey, viCollator))
                .map(Map.Entry::getKey)
                .toList();

        List<FieldTypeResponse> fieldTypes = fieldTypeRepository.findAll().stream()
                .filter(ft -> ft.getStatus() == ActiveStatus.ACTIVE)
                .map(FieldMapper::toTypeResponse)
                .toList();

        List<BigDecimal> distinctPrices = fieldRepository.findDistinctPricesByStatus(ActiveStatus.ACTIVE);
        List<PriceRangeOption> priceRanges = buildPriceRanges(distinctPrices);

        return new FieldFilterOptionsResponse(areas, fieldTypes, priceRanges);
    }

    private String extractCityOrProvince(String address) {
        if (address == null || address.isBlank()) {
            return "";
        }
        String[] parts = address.split(",");
        String raw = parts.length >= 2 && parts[parts.length - 1].trim().equalsIgnoreCase("Việt Nam")
                ? parts[parts.length - 2].trim()
                : parts[parts.length - 1].trim();
        // Loại bỏ mã bưu chính dạng số đứng cuối (VD: "Hà Nội 100000" -> "Hà Nội")
        return raw.replaceAll("\\s+\\d{4,6}$", "").trim();
    }

    private List<PriceRangeOption> buildPriceRanges(List<BigDecimal> prices) {
        if (prices == null || prices.isEmpty()) {
            return List.of();
        }
        List<PriceRangeOption> candidates = List.of(
                new PriceRangeOption("under-300k", "Dưới 300.000 ₫/giờ", null, new BigDecimal("299999")),
                new PriceRangeOption("300k-500k", "300.000 ₫ – 500.000 ₫/giờ", new BigDecimal("300000"), new BigDecimal("500000")),
                new PriceRangeOption("500k-800k", "500.000 ₫ – 800.000 ₫/giờ", new BigDecimal("500001"), new BigDecimal("800000")),
                new PriceRangeOption("over-800k", "Trên 800.000 ₫/giờ", new BigDecimal("800001"), null)
        );
        List<PriceRangeOption> available = new ArrayList<>();
        for (PriceRangeOption option : candidates) {
            boolean hasMatch = prices.stream().anyMatch(price ->
                    (option.minPrice() == null || price.compareTo(option.minPrice()) >= 0)
                            && (option.maxPrice() == null || price.compareTo(option.maxPrice()) <= 0));
            if (hasMatch) {
                available.add(option);
            }
        }
        return available;
    }

    private Field findFieldOrThrow(Long fieldId) {
        return fieldRepository.findById(fieldId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng"));
    }

    private FieldType findFieldTypeOrThrow(Long fieldTypeId) {
        return fieldTypeRepository.findById(fieldTypeId)
                .orElseThrow(() -> new BadRequestException("Loại sân không tồn tại"));
    }

    /**
     * Kiểm tra quyền sở hữu: chỉ chính chủ sân mới được thao tác.
     * Đây là kiểm tra ở cấp tài nguyên, không chỉ dựa vào vai trò ROLE_OWNER.
     */
    private void verifyOwnership(Field field, Long ownerId) {
        if (!field.getOwner().getId().equals(ownerId)) {
            throw new ForbiddenException("Bạn không phải chủ sở hữu của sân này");
        }
        if (!field.getOwner().isOwnerApproved()) {
            throw new ForbiddenException(OWNER_PENDING_APPROVAL_MESSAGE);
        }
    }
}
