# Tổng hợp thay đổi sau buổi báo cáo

Nhánh làm việc: `sua-sau-bao-cao` (tách từ `main` tại `deeb446`).

---

## 1. Danh sách thay đổi theo từng mục

### Mục 2 — Danh sách sinh viên (Import Excel), chặn đăng nhập và trạng thái học tập
- Bỏ hoàn toàn nhánh tự động tạo tài khoản sinh viên khi đăng nhập Google (`NOT_IN_ROSTER`), giữ nguyên cơ chế bootstrap `ADMIN` / `STAFF`. Bỏ ghi đè họ tên từ Google Profile và bỏ suy luận Lớp/Khóa từ MSSV trong `generateAuthResponse`, `getMe`.
- Chặn đăng nhập sinh viên trạng thái Thôi học (`STUDENT_DROPPED`), ẩn toàn bộ phiếu khảo sát với sinh viên Bảo lưu (`DEFERRED`) kèm thông báo `notice`, chặn mở/nộp phiếu ở API (`403`), và loại khỏi danh sách nhắc hạn email.
- Chặn `PUT /api/auth/profile` (`403`) khi vai trò hiệu lực là `STUDENT`, chuyển `ProfileModal.jsx` sang chế độ chỉ xem cho sinh viên và bỏ nút tự sửa thông tin trên `StudentSurveysPage.jsx`.
- Xây dựng module import Excel danh sách sinh viên (file mẫu 2 sheet, preview kiểm tra lỗi & cảnh báo, commit trong 1 `db.transaction`, tìm kiếm & phân trang) và màn hình `GoogleCallbackPage.jsx` hiển thị hướng dẫn liên hệ quản trị viên khi bị từ chối.
- **File chính:** `server/src/models/schema.js`, `server/src/seeders/seedData.js`, `server/src/services/authService.js`, `server/src/services/responseService.js`, `server/src/controllers/responseController.js`, `server/src/services/studentImportService.js`, `server/src/routes/studentRoutes.js`, `server/src/services/userService.js`, `server/src/routes/userRoutes.js`, `server/src/middlewares/errorMiddleware.js`, `client/src/pages/admin/StudentRosterPage.jsx`, `client/src/pages/admin/UserManagementPage.jsx`, `client/src/pages/auth/GoogleCallbackPage.jsx`, `client/src/pages/auth/LoginPage.jsx`, `client/src/pages/student/StudentSurveysPage.jsx`, `client/src/components/common/ProfileModal.jsx`.

### Mục 3 — Thống kê lọc Công khai / Ẩn danh và xuất báo cáo theo bộ lọc
- Thêm bộ lọc `identity` (`ALL` | `PUBLIC` | `ANONYMOUS`) vào `analyticsService.getSurveyAnalytics`, tính lại toàn bộ chỉ số, biểu đồ, câu tự luận và danh sách lượt nộp theo bộ lọc, đồng thời luôn trả `identity_breakdown` (`all`, `public`, `anonymous`).
- Truyền bộ lọc sang xuất báo cáo Excel (2 sheets) và PDF, bổ sung dòng `"Phạm vi dữ liệu"` ở đầu báo cáo và giữ nguyên che danh tính đối với phản hồi ẩn danh.
- Bổ sung bộ lọc URL (`useSearchParams`), dòng so sánh điểm trung bình định dạng dấu phẩy thập phân Việt Nam trên `SurveyAnalyticsPage.jsx`, sửa lỗi class `dlu-royal` làm thanh tiến độ không hiện và sửa đường dẫn export trên `SurveyHistoryPage.jsx`.
- **File chính:** `server/src/services/analyticsService.js`, `server/src/controllers/analyticsController.js`, `server/src/controllers/reportController.js`, `server/src/utils/excelGenerator.js`, `server/src/utils/pdfGenerator.js`, `client/src/pages/analytics/SurveyAnalyticsPage.jsx`, `client/src/pages/analytics/SurveyHistoryPage.jsx`.

