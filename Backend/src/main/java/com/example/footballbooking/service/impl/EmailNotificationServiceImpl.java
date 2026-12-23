package com.example.footballbooking.service.impl;

import com.example.footballbooking.exception.BadRequestException;
import com.example.footballbooking.service.EmailNotificationService;
import com.example.footballbooking.service.SmtpSettingsService;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Properties;

/**
 * Hiện thực gửi email thông báo HTML qua Gmail SMTP sử dụng cấu hình động từ Admin.
 */
@Service
public class EmailNotificationServiceImpl implements EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationServiceImpl.class);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");

    private final SmtpSettingsService smtpSettingsService;

    public EmailNotificationServiceImpl(SmtpSettingsService smtpSettingsService) {
        this.smtpSettingsService = smtpSettingsService;
    }

    @Override
    @Async
    public void notifyOwnerDepositConfirmed(BookingEmailPayload p) {
        if (p == null || isBlank(p.ownerEmail())) {
            return;
        }
        String subject = String.format("[Sân Nhà] Đơn #%d — %s đã xác nhận đặt cọc sân %s",
                p.bookingId(), safe(p.userFullName()), safe(p.fieldName()));
        String html = wrapHtml(
                "Khách hàng đã xác nhận đặt cọc",
                "#0e8a4a",
                String.format("""
                        <p>Xin chào <strong>%s</strong>,</p>
                        <p>Người chơi <strong>%s</strong> vừa bấm <strong>xác nhận đã chuyển khoản đặt cọc</strong> cho lượt đặt sân của bạn và đang chờ bạn duyệt.</p>
                        %s
                        <p style="margin-top:16px;">Vui lòng kiểm tra tài khoản ngân hàng với nội dung chuyển khoản <strong>%s</strong> và vào mục <strong>Quản lý sân &rarr; Đơn đặt sân</strong> để duyệt hoặc từ chối đơn.</p>
                        """,
                        esc(p.ownerName()),
                        esc(p.userFullName()),
                        bookingDetailsTable(p, true),
                        esc(p.transferContent()))
        );
        sendAsyncSafe(p.ownerEmail(), subject, html, "owner-deposit-confirmed", p.bookingId());
    }

    @Override
    @Async
    public void notifyUserBookingConfirmed(BookingEmailPayload p) {
        if (p == null || isBlank(p.userEmail())) {
            return;
        }
        String subject = String.format("[Sân Nhà] Đơn #%d đã được xác nhận — %s",
                p.bookingId(), safe(p.fieldName()));
        String html = wrapHtml(
                "Đặt sân thành công — Chủ sân đã xác nhận!",
                "#0e8a4a",
                String.format("""
                        <p>Xin chào <strong>%s</strong>,</p>
                        <p>Chủ sân <strong>%s</strong> đã <strong>xác nhận thành công</strong> lượt đặt sân của bạn. Chúc đội bóng của bạn có một trận đấu thật cháy!</p>
                        %s
                        <p style="margin-top:16px;">Vui lòng đến sân trước giờ thi đấu 10–15 phút. Nếu cần hỗ trợ thêm, bạn có thể liên hệ chủ sân qua số <strong>%s</strong>.</p>
                        """,
                        esc(p.userFullName()),
                        esc(p.fieldName()),
                        bookingDetailsTable(p, false),
                        esc(isBlank(p.fieldPhone()) ? "hiển thị trên trang sân" : p.fieldPhone()))
        );
        sendAsyncSafe(p.userEmail(), subject, html, "user-booking-confirmed", p.bookingId());
    }

    @Override
    @Async
    public void notifyUserBookingRejected(BookingEmailPayload p) {
        if (p == null || isBlank(p.userEmail())) {
            return;
        }
        String subject = String.format("[Sân Nhà] Đơn #%d đã bị hủy bởi chủ sân — %s",
                p.bookingId(), safe(p.fieldName()));
        String html = wrapHtml(
                "Thông báo hủy lượt đặt sân",
                "#dc2626",
                String.format("""
                        <p>Xin chào <strong>%s</strong>,</p>
                        <p>Rất tiếc, chủ sân <strong>%s</strong> đã <strong>từ chối / hủy</strong> lượt đặt sân <strong>#%d</strong> của bạn.</p>
                        %s
                        <p style="margin-top:16px;">Nếu bạn đã chuyển khoản đặt cọc, vui lòng liên hệ trực tiếp chủ sân (%s) để được đối soát và hoàn cọc, hoặc chọn khung giờ / sân bóng khác trên hệ thống <strong>Sân Nhà</strong>.</p>
                        """,
                        esc(p.userFullName()),
                        esc(p.fieldName()),
                        p.bookingId(),
                        bookingDetailsTable(p, false),
                        esc(isBlank(p.fieldPhone()) ? p.ownerEmail() : p.fieldPhone()))
        );
        sendAsyncSafe(p.userEmail(), subject, html, "user-booking-rejected", p.bookingId());
    }

    @Override
    public void sendTestEmail(String toEmail) {
        SmtpSettingsService.SmtpConfig config = smtpSettingsService.getRawConfig();
        if (isBlank(config.host()) || isBlank(config.username()) || isBlank(config.password())) {
            throw new BadRequestException("Vui lòng nhập đầy đủ Gmail và Mật khẩu ứng dụng (App Password) rồi lưu trước khi gửi thử.");
        }
        String subject = "[Sân Nhà] Kiểm tra kết nối Gmail SMTP thành công";
        String html = wrapHtml(
                "Kết nối SMTP Gmail hoạt động tốt!",
                "#0e8a4a",
                String.format("""
                        <p>Xin chào Quản trị viên,</p>
                        <p>Email này xác nhận hệ thống <strong>Sân Nhà</strong> đã kết nối thành công tới máy chủ SMTP <strong>%s:%d</strong> bằng tài khoản <strong>%s</strong>.</p>
                        <p>Từ bây giờ hệ thống sẽ tự động gửi thông báo khi người chơi xác nhận đặt cọc và khi chủ sân duyệt hoặc hủy đơn.</p>
                        """,
                        esc(config.host()), config.port(), esc(config.username()))
        );
        try {
            sendNow(config, toEmail.trim(), subject, html);
            log.info("Đã gửi email kiểm tra SMTP thành công tới {}", toEmail);
        } catch (Exception ex) {
            log.error("Gửi email kiểm tra SMTP thất bại tới {}: {}", toEmail, ex.getMessage());
            throw new BadRequestException("Gửi email thất bại: " + ex.getMessage());
        }
    }

    @Override
    public void sendRegistrationOtp(String toEmail, String otpCode, int expiryMinutes) {
        SmtpSettingsService.SmtpConfig config = smtpSettingsService.getRawConfig();
        if (!config.isReady()) {
            throw new BadRequestException(
                    "Hệ thống chưa bật hoặc chưa cấu hình SMTP Gmail để gửi mã OTP. Vui lòng liên hệ Quản trị viên thiết lập tại mục Cài đặt SMTP.");
        }
        String subject = String.format("[Sân Nhà] Mã OTP xác thực tài khoản: %s", otpCode);
        String spacedOtp = String.join(" ", otpCode.split(""));
        String html = wrapHtml(
                "Xác thực địa chỉ Gmail của bạn",
                "#0e8a4a",
                String.format("""
                        <p>Xin chào,</p>
                        <p>Bạn vừa yêu cầu tạo tài khoản trên hệ thống đặt sân bóng <strong>Sân Nhà</strong>. Vui lòng nhập mã OTP 6 chữ số dưới đây để xác thực email:</p>
                        <div style="margin:20px 0;padding:18px;background:#f0fdf4;border:2px dashed #16a34a;border-radius:14px;text-align:center;">
                          <div style="font-size:32px;font-weight:900;letter-spacing:8px;color:#0e8a4a;font-family:monospace;">%s</div>
                          <div style="margin-top:8px;font-size:12px;color:#475569;">Mã có hiệu lực trong vòng <strong>%d phút</strong></div>
                        </div>
                        <p style="font-size:13px;color:#64748b;">Tuyệt đối không chia sẻ mã này cho bất kỳ ai. Nếu bạn không yêu cầu đăng ký tài khoản, vui lòng bỏ qua email này.</p>
                        """, esc(spacedOtp), expiryMinutes)
        );
        try {
            sendNow(config, toEmail.trim(), subject, html);
            log.info("Đã gửi mã OTP đăng ký tới {}", toEmail);
        } catch (Exception ex) {
            log.error("Không thể gửi mã OTP đăng ký tới {}: {}", toEmail, ex.getMessage());
            throw new BadRequestException("Không thể gửi mã OTP tới email này. Vui lòng kiểm tra lại địa chỉ Gmail hoặc cấu hình SMTP của hệ thống.");
        }
    }

    // ============================ Nội bộ ============================

    private void sendAsyncSafe(String toEmail, String subject, String html, String eventName, Long bookingId) {
        SmtpSettingsService.SmtpConfig config = smtpSettingsService.getRawConfig();
        if (!config.isReady()) {
            log.info("Bỏ qua gửi email '{}' cho đơn #{} vì SMTP chưa bật hoặc chưa cấu hình đủ.", eventName, bookingId);
            return;
        }
        try {
            sendNow(config, toEmail.trim(), subject, html);
            log.info("Đã gửi email '{}' cho đơn #{} tới {}", eventName, bookingId, toEmail);
        } catch (Exception ex) {
            log.error("Lỗi gửi email '{}' cho đơn #{} tới {}: {}", eventName, bookingId, toEmail, ex.getMessage());
        }
    }

    private void sendNow(SmtpSettingsService.SmtpConfig config, String toEmail, String subject, String html) throws Exception {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        mailSender.setHost(config.host());
        mailSender.setPort(config.port());
        mailSender.setUsername(config.username());
        mailSender.setPassword(config.password());
        mailSender.setDefaultEncoding(StandardCharsets.UTF_8.name());

        Properties props = mailSender.getJavaMailProperties();
        props.put("mail.transport.protocol", "smtp");
        props.put("mail.smtp.auth", "true");
        props.put("mail.smtp.connectiontimeout", "8000");
        props.put("mail.smtp.timeout", "8000");
        props.put("mail.smtp.writetimeout", "8000");
        if (config.port() == 465) {
            props.put("mail.smtp.ssl.enable", "true");
        } else {
            props.put("mail.smtp.starttls.enable", "true");
            props.put("mail.smtp.starttls.required", "true");
        }

        MimeMessage message = mailSender.createMimeMessage();
        MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
        String fromName = isBlank(config.fromName()) ? "Sân Nhà" : config.fromName();
        helper.setFrom(new InternetAddress(config.username(), fromName, StandardCharsets.UTF_8.name()));
        helper.setTo(toEmail);
        helper.setSubject(subject);
        helper.setText(html, true);
        mailSender.send(message);
    }

    private String bookingDetailsTable(BookingEmailPayload p, boolean includeCustomerContact) {
        String dateStr = p.bookingDate() != null ? p.bookingDate().format(DATE_FMT) : "—";
        String shiftStr = (p.startTime() != null && p.endTime() != null)
                ? p.startTime().format(TIME_FMT) + " – " + p.endTime().format(TIME_FMT)
                : "—";
        StringBuilder rows = new StringBuilder();
        rows.append(row("Mã đơn", "#" + p.bookingId()));
        rows.append(row("Sân bóng", p.fieldName()));
        if (!isBlank(p.fieldAddress())) {
            rows.append(row("Địa chỉ", p.fieldAddress()));
        }
        if (includeCustomerContact) {
            rows.append(row("Người đặt", p.userFullName()));
            if (!isBlank(p.userPhone())) {
                rows.append(row("SĐT người đặt", p.userPhone()));
            }
            if (!isBlank(p.userEmail())) {
                rows.append(row("Email người đặt", p.userEmail()));
            }
        }
        rows.append(row("Ngày thi đấu", dateStr));
        rows.append(row("Ca giờ", shiftStr));
        rows.append(row("Tổng tiền sân", formatVnd(p.totalPrice())));
        if (p.depositAmount() != null) {
            rows.append(row("Tiền đặt cọc", formatVnd(p.depositAmount())));
        }
        if (!isBlank(p.transferContent())) {
            rows.append(row("Nội dung chuyển khoản", p.transferContent()));
        }
        return "<table style=\"width:100%;border-collapse:collapse;margin-top:12px;font-size:14px;\">" + rows + "</table>";
    }

    private String row(String label, String value) {
        return String.format(
                "<tr><td style=\"padding:8px 12px;border:1px solid #e2e8f0;background:#f8fafc;color:#475569;font-weight:600;width:40%%;\">%s</td>"
                        + "<td style=\"padding:8px 12px;border:1px solid #e2e8f0;color:#0f172a;font-weight:700;\">%s</td></tr>",
                esc(label), esc(value)
        );
    }

    private String wrapHtml(String title, String headerColor, String bodyContent) {
        return String.format("""
                <!DOCTYPE html>
                <html lang="vi">
                <body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
                  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
                    <div style="background:%s;padding:20px 24px;color:#ffffff;">
                      <div style="font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;opacity:0.9;">SÂN NHÀ · FOOTBALL BOOKING</div>
                      <h2 style="margin:6px 0 0;font-size:20px;line-height:1.3;">%s</h2>
                    </div>
                    <div style="padding:24px;font-size:14px;line-height:1.6;">
                      %s
                    </div>
                    <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;text-align:center;">
                      Email tự động từ hệ thống đặt sân bóng đá Sân Nhà. Vui lòng không trả lời trực tiếp email này.
                    </div>
                  </div>
                </body>
                </html>
                """, headerColor, esc(title), bodyContent);
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) {
            return "—";
        }
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.forLanguageTag("vi-VN"));
        return nf.format(amount) + " ₫";
    }

    private String esc(String s) {
        return HtmlUtils.htmlEscape(s == null ? "" : s);
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
