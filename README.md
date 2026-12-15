# Sân Nhà – Hệ thống quản lý đặt lịch sân bóng đá

Bài tập lớn học phần **Thực tập cơ sở ngành Công nghệ phần mềm** – Lớp `20261IT6040001` – **Nhóm 7**
Trường Công nghệ Thông tin và Truyền thông, Đại học Công nghiệp Hà Nội.
Giảng viên hướng dẫn: Nguyễn Xuân Hoàng.

Nền tảng web trung gian kết nối người chơi bóng đá phong trào với các chủ sân: tra cứu sân,
xem lịch trống theo ca, đặt sân trực tuyến, chủ sân duyệt đơn, quản trị viên giám sát toàn hệ thống.

| Thành viên | Mã SV | Vai trò |
|---|---|---|
| Lê Đức Hoàng | 2024606110 | Nhóm trưởng, thư ký, xây dựng Backend |
| Vi Đức Hùng | 2024605681 | Cơ sở dữ liệu, kiểm thử, báo cáo |
| Đỗ Hoàng Linh | 2024606897 | Backend, kiểm thử, báo cáo |
| Nguyễn Minh Quân | 2024604268 | Frontend, kiểm thử |
| Nguyễn Anh Vũ | 2024608012 | Frontend, kiểm thử |

---

## 1. Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| Frontend | React 18 + Vite 5 (JavaScript/JSX), React Router 6, TanStack Query 5, Axios, Tailwind CSS 3 |
| Backend | Java 17+, Spring Boot 3.3.5, Spring Data JPA (Hibernate 6), Spring Security + JWT, Maven |
| Cơ sở dữ liệu | MySQL 8.0 (InnoDB) – H2 in-memory khi chạy kiểm thử |
| Tài liệu API | springdoc-openapi (Swagger UI) |
| Kiểm thử | JUnit 5, Mockito, AssertJ, Spring Boot Test; Postman cho kiểm thử tích hợp |

**Vì sao chọn stack này:** nghiệp vụ lõi của đề tài là chống đặt trùng khi nhiều người bấm đặt
cùng lúc. Spring Data JPA cung cấp sẵn `@Transactional` và `@Lock(LockModeType.PESSIMISTIC_WRITE)`
để tuần tự hóa các yêu cầu trên cùng một sân, còn MySQL InnoDB hỗ trợ khóa dòng và ràng buộc
UNIQUE nhiều cột làm chốt chặn cuối. React + Vite được chọn cho Frontend vì lưới ca đặt sân cần
đổi trạng thái tức thì mà không tải lại trang.

## 2. Cấu trúc thư mục

```
TTCSN/
├── Backend/                                  # Spring Boot REST API
│   ├── src/main/java/com/example/footballbooking/
│   │   ├── config/        # SecurityConfig, DataSeeder, OpenApiConfig
│   │   ├── controller/    # REST API: Auth, Field, Booking, Review, Owner*, Admin
│   │   ├── service/       # Giao diện nghiệp vụ + impl/
│   │   ├── repository/    # Spring Data JPA repository
│   │   ├── entity/        # User, Field, FieldType, Booking, BookingSlot, Review, Payment
│   │   ├── dto/           # Request/Response record
│   │   ├── enums/         # Role, BookingStatus, ActiveStatus, PaymentStatus
│   │   ├── exception/     # Exception nghiệp vụ + GlobalExceptionHandler
│   │   └── security/      # JwtAuthenticationFilter, CustomUserDetails, SecurityUtils
│   ├── src/main/resources/application.yml, application-dev.yml
│   ├── src/test/java/...                     # 28 ca kiểm thử JUnit 5
│   └── pom.xml
└── Frontend/                                 # React 18 + Vite 5
    ├── src/pages/         # HomePage, FieldsPage, FieldDetailPage, MyBookingsPage,
    │                      # OwnerPage, OwnerFieldsPage, OwnerBookingsPage, AdminPage, ...
    ├── src/components/    # SiteLayout, FieldCard, Footer, ...
    ├── src/hooks/         # useApi (TanStack Query)
    ├── src/services/      # Lớp gọi API bằng Axios
    └── package.json
```

## 3. Vai trò và phân quyền

Hệ thống có **4 tác nhân**, trong đó 3 vai trò được lưu trong `enums/Role.java`:

| Tác nhân | Quyền chính |
|---|---|
| Khách vãng lai (chưa đăng nhập) | Xem trang chủ, tra cứu sân, xem chi tiết sân và đánh giá, đăng ký, đăng nhập |
| `USER` | Đặt sân theo ca, xem và hủy lượt đặt của mình, đánh giá sân đã sử dụng, quản lý hồ sơ |
| `OWNER` | Quản lý sân của chính mình (thêm/sửa/xóa, tạm ngừng), duyệt hoặc từ chối lượt đặt, xem đánh giá |
| `ADMIN` | Quản lý người dùng và chủ sân (khóa/mở), đổi trạng thái sân, xem thống kê toàn hệ thống |