### Mục 4 — Nhắc hạn qua email theo mốc
- Chuyển lịch quét tự động sang 15 phút/lần, gửi theo mốc cấu hình (`72,24,3` giờ trước hạn), chỉ gửi mốc nhỏ nhất đã tới hạn để tránh gửi dồn phiếu mở muộn, thử lại tối đa 3 lần khi lỗi (`FAILED`), bỏ cooldown 24 giờ cho quét tự động.
- Bổ sung cấu hình bật/tắt và các mốc nhắc hạn trong `SurveyEditorPage.jsx` kèm xem trước HTML với sinh viên mẫu `"Nguyễn Văn A"`.
- Nâng cấp hộp thoại nhắc hạn trong `SurveyListPage.jsx` (trạng thái lịch tự động, lọc gửi lỗi, xác nhận khi có sinh viên đã nhận email trong 24h, cột `"Nguồn"` hiển thị tự động theo mốc hoặc tên cán bộ gửi thủ công) và bỏ hiển thị cứng nhãn đã gửi trên `StudentSurveysPage.jsx`.
- **File chính:** `server/src/utils/mailTransport.js`, `server/src/services/emailReminderService.js`, `server/src/services/surveyService.js`, `server/src/controllers/reminderController.js`, `server/src/routes/reminderRoutes.js`, `client/src/pages/staff/SurveyEditorPage.jsx`, `client/src/pages/staff/SurveyListPage.jsx`, `client/src/pages/student/StudentSurveysPage.jsx`.

### Mục 5 — Giám sát lỗi chạy ngầm, `/api/health` và cảnh báo dev
- Ghi nhận từng lượt quét vào `job_runs`, lỗi API 5xx / `SCHEDULER` / `MAIL` / `PROCESS` vào `system_errors` (giữ tối đa 500 dòng mỗi bảng).
- Thêm `alertService.js` gửi cảnh báo qua `ALERT_EMAILS` và `ALERT_WEBHOOK_URL` kèm chống spam 30 phút cho cùng một khóa.
- Nâng cấp `GET /api/health` trả `db`, `mail_provider`, `last_reminder_scan`, `scheduler_late` (`503` khi quét thành công gần nhất quá 45 phút) và tạo trang `/admin/system` cho Quản trị viên.
- **File chính:** `server/src/services/alertService.js`, `server/src/routes/systemRoutes.js`, `server/src/middlewares/errorMiddleware.js`, `server/src/server.js`, `client/src/pages/admin/SystemStatusPage.jsx`, `client/src/App.jsx`, `client/src/components/layout/DashboardLayout.jsx`, `client/src/components/common/Navbar.jsx`.

### Mục 6 — Xóa dấu vết AI, xóa emoji và viết lại tài liệu
- Xóa toàn bộ emoji trên mã nguồn frontend, backend, bộ kiểm thử và `README.md`.
- Thay thang Likert mặt cười emoji bằng 5 ô số `1 2 3 4 5` hàng ngang trong `TakeSurveyPage.jsx`, bỏ `Sparkles` và các cụm câu chữ cường điệu, chuẩn hóa log máy chủ và viết lại `README.md`.
- **File chính:** `client/index.html`, `client/src/pages/student/TakeSurveyPage.jsx`, `client/src/pages/student/SurveySuccessPage.jsx`, `client/src/pages/staff/QuestionBuilderPage.jsx`, `client/src/components/charts/LikertBarChart.jsx`, `client/src/components/survey/QRModal.jsx`, `server/src/config/jwt.js`, `server/test/api.test.js`, `README.md`.

### Mục 7 — Giao diện
- Đã giải nén 2 skill thiết kế, tạo `DESIGN.md` và trang xem trước mẫu ở Giai đoạn 1. Sau khi người dùng xem trực tiếp mẫu giao diện mới và xác nhận muốn **giữ nguyên giao diện DLU cũ, chỉ bỏ toàn bộ emoji/icon dư**, các trang giữ nguyên bố cục DLU hiện tại và bổ sung đầy đủ các màn hình nghiệp vụ mới đồng nhất với giao diện đang chạy.

---

## 2. Danh sách API mới và đã thay đổi

