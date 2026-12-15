# Hệ thống Khảo sát Mức độ Hài lòng Sinh viên — Khoa CNTT, Trường Đại học Đà Lạt

Website nội bộ phục vụ công tác lấy ý kiến đánh giá của sinh viên Khoa Công nghệ Thông tin – Trường Đại học Đà Lạt, hỗ trợ xác thực Google Workspace `@dlu.edu.vn`, nhập danh sách sinh viên từ Excel, cho phép người trả lời chọn công khai hoặc ẩn danh, tự động gửi email nhắc hạn theo mốc và theo dõi lỗi nền.

---

## Thành viên thực hiện

- **Giảng viên hướng dẫn:** ThS. Trần Thị Phương Linh — Khoa Công nghệ Thông tin, Trường Đại học Đà Lạt.

| STT | Họ và tên | MSSV | Vai trò | Nhiệm vụ chính |
| :---: | :--- | :---: | :---: | :--- |
| 1 | Nguyễn Thanh Tâm (`2312741@dlu.edu.vn`) | 2312741 | Trưởng nhóm | Kiến trúc hệ thống, CSDL SQLite, xác thực Google SSO `@dlu.edu.vn`, engine nhắc hạn theo mốc & giám sát lỗi, triển khai Vercel/Render |
| 2 | Võ Công Vinh (`2312800@dlu.edu.vn`) | 2312800 | Thành viên | Giao diện người dùng React + Tailwind CSS, phân hệ Sinh viên (ẩn danh/công khai), biểu đồ Chart.js, QR Code |
| 3 | Nguyễn Đức Tín (`2312774@dlu.edu.vn`) | 2312774 | Thành viên | Phân hệ Cán bộ khảo sát, quản lý danh sách sinh viên, xuất báo cáo Excel/PDF, bộ kiểm thử tự động & tài liệu |

---

## Yêu cầu & Cách chạy cục bộ

- Node.js >= 22.0.0 và npm

```bash
git clone https://github.com/2312741-sudo/webkhaosatdlu.git
cd webkhaosatdlu

npm --prefix server install
npm --prefix client install
```

Khởi tạo dữ liệu mẫu và chạy phát triển:

```bash
npm --prefix server run seed
npm --prefix server run dev
npm --prefix client run dev
```

Chạy kiểm thử và build kiểm tra:

```bash
cd server && npm test
cd client && npm run build
```

---

## Biến môi trường

### Backend (`server/.env`)

| Biến | Mô tả | Mặc định / Ghi chú |
|---|---|---|
| `PORT` | Cổng chạy API | `5001` |
| `NODE_ENV` | Môi trường chạy | `development` / `production` |
| `JWT_SECRET` | Khóa ký JWT (tối thiểu 32 ký tự ở production) | Bắt buộc ở production |
| `DB_PATH` | Đường dẫn file SQLite | `./data/dlu_survey.db` |
| `CLIENT_URL` | Origin frontend được phép CORS | `http://localhost:5173` |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID | Trùng với `VITE_GOOGLE_CLIENT_ID` |
| `TRUST_PROXY` | Đặt `1` khi chạy sau proxy (Render) | `1` |
| `ADMIN_EMAILS` | Danh sách email bootstrap quyền ADMIN | `2312741@dlu.edu.vn` |
| `STAFF_EMAILS` | Danh sách email bootstrap quyền STAFF | Trống |
| `ADMIN_CONTACT_EMAIL` | Email hiển thị khi sinh viên chưa có trong danh sách | `khaosat@dlu.edu.vn` |
| `BREVO_API_KEY` | Khóa API Brevo gửi email (ưu tiên 1) | Trống -> chuyển Resend/SMTP/SIMULATED |
| `RESEND_API_KEY` | Khóa API Resend (ưu tiên 2) | Trống |
| `MAIL_FROM_EMAIL` | Email người gửi đã xác thực | Dùng chung cho Brevo/Resend/SMTP |
| `MAIL_FROM_NAME` | Tên hiển thị người gửi | `Hệ thống Khảo sát DLU` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Cấu hình SMTP dự phòng (ưu tiên 3) | Trống |
| `ALERT_EMAILS` | Danh sách email nhận cảnh báo khi quét lỗi hoặc API 5xx | Trống |
| `ALERT_WEBHOOK_URL` | Webhook Discord nhận cảnh báo lỗi | Trống |

### Frontend (`client/.env`)

| Biến | Mô tả | Mặc định |
|---|---|---|
| `VITE_API_URL` | URL máy chủ Backend API | `/api` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | Bắt buộc cho SSO thật |
| `VITE_ADMIN_CONTACT_EMAIL` | Email liên hệ hiển thị trên màn hình từ chối đăng nhập | `khaosat@dlu.edu.vn` |

---

## Hướng dẫn nhập danh sách sinh viên (Import Excel)

1. Đăng nhập với quyền Quản trị viên, vào mục **Danh sách sinh viên** (`/admin/students`).
2. Bấm **Tải file mẫu** (`mau_danh_sach_sinh_vien.xlsx`) để lấy đúng cấu trúc 7 cột: `MSSV`, `Họ tên`, `Email`, `Lớp`, `Khóa`, `Khoa`, `Trạng thái` (`Đang học` / `Bảo lưu` / `Thôi học`).
3. Bấm **Nhập từ Excel**, kiểm tra bảng xem trước (các dòng trùng MSSV, sai đuôi `@dlu.edu.vn`, trùng email cán bộ sẽ được đánh dấu đỏ và bỏ qua khi ghi), sau đó xác nhận ghi các dòng hợp lệ.
4. Chỉ sinh viên có trong danh sách và đang ở trạng thái **Đang học** (`STUDYING`) mới đăng nhập và làm bài khảo sát được.

---

## Theo dõi lỗi & Giữ máy chủ Render hoạt động

- Endpoint `GET /api/health` công khai trả về trạng thái kết nối CSDL, nhà cung cấp email và thời gian quét nhắc hạn gần nhất (`status: "ok"` với HTTP 200, hoặc `status: "degraded"` với HTTP 503 nếu lượt quét thành công gần nhất cách quá 45 phút).
- Khi triển khai trên Render gói miễn phí, cấu hình **UptimeRobot** (gói miễn phí) gửi HTTP GET tới `https://<ten-service>.onrender.com/api/health` mỗi **5 phút**. Việc này vừa cảnh báo ngay khi máy chủ ngừng phản hồi, vừa giữ tiến trình không bị ngủ để bộ lập lịch nhắc hạn (quét 15 phút/lần) chạy đều.
- Quản trị viên theo dõi lịch sử quét và nhật ký lỗi chi tiết tại trang **Tình trạng hệ thống** (`/admin/system`).

---

## Tài liệu liên quan

- [BAO_CAO.md](BAO_CAO.md) — Báo cáo chuyên ngành của nhóm.
- [WIKI.md](WIKI.md) — Tài liệu kỹ thuật hệ thống.
- [THAY_DOI.md](THAY_DOI.md) — Tổng hợp các nâng cấp sau buổi báo cáo.
