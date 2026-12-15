# Gói bàn giao phần báo cáo — gửi Đỗ Hoàng Linh

> Hoàng đã xong toàn bộ phần **chương trình**. File này chứa các đoạn văn bản đã viết sẵn,
> Linh chỉ việc **dán vào quyển báo cáo** và chỉnh lại định dạng cho khớp font/style của quyển.
> Phần nào Hoàng đã xử lý trong mã nguồn thì ghi rõ ở cột "Trạng thái".

## A. Việc Hoàng ĐÃ LÀM XONG trong mã nguồn (Linh không phải làm gì)

| Việc thầy yêu cầu | Trạng thái |
|---|---|
| Sửa README gốc (đang mô tả NestJS/Prisma) | ✅ Đã viết lại `README.md` theo đúng Spring Boot |
| Sửa Ca 1 mục 3.4.2 cho khớp ca 90 phút | ✅ Đã sửa `BookingServiceImplTest.java` thành Ca 4 + Ca 5 (14:00–17:00) |
| Chạy lại `mvn test` | ✅ 28/28 ca PASS |
| Chưa có bản deploy | ✅ Đã thêm `docker-compose.yml` + 2 `Dockerfile` + `nginx.conf` |
| Nội dung mục cài đặt | ✅ Có sẵn ở mục C dưới đây |
| Giải thích `booking_slots` | ✅ Có sẵn ở mục B dưới đây |

---

## B. Dán vào MỤC 3.2.3 — giải thích bảng `booking_slots`

> Thầy ghi: *"chưa giải thích vai trò bảng booking_slots"*. Đây là điểm mạnh nhất của nhóm mà
> quyển báo cáo lại bỏ sót. Dán đoạn dưới vào cuối mục 3.2.3, ngay trước Bảng 3.6.

Hệ thống chống đặt trùng bằng **ba lớp phòng thủ xếp chồng**, trong đó bảng `booking_slots`
đóng vai trò chốt chặn cuối cùng:

**Lớp 1 — Kiểm tra nghiệp vụ.** Phương thức `existsOverlappingBooking(...)` của
`BookingRepository` phát hiện sớm các lượt đặt đang hoạt động (PENDING / CONFIRMED / COMPLETED)
bị chồng lấn thời gian và trả về mã lỗi 409 Conflict. Lớp này xử lý phần lớn trường hợp thông thường.

**Lớp 2 — Khóa bi quan.** Phương thức `FieldRepository.findByIdForUpdate()` được chú thích
`@Lock(LockModeType.PESSIMISTIC_WRITE)`, sinh ra câu lệnh `SELECT ... FOR UPDATE` khóa dòng sân
trong cơ sở dữ liệu. Nhờ đó mọi yêu cầu đặt **cùng một sân** bị tuần tự hóa, trong khi các sân khác
vẫn được xử lý song song. Hai người bấm "Đặt sân" cùng một thời điểm sẽ không thể cùng lúc vượt
qua bước kiểm tra ở Lớp 1.

**Lớp 3 — Ràng buộc cơ sở dữ liệu, vai trò của bảng `booking_slots`.** Mỗi lượt đặt sân, ngoài
bản ghi trong bảng `bookings`, còn sinh ra các dòng tương ứng trong bảng `booking_slots` theo từng
khung một tiếng. Ví dụ lượt đặt từ 18:00 đến 20:00 sẽ sinh ra hai dòng, ứng với khung 18:00 và
khung 19:00. Bảng này khai báo ràng buộc duy nhất:

    UNIQUE (field_id, booking_date, slot_hour, active_key)