| Phương thức | Đường dẫn | Quyền | Tham số / Ghi chú |
|---|---|---|---|
| `POST` | `/api/auth/google-dlu` | Công khai | Chặn email ngoài danh sách (`403`, `NOT_IN_ROSTER`, `contactEmail`) và `DROPPED` (`STUDENT_DROPPED`) |
| `PUT` | `/api/auth/profile` | Đã đăng nhập | Trả `403` nếu vai trò hiệu lực là `STUDENT`; `STAFF`/`ADMIN` chỉ sửa `fullName` |
| `GET` | `/api/responses/student/surveys` | Đã đăng nhập | Trả thêm `notice` khi sinh viên không ở trạng thái `STUDYING` |
| `GET` | `/api/students/import/template` | `ADMIN` | Tải file mẫu `mau_danh_sach_sinh_vien.xlsx` (2 sheet) |
| `POST` | `/api/students/import/preview` | `ADMIN` | Upload multipart `file` (`.xlsx`, <= 5 MB); trả `previewId`, `summary`, `rows` |
| `POST` | `/api/students/import/commit` | `ADMIN` | Body `{ previewId }`; ghi transaction, trả tổng kết |
| `GET` | `/api/students` | `ADMIN` | Query `q`, `class_name`, `academic_year`, `faculty_id`, `enrollment_status`, `page`, `limit` |
| `GET` | `/api/users` | `ADMIN` | Hỗ trợ thêm query `roles=STAFF,ADMIN` |
| `GET` | `/api/users/faculties` | `ADMIN` | Danh sách khoa dùng cho form quản lý tài khoản |
| `PUT` | `/api/users/:id` | `ADMIN` | Nhận thêm `enrollment_status` và đặt `profile_source = 'MANUAL'` |
| `GET` | `/api/analytics/:surveyId` | `STAFF`, `ADMIN` | Query mới `identity` (`ALL`/`PUBLIC`/`ANONYMOUS`); trả thêm `identity_breakdown` |
| `GET` | `/api/reports/:surveyId/excel` | `STAFF`, `ADMIN` | Nhận thêm `identity`, `class_name`, `academic_year`, `date_from`, `date_to` |
| `GET` | `/api/reports/:surveyId/pdf` | `STAFF`, `ADMIN` | Nhận thêm `identity`, `class_name`, `academic_year`, `date_from`, `date_to` |
| `POST`/`PUT` | `/api/surveys`, `/api/surveys/:id` | `STAFF`, `ADMIN` | Nhận thêm `reminder_enabled` (0/1), `reminder_offsets` (1..720h, tối đa 5 mốc) |
| `GET` | `/api/reminders/survey/:surveyId` | `STAFF`, `ADMIN` | Trả thêm `schedule`, `next_run_at`, `recently_reminded_24h_count`, chi tiết lỗi từng SV và `sender_name` |
| `GET` | `/api/reminders/survey/:surveyId/preview` | `STAFF`, `ADMIN` | Trả `{ subject, html }` mẫu với tên `"Nguyễn Văn A"` |
| `GET` | `/api/health` | Công khai | Trả `{ status, db, mail_provider, last_reminder_scan, scheduler_late }` (`200` hoặc `503`) |
| `GET` | `/api/system/status` | `ADMIN` | Trả cấu hình mail, lịch quét, 20 `job_runs` và 50 `system_errors` mới nhất |
| `POST` | `/api/system/test-alert` | `ADMIN` | Gửi thử cảnh báo qua email/webhook |

---

## 3. Migration CSDL đã thêm (`server/src/models/schema.js`)

Sử dụng `ensureColumn` kiểm tra `PRAGMA table_info` trước khi `ALTER TABLE ... ADD COLUMN`:

- Bảng `users`: thêm `enrollment_status TEXT DEFAULT 'STUDYING'`, `imported_at DATETIME`, `profile_source TEXT DEFAULT 'MANUAL'`; tạo index `idx_users_enrollment_status`, `idx_users_class_name`.
- Bảng `surveys`: thêm `reminder_enabled INTEGER DEFAULT 1`, `reminder_offsets TEXT DEFAULT '72,24,3'`.
- Bảng `email_reminders`: thêm `offset_hours INTEGER`, `attempt INTEGER DEFAULT 1`, `sent_by INTEGER REFERENCES users(id) ON DELETE SET NULL`; tạo index `idx_reminders_survey_student_offset`.
- Tạo bảng mới `job_runs` và `system_errors` (tối đa 500 bản ghi mới nhất mỗi bảng).

---

## 4. Biến môi trường mới

### Render (Backend)
- `ADMIN_CONTACT_EMAIL=khaosat@dlu.edu.vn` — email liên hệ quản trị viên hiển thị khi sinh viên chưa có trong danh sách.
- `ALERT_EMAILS=2312741@dlu.edu.vn` — danh sách email nhận cảnh báo khi quét nhắc hạn lỗi hoặc API gặp lỗi 5xx.
- `ALERT_WEBHOOK_URL=` — webhook Discord nhận cảnh báo lỗi (tùy chọn).

### Vercel (Frontend)
- `VITE_ADMIN_CONTACT_EMAIL=khaosat@dlu.edu.vn` — email hiển thị trên trang đăng nhập và hộp thoại hồ sơ chỉ xem.

---

## 5. Kịch bản demo cho buổi bảo vệ

