# 🎓 Hệ Thống Khảo Sát Mức Độ Hài Lòng Của Sinh Viên — Trường Đại Học Đà Lạt (DLU)

[![Live Demo](https://img.shields.io/badge/Demo%20Website-webkhaosatdlu.vercel.app-006241?style=for-the-badge&logo=vercel)](https://webkhaosatdlu.vercel.app)
[![GitHub Repo](https://img.shields.io/badge/GitHub-2312741--sudo%2Fwebkhaosatdlu-181717?style=for-the-badge&logo=github)](https://github.com/2312741-sudo/webkhaosatdlu)
[![Build & Tests](https://img.shields.io/badge/Tests-100%25%20Passing%20(6%2F6%20Modules)-success?style=for-the-badge&logo=checkmarx)](https://github.com/2312741-sudo/webkhaosatdlu)

> **Báo cáo Chuyên ngành — Khoa Công nghệ Thông tin, Trường Đại học Đà Lạt**  
> **Chủ đề:** Xây dựng website khảo sát trực tuyến mức độ hài lòng của sinh viên DLU, phân quyền 3 vai trò, xác thực tập trung duy nhất qua Google Workspace SSO (`@dlu.edu.vn`), quyền tự chủ ẩn danh của người trả lời, tự động gửi email nhắc hạn khảo sát, thống kê biểu đồ thời gian thực và xuất báo cáo Excel/PDF chuẩn hành chính.  
> **Khẩu hiệu DLU:** *"Thụ nhân – Khai phóng – Bản sắc"*  
> 📄 **Xem toàn văn Báo cáo chuyên ngành:** [BAO_CAO.md](BAO_CAO.md)  
> 📖 **Xem tài liệu kỹ thuật & Kiến trúc hệ thống:** [WIKI.md](WIKI.md)

---

## 👥 Thành Viên & Bảng Phân Công Công Việc

- **Giảng viên hướng dẫn:** **ThS. Trần Thị Phương Linh** — Khoa Công nghệ Thông tin, Trường Đại học Đà Lạt.
- **Học phần:** Báo cáo Chuyên ngành / Kiến trúc và Mẫu thiết kế phần mềm.

### 📋 Bảng Phân Công Nhiệm Vụ Chi Tiết:

| STT | Thành viên thực hiện | MSSV | Vai trò | Nhiệm vụ đảm nhiệm chính trong đề tài | Tỷ lệ đóng góp |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **1** | **Nguyễn Thanh Tâm**<br>*(Email: `2312741@dlu.edu.vn`)* | **2312741** | **Trưởng nhóm** | • Thiết kế kiến trúc tổng thể hệ thống (Layered Architecture, RESTful API)<br>• Thiết kế và chuẩn hóa mô hình CSDL quan hệ 3NF (SQLite WAL, Transaction, Indexing, 10 bảng)<br>• Xây dựng lõi xác thực tập trung duy nhất qua Google Workspace SSO (`@dlu.edu.vn`) chuẩn OAuth 2.0 & JWT, phân quyền RBAC 3 vai trò<br>• Xây dựng dịch vụ tự động gửi Email nhắc hạn khảo sát (`emailService.js`, Background Scheduler & chống spam 24h)<br>• Rà soát an ninh, vá các lỗ hổng bảo mật, thiết lập CI/CD Cloud (Vercel & Render) và quản trị Repository GitHub | **100%** |
| **2** | **Võ Công Vinh**<br>*(Email: `2312800@dlu.edu.vn`)* | **2312800** | **Thành viên** | • Thiết kế và xây dựng toàn bộ giao diện người dùng theo nhận diện thương hiệu DLU (React 18 + Tailwind CSS)<br>• Xây dựng phân hệ Sinh viên: danh sách bài khảo sát, giao diện làm bài tối ưu cho Smartphone và nút gạt **Tự chủ Ẩn danh / Công khai danh tính** của sinh viên<br>• Tích hợp thư viện biểu đồ trực quan hóa dữ liệu thống kê thời gian thực (Chart.js & React-Chartjs-2)<br>• Xây dựng module sinh mã QR động và chia sẻ khảo sát đa nền tảng (qrcode.react)<br>• Quản lý trạng thái ứng dụng phía Client (AuthContext, ToastContext, bảo đảm phiên làm việc bền vững) | **100%** |
| **3** | **Nguyễn Đức Tín**<br>*(Email: `2312774@dlu.edu.vn`)* | **2312774** | **Thành viên** | • Xây dựng phân hệ Cán bộ khảo sát: Quản lý vòng đời khảo sát (Draft/Publish/Close), trình soạn câu hỏi (Question Builder)<br>• Xây dựng tính năng nhân bản khảo sát (Duplicate Survey), bộ lọc đối tượng khảo sát (`isStudentEligible`) và kích hoạt gửi Email nhắc hạn cho sinh viên chưa nộp bài<br>• Xây dựng phân hệ xuất báo cáo: file Excel 2 sheets (ExcelJS) và file PDF chuẩn văn bản hành chính nhúng font Unicode Roboto (PDFKit), tự động che giấu danh tính cho phản hồi ẩn danh<br>• Xây dựng kịch bản kiểm thử tự động toàn diện 6 module Backend (`server/test/api.test.js`)<br>• Kiểm thử tích hợp HTTP/CORS, thu thập số liệu và biên tập tài liệu Báo cáo chuyên ngành | **100%** |

---

## 🌐 Đường Dẫn Triển Khai Thực Tế (Live Deployment)

- 🔗 **Giao diện Ứng dụng Web (Frontend):** [https://webkhaosatdlu.vercel.app](https://webkhaosatdlu.vercel.app) *(Deploy trên nền tảng Vercel Cloud)*
- 🔗 **Máy chủ Dữ liệu (Backend API):** `https://webkhaosatdlu.onrender.com` *(Deploy trên nền tảng Render Cloud)*
- 🧪 **Kho lưu trữ Mã nguồn:** [https://github.com/2312741-sudo/webkhaosatdlu](https://github.com/2312741-sudo/webkhaosatdlu)

---

## 🚀 Tính Năng Nổi Bật Của Hệ Thống

1. **Cơ chế Xác thực Duy nhất qua Google Workspace DLU (Single Sign-On):**
   - Hệ thống sử dụng **duy nhất 1 phương thức đăng nhập tập trung qua Google Workspace DLU (`@dlu.edu.vn`)** chuẩn OAuth 2.0, loại bỏ hoàn toàn form mật khẩu truyền thống và form nhập email thủ công nhằm triệt tiêu nguy cơ tấn công dò mật khẩu (Brute-force), lộ lọt mật khẩu hoặc giả mạo định danh.
   - Tự động nhận diện niên khóa (K45, K46, K47, K48) và lớp học từ cấu trúc email sinh viên mà không cần đăng ký thủ công.
   - Có cơ chế phục hồi kết nối tự động khi máy chủ Render khởi động từ trạng thái ngủ (Cold Start).
2. **Quyền Tự chủ Danh tính của Sinh viên (Respondent-Controlled Anonymity):**
   - Khi thực hiện mỗi phiếu khảo sát, sinh viên được quyền chủ động lựa chọn giữa 2 chế độ:
     - **Công khai danh tính (`is_anonymous = 0`):** Hiển thị Họ tên, MSSV, Lớp sinh hoạt kèm câu trả lời để Khoa/Phòng ban dễ dàng liên hệ, giải đáp và hỗ trợ trực tiếp.
     - **Ẩn danh hoàn toàn (`is_anonymous = 1`):** Hệ thống xóa dấu vết địa chỉ IP và che giấu hoàn toàn Họ tên, MSSV, Lớp trên giao diện thống kê cũng như trong báo cáo Excel/PDF xuất ra, nhưng vẫn giữ khóa kiểm soát nội bộ `UNIQUE(survey_id, student_id)` để chống nộp trùng và không gửi email nhắc nhở lặp lại cho sinh viên đã hoàn thành.
3. **Hệ thống Tự động Gửi Email Nhắc hạn Khảo sát (`email_reminders` & Background Scheduler):**
   - Tiến trình ngầm (Background Cron Scheduler) tự động quét định kỳ các phiếu khảo sát đang mở (`PUBLISHED`) sắp đến hạn (`end_time` còn dưới 72 giờ).
   - Tự động đối chiếu danh sách sinh viên thuộc đối tượng mục tiêu (`isStudentEligible`) nhưng chưa nộp bài để gửi email nhắc nhở tự động qua địa chỉ `@dlu.edu.vn` kèm liên kết làm bài trực tiếp.
   - Tích hợp cơ chế chống spam 24 giờ qua bảng `email_reminders` và cho phép Cán bộ khảo sát xem danh sách sinh viên chưa hoàn thành hoặc kích hoạt gửi nhắc nhở thủ công ngay trên trang Thống kê.
4. **Phân quyền chặt chẽ (RBAC) 3 cấp độ:**
   - **Sinh viên (STUDENT):** Xem danh sách khảo sát áp dụng cho khoa/lớp mình, tùy chọn chế độ Ẩn danh hoặc Công khai khi làm bài, quét mã QR, cập nhật hồ sơ cá nhân.
   - **Cán bộ khảo sát (STAFF):** Quản lý vòng đời khảo sát (Bản nháp, Phát hành, Đóng), tạo bộ câu hỏi linh hoạt, nhân bản khảo sát, chia sẻ mã QR, kích hoạt nhắc hạn qua email, xem thống kê trực quan và xuất báo cáo.
   - **Quản trị viên (ADMIN):** Quản lý toàn bộ người dùng, cấp quyền, khóa tài khoản vi phạm và theo dõi nhật ký kiểm toán (Audit Logs).
5. **Bộ câu hỏi chuẩn kiểm định giáo dục & Trực quan hóa số liệu:**
   - Hỗ trợ 4 loại câu hỏi: Thang đo Likert 5 mức độ (từ 1 đến 5 sao), Trắc nghiệm đơn (Single choice), Trắc nghiệm nhiều lựa chọn (Multiple choice) và Ý kiến tự luận (Text feedback).
   - Biểu đồ thời gian thực (Chart.js): Phân bố thang đo Likert, biểu đồ tròn phương án trắc nghiệm, tính điểm trung bình toàn bài và theo tiêu chí.
   - Xuất file **Excel (.xlsx)** 2 sheet (Bảng tổng hợp thống kê + Bảng dữ liệu phản hồi chi tiết tôn trọng cờ ẩn danh của từng sinh viên) và file **PDF** định dạng văn bản hành chính DLU nhúng font Unicode Roboto.

---

## 👥 Danh Sách Tài Khoản Mẫu Để Chấm Điểm / Demo (1-Click Google Workspace DLU)

Hệ thống được khởi tạo sẵn dữ liệu mẫu thực tế của Trường Đại học Đà Lạt. Trên trang Đăng nhập, Hội đồng chấm thi có thể đăng nhập trực tiếp bằng tài khoản Google `@dlu.edu.vn` thực tế hoặc chọn nhanh các tài khoản Google Workspace mẫu dưới đây:

| Vai trò | Email Google Workspace DLU | Họ và Tên / Chức vụ | Quyền hạn chính |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (ADMIN)** | `admin@dlu.edu.vn` | Quản trị viên Hệ thống DLU | Toàn quyền quản trị, xem Audit Logs, quản lý tài khoản |
| **Cán bộ khảo sát (STAFF)** | `canbo.cntt@dlu.edu.vn` | ThS. Nguyễn Văn Hải | Trợ lý Đào tạo Khoa CNTT. Tạo, sửa, phát hành khảo sát, nhắc hạn email, xuất báo cáo |
| **Cán bộ ĐBCL (STAFF)** | `canbo.dbcl@dlu.edu.vn` | Trần Thị Thu Hà | Phòng Đảm bảo Chất lượng. Khảo sát toàn trường DLU |
| **Sinh viên K45 (STUDENT)** | `2111234@dlu.edu.vn` | Trần Văn An (Lớp CTK45) | Làm khảo sát áp dụng cho Khoa CNTT / Toàn trường (Tùy chọn Ẩn danh / Công khai) |
| **Sinh viên K46 (STUDENT)** | `2211236@dlu.edu.vn` | Phạm Minh Cường (Lớp CTK46) | Làm khảo sát áp dụng cho Khoa CNTT / Toàn trường (Tùy chọn Ẩn danh / Công khai) |
| **Sinh viên K47 (STUDENT)** | `2311238@dlu.edu.vn` | Đặng Quốc Hùng (Lớp CTK47) | Làm khảo sát áp dụng cho Khoa CNTT / Toàn trường (Tùy chọn Ẩn danh / Công khai) |
| **Sinh viên K48 (STUDENT)** | `2411270@dlu.edu.vn` | Nguyễn Trọng Phúc (Lớp CTK48) | Làm khảo sát áp dụng cho Khoa CNTT / Toàn trường (Tùy chọn Ẩn danh / Công khai) |

---

## 🛠️ Công Nghệ & Kiến Trúc Hệ Thống

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, Chart.js, React-Chartjs-2, QRCode.react, Axios.
- **Backend:** Node.js (≥ 20), Express 4 (Mô hình phân tầng `Route - Controller - Service - Data Access`).
- **Cơ sở dữ liệu:** SQLite chế độ WAL (`node:sqlite`), chuẩn hóa dạng chuẩn 3 (3NF), 10 bảng (bao gồm `email_reminders`), 9 chỉ mục hiệu năng cao.
- **Bảo mật & Xác thực:** Google Workspace OAuth 2.0 (`@dlu.edu.vn`), JWT (JSON Web Token), kiểm soát CORS đa nguồn động, kiểm tra quyền RBAC tức thời trên CSDL, bảo vệ ẩn danh cấp độ từng phản hồi (`is_anonymous`).
- **Tự động hóa & Báo cáo:** Background Cron Scheduler nhắc hạn khảo sát qua SMTP/Email (`nodemailer`), `ExcelJS` (báo cáo bảng tính 2 sheets tự động kẻ ô), `PDFKit` (báo cáo văn bản nhúng font Unicode).
- **Mẫu thiết kế (Design Patterns):** Layered Architecture, Singleton, Facade, Chain of Responsibility, Factory Function, Provider & Observer.

---

## 🔭 Định Hướng Mở Rộng Quy Mô Lớn (Enterprise & University-Wide Scale)

Báo cáo chuyên ngành (Chương 8) hoạch định lộ trình 8 hướng nâng cấp hệ thống lên quy mô toàn Trường Đại học Đà Lạt (15.000–20.000 sinh viên):
1. **Hạ tầng CSDL Phân tán & Hàng đợi Bất đồng bộ:** Chuyển đổi tầng Facade sang **PostgreSQL High Availability**, bộ nhớ đệm **Redis Cache** và hàng đợi **BullMQ Worker Queue** xử lý hàng ngàn lượt nộp bài và gửi hàng vạn email đồng thời.
2. **Ứng dụng Trí tuệ Nhân tạo (AI / Vietnamese NLP với PhoBERT & Gemini API):** Tự động phân tích cảm xúc (Sentiment Analysis: Tích cực / Trung lập / Tiêu cực / Khẩn cấp), gom cụm chủ đề (Topic Modeling) và sinh báo cáo tóm tắt điều hành (AI Executive Summary) cho Ban Giám hiệu.
3. **Liên thông Hệ sinh thái Số Đại học Đà Lạt:** Tích hợp hai chiều với phần mềm quản lý đào tạo **Edusoft.NET**, hệ thống **LMS Moodle (chuẩn LTI 1.3)** và **Hệ thống Điểm rèn luyện** để tự động cộng điểm rèn luyện khi sinh viên hoàn thành khảo sát bắt buộc.
4. **Đa kênh Thông báo Thông minh (Omnichannel Notification):** Kết hợp Email `@dlu.edu.vn`, Web Push Notification (PWA / Firebase Cloud Messaging), ứng dụng di động Flutter và Zalo Official Account (Zalo ZNS).
5. **Động cơ Khảo sát Động Thế hệ mới (Dynamic Survey Engine):** Hỗ trợ câu hỏi rẽ nhánh có điều kiện (Branching / Skip Logic), ma trận câu hỏi (Matrix Grid), kéo thả xếp hạng (Ranking), chỉ số NPS và ngân hàng câu hỏi chuẩn kiểm định **MOET / AUN-QA**.
6. **Phân tích Dữ liệu Đa chiều & Đối sánh Lịch sử (Longitudinal BI & Early Warning System):** Phân tích xu hướng qua nhiều học kỳ/năm học, đối sánh (Benchmarking) liên Khoa và cảnh báo sớm khi điểm hài lòng tụt dưới ngưỡng an toàn.
7. **Mật mã học Ẩn danh Tuyệt đối (Zero-Knowledge / Blind Signatures):** Tách rời hoàn toàn biên lai hoàn thành (Completion Receipt) và nội dung phản hồi (Response Payload) bằng chữ ký mù mật mã học.
8. **Kiến trúc Vi dịch vụ & Đám mây (Microservices, Docker, Kubernetes & CI/CD):** Đóng gói container, tự động co giãn (Horizontal Pod Autoscaler) trong tuần cao điểm khảo sát cuối kỳ.

---

## 💻 Hướng Dẫn Cài Đặt & Chạy Cục Bộ (Local Development)

### 1. Yêu cầu môi trường:
- Node.js version ≥ 20.x
- Trình quản lý gói npm

### 2. Cài đặt các thư viện:
```bash
# Clone dự án từ GitHub
git clone https://github.com/2312741-sudo/webkhaosatdlu.git
cd webkhaosatdlu

# Cài đặt dependencies cho cả Root, Client và Server
npm install
npm --prefix client install
npm --prefix server install
```

### 3. Khởi tạo dữ liệu mẫu sạch (Seed Data):
```bash
npm run seed
```
*Lệnh này sẽ tự động khởi tạo cấu trúc CSDL (10 bảng) và nạp sẵn 4 Khoa, 14 tài khoản mẫu, 3 phiếu khảo sát và các phản hồi mẫu.*

### 4. Chạy ứng dụng:
Mở 2 cửa sổ Terminal:
```bash
# Terminal 1: Chạy Backend API (Cổng 5001)
npm run server

# Terminal 2: Chạy Frontend Client (Cổng 5173)
npm run client
```
Mở trình duyệt truy cập: `http://localhost:5173`

### 5. Chạy bộ kiểm thử tự động (Automated Test Suite):
```bash
npm run test
```
*Hệ thống sẽ chạy kiểm thử 100% tự động qua 6 Module nghiệp vụ và trả về kết quả chi tiết.*

---

## 📂 Cấu Trúc Thư Mục Dự Án

```
webkhaosatdlu/
├── BAO_CAO.md                 # Toàn văn Báo cáo chuyên ngành chi tiết
├── WIKI.md                    # Tài liệu kiến trúc, ERD CSDL & API Reference
├── README.md                  # Tài liệu tổng quan dự án & hướng dẫn chấm bài
├── package.json               # Root scripts điều khiển toàn bộ dự án
│
├── server/                    # MÃ NGUỒN BACKEND API (Node.js + Express)
│   ├── src/
│   │   ├── config/            # Cấu hình CSDL (db.js) và JWT (jwt.js)
│   │   ├── controllers/       # Tiếp nhận và điều hướng HTTP Request / Response
│   │   ├── services/          # Xử lý logic nghiệp vụ cốt lõi (auth, survey, response, analytics, email)
│   │   ├── models/            # Lược đồ 10 bảng CSDL và chỉ mục (schema.js)
│   │   ├── middlewares/       # Xác thực JWT, Phân quyền RBAC, Bắt lỗi tập trung
│   │   ├── routes/            # Khai báo các API Endpoints
│   │   ├── seeders/           # Dữ liệu khởi tạo mẫu chuẩn DLU (seedData.js)
│   │   ├── utils/             # Trình xuất Excel (.xlsx), PDF, Audit Logger
│   │   └── server.js          # Điểm khởi động máy chủ API & Background Reminder Scheduler
│   └── test/
│       └── api.test.js        # Bộ kiểm thử tự động toàn diện 6 module
│
└── client/                    # MÃ NGUỒN FRONTEND (React 18 + Tailwind CSS)
    ├── src/
    │   ├── assets/            # Logo DLU và hình ảnh nhận diện
    │   ├── components/        # UI dùng chung (Navbar, Footer, Modal, Charts, QR)
    │   ├── contexts/          # AuthContext (phiên làm việc), ToastContext (thông báo)
    │   ├── pages/             # 12 Trang giao diện chức năng:
    │   │   ├── auth/          # LoginPage (Google Workspace DLU SSO), GoogleCallbackPage
    │   │   ├── student/       # StudentSurveysPage, TakeSurveyPage (Tự chủ Ẩn danh), SurveySuccessPage
    │   │   ├── staff/         # SurveyListPage, SurveyEditorPage, QuestionBuilderPage
    │   │   ├── analytics/     # SurveyAnalyticsPage (Biểu đồ & Nhắc hạn Email), SurveyHistoryPage
    │   │   └── admin/         # UserManagementPage, AuditLogPage
    │   ├── services/          # api.js (Axios auto gắn JWT và bắt lỗi timeout)
    │   └── App.jsx            # Định tuyến React Router & ProtectedRoute
    └── vercel.json            # Cấu hình định tuyến Single Page App trên Vercel
```

---

## ⚙️ Cấu Hình Biến Môi Trường (Environment Variables)

### Backend (`server/.env`):
```env
PORT=5001
NODE_ENV=production
JWT_SECRET=chuoi_bi_mat_ngau_nhien_toi_thieu_32_ky_tu_dlu_survey_2026
CLIENT_URL=https://webkhaosatdlu.vercel.app,http://localhost:5173
ALLOW_DEV_GOOGLE_LOGIN=true
TRUST_PROXY=1
# Cấu hình SMTP gửi email nhắc hạn khảo sát (Tùy chọn - mặc định chạy chế độ mô phỏng an toàn):
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=khaosat@dlu.edu.vn
# SMTP_PASS=app_password_here
```

### Frontend (`client/.env`):
```env
VITE_API_URL=https://webkhaosatdlu.onrender.com
# VITE_GOOGLE_CLIENT_ID=optional_oauth_client_id_from_google_cloud
```

---

## 📜 Giấy Phép & Bản Quyền

Đồ án được thực hiện bởi nhóm sinh viên Khoa Công nghệ Thông tin — Trường Đại học Đà Lạt.  
Dành riêng cho mục đích học tập, nghiên cứu và đánh giá học phần chuyên ngành.  
Bản quyền © 2026 Nhóm tác giả 2312741, 2312800, 2312774.