Ràng buộc trên khiến cơ sở dữ liệu **không thể** tồn tại hai ô cùng giữ chỗ cho một bộ ba
(sân, ngày, giờ) — kể cả trong tình huống hai lớp phía trên bị vượt qua do lỗi lập trình hoặc do
hệ thống được triển khai thành nhiều tiến trình. Cột `active_key` mang giá trị 1 khi ô đang giữ chỗ
và được đặt về NULL khi lượt đặt bị hủy hoặc bị từ chối. Do chuẩn SQL quy ước các giá trị NULL là
khác nhau, các ô đã hủy **không chặn** người dùng khác đặt lại đúng khung giờ đó, đồng thời tại mỗi
thời điểm chỉ tồn tại duy nhất một ô đang hoạt động cho mỗi bộ ba nói trên.

Cách thiết kế này được nhóm lựa chọn vì hai lý do. Thứ nhất, nó tránh phải tự cài đặt thuật toán
so trùng khoảng thời gian phức tạp ở tầng ứng dụng, do MySQL không hỗ trợ ràng buộc loại trừ
(exclusion constraint) như một số hệ quản trị khác. Thứ hai, ràng buộc nằm ở tầng cơ sở dữ liệu nên
vẫn còn hiệu lực khi hệ thống được tách thành các dịch vụ độc lập trong tương lai, lúc không còn
transaction và khóa dùng chung giữa các tiến trình.

Bảng `booking_slots` chính là bảng **GiuChoKhungGio** đã được đặc tả chi tiết tại Bảng 2.9,
mục 2.4.2. Kết quả kiểm thử tải đồng thời 20 yêu cầu ở mục 3.4.4 (Hình 3.13) là minh chứng thực
nghiệm cho hiệu quả của cơ chế ba lớp này: chỉ duy nhất một yêu cầu tạo đơn thành công, 19 yêu cầu
còn lại đều nhận mã lỗi 409 Conflict.

---

## C. Dán vào CUỐI CHƯƠNG 3 — mục cài đặt, chạy chương trình

> Thầy ghi: *"Thêm mục cài đặt: link GitHub, JDK, MySQL, cấu hình, lệnh chạy Backend/Frontend"*.
> Đánh số mục này là **3.5. Hướng dẫn cài đặt và vận hành hệ thống**, đặt sau mục 3.4.

### 3.5.1. Mã nguồn và yêu cầu môi trường

Toàn bộ mã nguồn của hệ thống được quản lý bằng Git và công khai tại địa chỉ:
**https://github.com/Boyngoc/TTCSN**

| Thành phần | Phiên bản tối thiểu | Ghi chú |
|---|---|---|
| JDK (Java Development Kit) | 17 trở lên | Nhóm kiểm chứng trên JDK 21 |
| Apache Maven | 3.9 trở lên | Dùng để biên dịch và chạy kiểm thử Backend |
| MySQL Server | 8.0 | Chạy tại cổng mặc định 3306 |
| Node.js | 20 trở lên | Kèm theo npm 10 trở lên |
| Git | Bản bất kỳ | Dùng để tải mã nguồn |

*(Bảng 3.13: Yêu cầu môi trường cài đặt hệ thống)*

### 3.5.2. Các bước cài đặt

**Bước 1 — Tải mã nguồn về máy:**

    git clone https://github.com/Boyngoc/TTCSN.git
    cd TTCSN

**Bước 2 — Tạo cơ sở dữ liệu.** Đăng nhập MySQL và chạy câu lệnh:

    CREATE DATABASE football_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

Nhóm không cần viết script tạo bảng thủ công: Hibernate được cấu hình `ddl-auto: update` nên tự
sinh lược đồ từ các lớp thực thể khi ứng dụng khởi động, đồng thời lớp `DataSeeder` tự động nạp
ba loại sân (sân 5, sân 7, sân 11 người) và ba tài khoản thử nghiệm ngay ở lần chạy đầu tiên.

**Bước 3 — Cấu hình kết nối Backend.** Sao chép tệp mẫu rồi sửa lại thông tin cho khớp máy cài đặt:

    cd Backend
    cp .env.example .env

Nội dung tệp `.env` cần chỉnh:

    DB_HOST=localhost
    DB_PORT=3306
    DB_NAME=football_booking
    DB_USERNAME=root
    DB_PASSWORD=<mật khẩu MySQL của máy cài đặt>
    SERVER_PORT=8080
    SPRING_PROFILES_ACTIVE=dev