1. **Import danh sách sinh viên:** Đăng nhập Admin -> **Danh sách sinh viên** (`/admin/students`) -> bấm **Tải file mẫu**, thêm dòng hợp lệ và dòng lỗi -> bấm **Nhập từ Excel** -> xem trước phân loại Thêm mới / Cập nhật / Lỗi và bật lọc "Chỉ xem dòng lỗi" -> xác nhận ghi các dòng hợp lệ.
2. **Chặn email ngoài danh sách:** Mở trình duyệt ẩn danh -> đăng nhập Google bằng email `@dlu.edu.vn` chưa có trong danh sách -> quan sát màn hình "Chưa thể đăng nhập", đường dẫn `mailto:` điền sẵn mẫu MSSV/Lớp và nút chọn tài khoản khác.
3. **Sinh viên bảo lưu và sinh viên học lại:**
   - Đăng nhập sinh viên bảo lưu `2211290@dlu.edu.vn` -> trang sinh viên trống phiếu kèm thông báo bảo lưu; hồ sơ sinh viên chỉ xem.
   - Đăng nhập sinh viên học lại `2211291@dlu.edu.vn` (MSSV K46, thuộc lớp `CTK47`) -> nhận đúng khảo sát dành cho lớp `CTK47`.
4. **Lọc thống kê Công khai / Ẩn danh & Xuất báo cáo:** Mở trang Thống kê khảo sát 1 -> chuyển qua lại giữa `Tất cả | Công khai | Ẩn danh` -> quan sát điểm so sánh, tải lại trang kiểm tra URL giữ nguyên bộ lọc -> xuất Excel/PDF kiểm tra dòng phạm vi dữ liệu.
5. **Lịch nhắc hạn theo mốc:** Mở Cấu hình khảo sát xem khối **Nhắc hạn qua email** và bấm **Xem trước email** -> mở hộp thoại **Nhắc hạn Email** ở danh sách khảo sát để xem trạng thái lịch, bộ lọc "Chỉ xem gửi lỗi" và nguồn gửi.
6. **Tình trạng hệ thống & cảnh báo thử:** Mở **Tình trạng hệ thống** (`/admin/system`) -> bấm **Chạy quét ngay**, xem bảng 20 lượt quét, bấm **Gửi cảnh báo thử**, kiểm tra `/api/health`.

---

## 6. Các quyết định tự chọn

1. **Giữ giao diện DLU cũ và xóa toàn bộ emoji/icon dư:** Thực hiện đúng lựa chọn xác nhận của người dùng sau khi xem `DESIGN.md` và bản xem trước `design-preview.html` ở Giai đoạn 1.
2. **Phân biệt cột `"Khóa"` và `"Khoa"` khi import Excel không dấu:** Kiểm tra tiêu đề có dấu tiếng Việt trước; chỉ khi người dùng viết không dấu thành `"khoa"` ở cả 2 cột thì cột đầu gán cho `academic_year` (Khóa), cột sau gán cho `faculty` (Khoa).
3. **Lưu nguồn gửi nhắc hạn thủ công bằng cột `sent_by` trong `email_reminders`:** Bổ sung `sent_by` (tham chiếu `users.id`) giúp truy xuất trực tiếp tên cán bộ qua `LEFT JOIN` thay vì phải phân tích chuỗi từ `audit_logs`.
4. **Lưu mốc thời gian giám sát bằng ISO-8601 UTC (`new Date().toISOString()`):** Tránh lệch 7 giờ với `CURRENT_TIMESTAMP` khi tính ngưỡng 45 phút ở `/api/health`.
5. **Trạng thái `scheduler_late` ngay sau khi khởi động máy chủ:** Nếu chưa có lượt quét `SUCCESS` nào trong `job_runs`, chỉ đánh dấu `scheduler_late = true` khi tiến trình đã khởi động quá 45 phút để tránh báo `503` giả trong vài giây đầu server mới bật hoặc sau khi reseed.
6. **Sửa lỗi URL export báo cáo trên `SurveyHistoryPage.jsx`:** Đổi `/reports/surveys/${surveyId}/...` sang `/reports/${surveyId}/...` khớp với `reportRoutes.js`.

---

## 7. Những gì chưa làm được hoặc còn hạn chế

- Bộ nhớ cache `previewId` của import Excel và trạng thái chống spam 30 phút của `alertService` lưu trong RAM của tiến trình Node.js; nếu máy chủ Render khởi động lại, phiên xem trước import cần tải lại file.
- Chế độ gửi email thật chưa chạy kiểm thử gửi trực tiếp tới hộp thư ngoài trong lúc test tự động (sử dụng mock `fetch` / `SIMULATED` khi test).
- Giao diện vẫn giữ bố cục phong cách DLU ban đầu theo yêu cầu người dùng nên chưa áp dụng thiết kế tối giản trong `DESIGN.md`.