Xác thực bằng **JWT bearer token** (`JwtAuthenticationFilter`). Phân quyền khai báo tại
`SecurityConfig`: `/api/owner/**` yêu cầu `ROLE_OWNER`, `/api/admin/**` yêu cầu `ROLE_ADMIN`.
Ngoài vai trò, các API còn **kiểm tra quyền sở hữu**: người dùng chỉ hủy được lượt đặt của chính
mình, chủ sân chỉ thao tác được trên sân của mình (chống lỗi IDOR).

## 4. Quy ước API

- Tiền tố `/api`, dữ liệu trao đổi dạng JSON.
- Lỗi được `GlobalExceptionHandler` chuẩn hóa về một khuôn dạng thống nhất.
- Mã trạng thái: `400` dữ liệu không hợp lệ, `401` chưa đăng nhập, `403` không đủ quyền hoặc
  không phải chủ sở hữu, `404` không tìm thấy, `409` trùng khung giờ.
- Danh sách sân hỗ trợ tìm kiếm động và phân trang: `?keyword=&fieldTypeId=&minPrice=&maxPrice=&page=&size=`.
- Tài liệu API tự sinh: `http://localhost:8080/swagger-ui.html`.

## 5. Ca thi đấu và cách tính giá

Một ngày được chia thành **9 ca cố định, mỗi ca 90 phút**, từ 06:00 đến 23:00:

| Ca | Khung giờ | Ca | Khung giờ | Ca | Khung giờ |
|---|---|---|---|---|---|
| Ca 1 | 06:00 – 07:30 | Ca 4 | 14:00 – 15:30 | Ca 7 | 18:30 – 20:00 |
| Ca 2 | 07:30 – 09:00 | Ca 5 | 15:30 – 17:00 | Ca 8 | 20:00 – 21:30 |
| Ca 3 | 09:00 – 10:30 | Ca 6 | 17:00 – 18:30 | Ca 9 | 21:30 – 23:00 |

Tổng tiền **luôn được tính ở phía server** (`BookingServiceImpl.calculateTotalPrice`), không tin
giá do client gửi lên. Khung **giờ vàng 17:00 – 21:30** tăng +20% (tức `× 1,2`) so với
giá niêm yết của sân; ngoài khung này tính theo giá gốc. Ví dụ trên sân 300.000đ/giờ: Ca 4 + Ca 5
(14:00 – 17:00) = 3 giờ × 300.000 = **900.000đ**; Ca 6 (17:00 – 18:30) = 1,5 giờ × 360.000 = **540.000đ**.

## 6. Chống đặt trùng – thiết kế cốt lõi

Hệ thống dùng **ba lớp phòng thủ** xếp chồng, cài đặt tại `BookingServiceImpl.create()`:

**Lớp 1 – Kiểm tra nghiệp vụ.** `bookingRepository.existsOverlappingBooking(...)` phát hiện sớm
các lượt đặt đang hoạt động (`PENDING` / `CONFIRMED` / `COMPLETED`) chồng lấn thời gian và trả về
`409 Conflict`. Lớp này chặn phần lớn trường hợp thông thường.

**Lớp 2 – Khóa bi quan.** `FieldRepository.findByIdForUpdate()` khai báo
`@Lock(LockModeType.PESSIMISTIC_WRITE)`, sinh ra câu lệnh `SELECT ... FOR UPDATE` trên dòng sân.
Mọi yêu cầu đặt **cùng một sân** bị tuần tự hóa, trong khi các sân khác vẫn xử lý song song.
Nhờ đó hai người bấm đặt cùng lúc không thể cùng vượt qua bước kiểm tra ở Lớp 1.

**Lớp 3 – Ràng buộc cơ sở dữ liệu (chốt chặn cuối).** Mỗi lượt đặt sinh ra các dòng trong bảng
`booking_slots` theo từng khung 1 tiếng (18:00 – 20:00 → hai dòng 18:00 và 19:00). Bảng này có

```sql
UNIQUE (field_id, booking_date, slot_hour, active_key)
```

nên cơ sở dữ liệu **không thể** chứa hai ô đang giữ chỗ cho cùng một (sân, ngày, giờ) — kể cả khi
hai lớp trên bị vượt qua. Cột `active_key` mang giá trị `1` khi ô đang giữ chỗ và được đặt về
`NULL` khi lượt đặt bị hủy hoặc từ chối; vì SQL coi các giá trị `NULL` là khác nhau nên các ô đã
hủy **không chặn** người khác đặt lại đúng khung giờ đó. Cách làm này tránh phải xử lý so trùng
khoảng thời gian phức tạp (MySQL không có exclusion constraint) và vẫn còn hiệu lực nếu sau này
tách `booking-service` thành dịch vụ riêng, khi không còn transaction và khóa dùng chung.