Hệ thống tuân thủ nguyên tắc không ghi cứng thông tin nhạy cảm trong mã nguồn: toàn bộ thông số
kết nối cơ sở dữ liệu đều được đọc từ biến môi trường, tệp `.env` đã được khai báo trong `.gitignore`
nên không bị đẩy lên kho mã nguồn.

**Bước 4 — Khởi chạy Backend:**

    cd Backend
    mvn spring-boot:run

Sau khi khởi động thành công, dịch vụ API hoạt động tại `http://localhost:8080`. Có thể kiểm tra
nhanh tình trạng dịch vụ qua `http://localhost:8080/api/health` và tra cứu toàn bộ tài liệu API tự
sinh tại `http://localhost:8080/swagger-ui.html`.

**Bước 4b — Nạp dữ liệu sân bóng.** Kho mã nguồn kèm sẵn dữ liệu 161 sân bóng thực tế trên
địa bàn Hà Nội cùng 161 tài khoản chủ sân tương ứng. Do script này tham chiếu tới bảng `field_types`
do `DataSeeder` sinh ra, bước này phải thực hiện **sau khi Backend đã khởi động thành công ít nhất
một lần**:

    mysql -u root -p football_booking < Backend/docs/import_scanned_fields.sql
    mysql -u root -p football_booking < Backend/docs/seed_reviews.sql

Script thứ hai nạp thêm hai lượt đặt đã hoàn thành kèm đánh giá mẫu, phục vụ minh họa màn hình
đánh giá sân. Nhóm đã kiểm chứng sau khi import: `SELECT COUNT(*) FROM fields;` trả về 161.

**Bước 5 — Khởi chạy Frontend.** Mở một cửa sổ dòng lệnh thứ hai:

    cd Frontend
    npm install
    npm run dev

Giao diện web hoạt động tại `http://localhost:5173`. Công cụ Vite đã được cấu hình sẵn cơ chế
proxy chuyển tiếp mọi yêu cầu `/api` sang Backend ở cổng 8080, do đó không cần chỉnh lại cấu hình
CORS trong quá trình phát triển.

### 3.5.3. Tài khoản dùng thử

Do API đăng ký công khai chỉ tạo được tài khoản vai trò USER, lớp `DataSeeder` khởi tạo sẵn ba tài
khoản để kiểm thử đầy đủ ba vai trò của hệ thống:

| Vai trò | Email đăng nhập | Mật khẩu |
|---|---|---|
| Quản trị viên (ADMIN) | admin@footballbooking.com | Admin@123 |
| Chủ sân (OWNER) | owner@footballbooking.com | Owner@123 |
| Người dùng (USER) | user@footballbooking.com | User@123 |

*(Bảng 3.14: Danh sách tài khoản dùng thử của hệ thống)*

Đây là các tài khoản phục vụ môi trường phát triển và chấm điểm; khi triển khai thực tế bắt buộc
phải đổi mật khẩu.

### 3.5.4. Triển khai bằng Docker

Ngoài cách cài đặt thủ công, nhóm đã đóng gói hệ thống bằng Docker để có thể triển khai toàn bộ
chỉ bằng một câu lệnh duy nhất, không cần cài sẵn JDK, Maven, MySQL hay Node.js trên máy đích:

    docker compose up -d --build

Câu lệnh này dựng ba container: `qlsb-mysql` (cơ sở dữ liệu), `qlsb-backend` (dịch vụ API được
biên dịch qua hai giai đoạn Maven và JRE) và `qlsb-frontend` (bản dựng tĩnh của React được phục vụ
bởi Nginx, đồng thời chuyển tiếp `/api` sang Backend).

| Dịch vụ | Địa chỉ truy cập |
|---|---|
| Giao diện web | http://localhost:3000 |
| Dịch vụ API | http://localhost:8080/api/health |
| Tài liệu API (Swagger UI) | http://localhost:8080/swagger-ui.html |

