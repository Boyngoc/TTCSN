package com.example.footballbooking.service.impl;

import com.example.footballbooking.dto.payment.VietQrBankResponse;
import com.example.footballbooking.service.VietQrService;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Tích hợp VietQR API:
 * - Danh sách ngân hàng: {@code GET https://api.vietqr.io/v2/banks}
 * - Ảnh mã QR chuẩn VietQR: {@code https://img.vietqr.io/image/{bankId}-{accountNo}-compact2.png}
 */
@Service
public class VietQrServiceImpl implements VietQrService {

    private static final Logger log = LoggerFactory.getLogger(VietQrServiceImpl.class);
    private static final String VIETQR_BANKS_API = "https://api.vietqr.io/v2/banks";
    private static final String VIETQR_IMAGE_BASE = "https://img.vietqr.io/image";
    private static final Duration CACHE_TTL = Duration.ofHours(6);

    private static final List<VietQrBankResponse> FALLBACK_BANKS = List.of(
            new VietQrBankResponse("MB", "970422", "MBBank", "Ngân hàng TMCP Quân đội", "https://cdn.vietqr.io/img/MB.png"),
            new VietQrBankResponse("VCB", "970436", "Vietcombank", "Ngân hàng TMCP Ngoại Thương Việt Nam", "https://cdn.vietqr.io/img/VCB.png"),
            new VietQrBankResponse("TCB", "970407", "Techcombank", "Ngân hàng TMCP Kỹ thương Việt Nam", "https://cdn.vietqr.io/img/TCB.png"),
            new VietQrBankResponse("ICB", "970415", "VietinBank", "Ngân hàng TMCP Công thương Việt Nam", "https://cdn.vietqr.io/img/ICB.png"),
            new VietQrBankResponse("BIDV", "970418", "BIDV", "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam", "https://cdn.vietqr.io/img/BIDV.png"),
            new VietQrBankResponse("VBA", "970405", "Agribank", "Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam", "https://cdn.vietqr.io/img/VBA.png"),
            new VietQrBankResponse("ACB", "970416", "ACB", "Ngân hàng TMCP Á Châu", "https://cdn.vietqr.io/img/ACB.png"),
            new VietQrBankResponse("VPB", "970432", "VPBank", "Ngân hàng TMCP Việt Nam Thịnh Vượng", "https://cdn.vietqr.io/img/VPB.png"),
            new VietQrBankResponse("TPB", "970423", "TPBank", "Ngân hàng TMCP Tiên Phong", "https://cdn.vietqr.io/img/TPB.png"),
            new VietQrBankResponse("STB", "970403", "Sacombank", "Ngân hàng TMCP Sài Gòn Thương Tín", "https://cdn.vietqr.io/img/STB.png"),
            new VietQrBankResponse("HDB", "970437", "HDBank", "Ngân hàng TMCP Phát triển TP. Hồ Chí Minh", "https://cdn.vietqr.io/img/HDB.png"),
            new VietQrBankResponse("VIB", "970441", "VIB", "Ngân hàng TMCP Quốc tế Việt Nam", "https://cdn.vietqr.io/img/VIB.png"),
            new VietQrBankResponse("SHB", "970443", "SHB", "Ngân hàng TMCP Sài Gòn - Hà Nội", "https://cdn.vietqr.io/img/SHB.png"),
            new VietQrBankResponse("MSB", "970426", "MSB", "Ngân hàng TMCP Hàng Hải", "https://cdn.vietqr.io/img/MSB.png"),
            new VietQrBankResponse("OCB", "970448", "OCB", "Ngân hàng TMCP Phương Đông", "https://cdn.vietqr.io/img/OCB.png"),
            new VietQrBankResponse("LPB", "970449", "LPBank", "Ngân hàng TMCP Lộc Phát Việt Nam", "https://cdn.vietqr.io/img/LPB.png"),
            new VietQrBankResponse("EIB", "970431", "Eximbank", "Ngân hàng TMCP Xuất Nhập khẩu Việt Nam", "https://cdn.vietqr.io/img/EIB.png"),
            new VietQrBankResponse("NAB", "970428", "NamABank", "Ngân hàng TMCP Nam Á", "https://cdn.vietqr.io/img/NAB.png")
    );

    private final RestClient restClient;
    private volatile List<VietQrBankResponse> cachedBanks = List.of();
    private volatile Instant cachedAt = Instant.EPOCH;

    public VietQrServiceImpl() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(5000);
        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    @Override
    public List<VietQrBankResponse> getBanks() {
        Instant now = Instant.now();
        if (!cachedBanks.isEmpty() && cachedAt.plus(CACHE_TTL).isAfter(now)) {
            return cachedBanks;
        }
        try {
            JsonNode root = restClient.get()
                    .uri(VIETQR_BANKS_API)
                    .retrieve()
                    .body(JsonNode.class);
            if (root != null && root.has("data") && root.get("data").isArray()) {
                List<VietQrBankResponse> banks = new ArrayList<>();
                for (JsonNode item : root.get("data")) {
                    boolean supported = !item.has("transferSupported") || item.get("transferSupported").asInt(1) == 1;
                    String code = item.path("code").asText("").trim();
                    String bin = item.path("bin").asText("").trim();
                    String shortName = item.path("shortName").asText("").trim();
                    String name = item.path("name").asText("").trim();
                    String logo = item.path("logo").asText("").trim();
                    if (supported && !code.isEmpty() && !shortName.isEmpty()) {
                        banks.add(new VietQrBankResponse(code, bin, shortName, name, logo));
                    }
                }
                if (!banks.isEmpty()) {
                    cachedBanks = List.copyOf(banks);
                    cachedAt = now;
                    return cachedBanks;
                }
            }
        } catch (Exception ex) {
            log.warn("Không thể tải danh sách ngân hàng từ VietQR API ({}), dùng danh sách dự phòng.", ex.getMessage());
        }
        return FALLBACK_BANKS;
    }

    @Override
    public String buildQrUrl(String bankCode,
                             String accountNumber,
                             String accountName,
                             BigDecimal amount,
                             String transferContent) {
        return buildVietQrUrl(bankCode, accountNumber, accountName, amount, transferContent);
    }

    /**
     * Hàm tiện ích tĩnh sinh URL ảnh QR theo chuẩn VietQR Quick Link API.
     */
    public static String buildVietQrUrl(String bankCode,
                                        String accountNumber,
                                        String accountName,
                                        BigDecimal amount,
                                        String transferContent) {
        if (bankCode == null || bankCode.isBlank() || accountNumber == null || accountNumber.isBlank()) {
            return null;
        }
        String cleanBank = bankCode.trim().replaceAll("[^A-Za-z0-9]", "");
        String cleanAccount = accountNumber.trim().replaceAll("\\s+", "");
        StringBuilder url = new StringBuilder(VIETQR_IMAGE_BASE)
                .append('/')
                .append(cleanBank)
                .append('-')
                .append(cleanAccount)
                .append("-compact2.png?");

        List<String> params = new ArrayList<>();
        if (amount != null && amount.compareTo(BigDecimal.ZERO) > 0) {
            long roundedAmount = amount.setScale(0, RoundingMode.HALF_UP).longValue();
            params.add("amount=" + roundedAmount);
        }
        if (transferContent != null && !transferContent.isBlank()) {
            params.add("addInfo=" + URLEncoder.encode(transferContent.trim(), StandardCharsets.UTF_8));
        }
        if (accountName != null && !accountName.isBlank()) {
            params.add("accountName=" + URLEncoder.encode(accountName.trim(), StandardCharsets.UTF_8));
        }
        url.append(String.join("&", params));
        return url.toString();
    }
}