Kết quả kiểm thử tải: gửi đồng thời **20 yêu cầu** đặt cùng một khung giờ → đúng **1** đơn thành
công, 19 đơn còn lại nhận `409 Conflict`.

## 7. Cài đặt và chạy

### 7.1. Yêu cầu môi trường

| Thành phần | Phiên bản tối thiểu | Ghi chú |
|---|---|---|
| JDK | 17 (đã kiểm chứng trên 21) | `java -version` |
| Apache Maven | 3.9+ | Repo chưa kèm Maven Wrapper, cần cài Maven sẵn |
| MySQL | 8.0 | Chạy ở cổng 3306 |
| Node.js | 20+ | Kèm npm 10+ |
| Git | bất kỳ | |

### 7.2. Tải mã nguồn

```bash
git clone https://github.com/Boyngoc/TTCSN.git
cd TTCSN
```

### 7.3. Chuẩn bị cơ sở dữ liệu

```sql
CREATE DATABASE football_booking CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Không cần chạy script tạo bảng: Hibernate được cấu hình `ddl-auto: update` nên tự sinh lược đồ từ
các lớp thực thể khi khởi động. Lớp `DataSeeder` tự nạp **3 loại sân** (sân 5 / 7 / 11) và **3 tài
khoản demo**; riêng **danh sách sân phải import thủ công** theo mục 7.5 bên dưới.

### 7.4. Cấu hình Backend

```bash
cd Backend
cp .env.example .env
```

Sửa `.env` cho khớp máy của bạn:

```properties
DB_HOST=localhost
DB_PORT=3306
DB_NAME=football_booking
DB_USERNAME=root
DB_PASSWORD=<mật khẩu MySQL của bạn>
SERVER_PORT=8080
SPRING_PROFILES_ACTIVE=dev
```

### 7.5. Chạy Backend

```bash
cd Backend
mvn spring-boot:run
```

API chạy tại `http://localhost:8080`, kiểm tra nhanh bằng `http://localhost:8080/api/health`,
tài liệu API tại `http://localhost:8080/swagger-ui.html`.

### 7.5b. Nạp dữ liệu sân bóng (bắt buộc, làm SAU khi Backend đã chạy lần đầu)

Kho mã nguồn kèm sẵn dữ liệu **161 sân bóng thực tế tại Hà Nội** cùng 161 tài khoản chủ sân tương
ứng. Script này **đọc bảng `field_types`** do `DataSeeder` tạo lúc ứng dụng khởi động, nên bắt buộc
phải chạy Backend ít nhất một lần trước, rồi mới import:

```bash
mysql -u root -p football_booking < Backend/docs/import_scanned_fields.sql
```

Tuỳ chọn, nạp thêm 2 lượt đặt đã hoàn thành kèm đánh giá mẫu để xem được màn hình đánh giá:

```bash
mysql -u root -p football_booking < Backend/docs/seed_reviews.sql
```

Kiểm tra lại bằng `SELECT COUNT(*) FROM fields;` — kết quả đúng là **161**.

### 7.6. Chạy Frontend

Mở cửa sổ dòng lệnh thứ hai:

```bash
cd Frontend
npm install
npm run dev
```

Giao diện chạy tại `http://localhost:5173`. Vite đã cấu hình proxy `/api` sang `http://localhost:8080`
nên không cần sửa CORS phía Backend khi phát triển.

### 7.7. Tài khoản dùng thử

Do API đăng ký chỉ tạo được tài khoản `USER`, `DataSeeder` tạo sẵn 3 tài khoản để thử đủ 3 vai trò:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| ADMIN | `admin@footballbooking.com` | `Admin@123` |
| OWNER | `owner@footballbooking.com` | `Owner@123` |
| USER | `user@footballbooking.com` | `User@123` |

> Đây là tài khoản demo cho môi trường phát triển. Phải đổi mật khẩu trước khi triển khai thật.

### 7.8. Cách nhanh nhất: chạy toàn bộ bằng Docker

Nếu máy đã cài Docker Desktop, không cần cài JDK, Maven, MySQL hay Node.js:

```bash
docker compose up -d --build
```

Lệnh này dựng 3 container (`qlsb-mysql`, `qlsb-backend`, `qlsb-frontend`):

| Dịch vụ | Địa chỉ |
|---|---|
| Giao diện web | `http://localhost:3000` |
| API | `http://localhost:8080/api/health` |
| Swagger UI | `http://localhost:8080/swagger-ui.html` |