*(Bảng 3.15: Các điểm truy cập sau khi triển khai bằng Docker)*

Sau khi ba container đã hoạt động, nạp dữ liệu sân bóng theo Bước 4b bằng lệnh:

    docker compose exec -T mysql mysql -uroot -p1801 football_booking < Backend/docs/import_scanned_fields.sql

Trường hợp cổng 8080 hoặc 3000 trên máy đã bị chiếm bởi ứng dụng khác, có thể đổi cổng khi triển khai:

    BACKEND_PORT=18080 FRONTEND_PORT=13000 docker compose up -d --build

---

## D. Sửa Hình 3.7 và đoạn văn ngay trên nó (mục 3.4.2)

Hoàng đã sửa test và chạy lại, kết quả: **Tests run: 28, Failures: 0, Errors: 0, Skipped: 0**.

**Thay đoạn mô tả Ca 1 hiện tại bằng đoạn này:**

- **Ca 1: Kiểm tra tính tiền tự động khi đặt sân hợp lệ**
  - Dữ liệu giả lập: sân có giá thuê 300.000đ/giờ, người dùng đặt hai ca liền kề ngoài khung giờ
    vàng là Ca 4 (14:00 – 15:30) và Ca 5 (15:30 – 17:00), tổng cộng 3 giờ.
  - Kết quả: Backend tự tính ra số tiền 300.000 × 3 = 900.000đ, tạo đơn với trạng thái ban đầu là
    PENDING và gọi hàm lưu thông tin thanh toán. Một ca kiểm thử riêng cho khung giờ vàng kiểm tra
    Ca 6 (17:00 – 18:30), tăng +20% giá gốc (300.000 × 1,2 = 360.000đ/giờ) cho 1,5 giờ, cho kết quả 540.000đ.

**Thay đoạn ghi "23/23 ca" bằng:**

Khi nhóm chạy kiểm thử bằng lệnh `mvn clean test`, toàn bộ **28/28 ca kiểm thử** đều chạy thành
công, không có ca nào thất bại hoặc bị bỏ qua, bao gồm 13 ca trong `BookingServiceImplTest`,
4 ca trong `AuthServiceImplTest`, 3 ca trong `FieldServiceImplTest`, 4 ca trong
`AuthApiIntegrationTest`, 2 ca trong `GlobalExceptionHandlerIntegrationTest`, 1 ca trong
`HealthControllerTest` và 1 ca trong `FootballBookingApplicationTests`.

> **Ảnh Hình 3.7 mới:** Hoàng gửi riêng. Nếu cần tự chụp lại, chạy trong thư mục `Backend`:
> `mvn clean test` rồi chụp phần `Tests run: 28, Failures: 0, Errors: 0, Skipped: 0` và `BUILD SUCCESS`.

### 3.5.5. Xử lý một số sự cố thường gặp khi cài đặt

Trong quá trình triển khai trên nhiều máy khác nhau, nhóm ghi nhận một số lỗi phổ biến cùng cách
khắc phục như sau:

| Sự cố | Nguyên nhân | Cách khắc phục |
|---|---|---|
| `The JAVA_HOME environment variable is not defined correctly` | Lệnh `mvn.cmd` trên Windows bắt buộc có biến `JAVA_HOME` trỏ đúng thư mục JDK; biến chưa đặt hoặc trỏ tới phiên bản JDK đã gỡ | Đặt lại biến, ví dụ `$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.11'`, sau đó kiểm tra bằng `mvn -v` |
| `Bind for 0.0.0.0:8080 failed: port is already allocated` | Cổng 8080 hoặc 3000 đã bị ứng dụng khác trên máy chiếm | Triển khai với cổng khác: `BACKEND_PORT=18080 FRONTEND_PORT=13000 docker compose up -d --build` |
| Trang danh sách sân hiển thị trống | Chưa nạp dữ liệu sân bóng | Thực hiện Bước 4b: import `Backend/docs/import_scanned_fields.sql` sau khi Backend đã khởi động lần đầu |
| `sh: vite: not found` khi build Docker | Thư mục `node_modules` của máy thật bị sao chép đè vào image | Repo đã kèm `.dockerignore`; nếu vẫn lỗi thì xóa cache bằng `docker compose build --no-cache frontend` |

*(Bảng 3.16: Các sự cố thường gặp khi cài đặt hệ thống)*

---

## E. Phần CÒN LẠI của Linh (thuần báo cáo, không đụng mã nguồn)

| # | Việc | Vị trí trong quyển |
|---|---|---|
| 1 | Thêm **bảng phân công** 5 thành viên | Ngay sau Lời nói đầu |
| 2 | Sửa tên học phần thành **"Thực tập cơ sở ngành Công nghệ phần mềm"** | **Cả bìa lẫn Lời nói đầu** (Lời nói đầu đang ghi thừa chữ "chuyên") |
| 3 | Sửa mục 1.3 từ 3 đối tượng thành **4 tác nhân** cho khớp mục 2.1.2 | Mục 1.3 |
| 4 | Thêm bảng so sánh với ứng dụng hiện có (Sporta, Alobo, đặt qua Fanpage) | Mục 1.1 |
| 5 | Thêm **lý do chọn** công nghệ, không chỉ mô tả công nghệ là gì | Mục 1.5.2 |
| 6 | Đặt caption cho 10 bảng đặc tả use case (Bảng 2.2 → 2.11), dồn Bảng 2.2–2.9 cũ xuống 2.12 → 2.19 | Mục 2.3 |
| 7 | Bỏ dấu `)` thừa ở "Bảng 2.8: Đặc tả chi tiết bảng CaiDatHeThong**)**" | Danh mục bảng |
| 8 | Chèn ảnh giao diện UC-05 → UC-10, đánh số lại Hình 3.6 → 3.13 cũ thành 3.13 → 3.20 | Mục 3.1 |
| 9 | Trích dẫn [1]–[13] vào thân bài (hiện liệt kê đủ nhưng **0 lần** xuất hiện trong bài) | Toàn bộ thân bài |
| 10 | **Update Field cả 3 mục lục — LÀM SAU CÙNG** | Mục lục, Danh mục hình, Danh mục bảng |

### Gợi ý chèn trích dẫn cho việc số 9

| Nguồn | Chèn vào mục |
|---|---|
| [1] Spring Boot, [3] Spring Security, [10] RFC 7519 JWT | 3.2.2 (xác thực và phân quyền) |
| [2] Spring Data JPA, [9] MySQL 8.0 | 2.4.2 và 3.2.3 (CSDL, khóa bi quan) |
| [4] React, [5] Vite, [6] Tailwind CSS | 3.1 và 3.3.1 (giao diện) |
| [7] TanStack Query, [8] Axios | 3.3.3 (gọi API) |
| [11] springdoc-openapi | 3.2.6 (sinh tài liệu API) |
| [12] JUnit 5, [13] Postman | 3.4 (kiểm thử) |

### Lưu ý về số liệu phải sửa cho khớp mã nguồn

- Mục lục/thân bài ghi "9 ca 90 phút" là đúng, giữ nguyên. Nhưng nhớ rằng **Backend lưu theo khung
  1 tiếng** (`slot_hour`), còn ca 90 phút là cách Frontend gom nhóm hiển thị — nếu mục nào mô tả
  khác thì sửa lại cho thống nhất.
- Bảng 3.1 ghi màn hình "Lịch đặt của tôi" trỏ tới `BookingsPage.jsx`, nhưng mã nguồn có cả
  `MyBookingsPage.jsx`; tương tự có cả `FieldsPage.jsx` và `FieldListPage.jsx`. Nên đối chiếu lại
  đúng tệp đang được định tuyến, và bổ sung `OwnerFieldsPage.jsx`, `OwnerBookingsPage.jsx` vào bảng.