Sau khi 3 container đã lên, nạp dữ liệu 161 sân (xem lý do ở mục 7.5b):

```bash
docker compose exec -T mysql mysql -uroot -p1801 football_booking < Backend/docs/import_scanned_fields.sql
docker compose exec -T mysql mysql -uroot -p1801 football_booking < Backend/docs/seed_reviews.sql
```

Nếu cổng 8080 hoặc 3000 đã bị chiếm, đổi bằng biến môi trường:
`BACKEND_PORT=18080 FRONTEND_PORT=13000 docker compose up -d --build`.

MySQL không ánh xạ cổng ra máy thật để không đụng MySQL cài sẵn; bỏ comment phần `ports` trong
`docker-compose.yml` nếu cần nối bằng DBeaver/Workbench. Xem nhật ký bằng
`docker compose logs -f backend`, dừng bằng `docker compose down`, xóa luôn dữ liệu bằng
`docker compose down -v`.

### 7.9. Xử lý sự cố thường gặp

**`The JAVA_HOME environment variable is not defined correctly`**

Lệnh `mvn` trên Windows (`mvn.cmd`) bắt buộc phải có biến `JAVA_HOME` trỏ đúng thư mục JDK. Lỗi
này xảy ra khi biến chưa được đặt, hoặc trỏ tới một phiên bản JDK đã gỡ. Đặt tạm cho cửa sổ
dòng lệnh hiện tại:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21.0.11'
```

```bash
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk    # Linux / macOS
```

Đặt vĩnh viễn trên Windows (thay đường dẫn cho khớp máy của bạn):

```powershell
[Environment]::SetEnvironmentVariable('JAVA_HOME','C:\Program Files\Java\jdk-21.0.11','User')
```

Kiểm tra lại bằng `mvn -v`, dòng `Java version` phải hiện 17 trở lên.

**`Bind for 0.0.0.0:8080 failed: port is already allocated`**

Cổng đã bị ứng dụng khác chiếm. Đổi cổng khi triển khai bằng Docker:

```bash
BACKEND_PORT=18080 FRONTEND_PORT=13000 docker compose up -d --build
```

Khi chạy thủ công thì đổi `SERVER_PORT` trong tệp `.env`.

**Trang danh sách sân trống, không có sân nào**

Chưa nạp dữ liệu sân. Xem mục 7.5b — phải chạy Backend một lần trước rồi mới import
`Backend/docs/import_scanned_fields.sql`.

**`sh: vite: not found` khi build Docker**

Do thiếu tệp `.dockerignore` nên `node_modules` của máy thật bị copy đè vào image. Repo đã kèm sẵn
`Frontend/.dockerignore`; nếu vẫn lỗi thì xóa cache bằng `docker compose build --no-cache frontend`.

## 8. Kiểm thử

```bash
cd Backend
mvn clean test
```

Toàn bộ **28 ca kiểm thử** chạy trên H2 in-memory, không cần MySQL:

| Lớp kiểm thử | Số ca | Nội dung |
|---|---:|---|
| `BookingServiceImplTest` | 13 | Tính tiền theo ca, giờ vàng, chặn giờ không hợp lệ, sân ngừng hoạt động, trùng khung giờ (409), hủy đơn của người khác (403), chuyển trạng thái thanh toán |
| `AuthServiceImplTest` | 4 | Đăng ký, mã hóa mật khẩu, đăng nhập |
| `FieldServiceImplTest` | 3 | Quyền quản lý sân của chủ sân |
| `AuthApiIntegrationTest` | 4 | Kiểm thử tích hợp luồng xác thực |
| `GlobalExceptionHandlerIntegrationTest` | 2 | Ánh xạ ngoại lệ sang mã HTTP |
| `HealthControllerTest` | 1 | API kiểm tra tình trạng dịch vụ |
| `FootballBookingApplicationTests` | 1 | Nạp được Spring context |

Ngoài ra nhóm dùng **Postman** kiểm thử tích hợp API thực tế (đăng ký, đăng nhập và lưu token,
chặn truy cập trái phép 403, bắt lỗi dữ liệu 400) và kịch bản **tải đồng thời 20 yêu cầu** để
kiểm chứng cơ chế chống đặt trùng ở mục 6.

## 9. Giới hạn của phiên bản hiện tại

- Chưa tích hợp cổng thanh toán trực tuyến; bảng `payments` mới ghi nhận trạng thái thanh toán.
- Chưa có refresh token; JWT chỉ lưu trong bộ nhớ tab trình duyệt nên tải lại trang phải đăng nhập lại.
- Chưa gửi email / SMS thông báo và chưa có ứng dụng di động.
