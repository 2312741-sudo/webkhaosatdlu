TRƯỜNG ĐẠI HỌC ĐÀ LẠT
KHOA CÔNG NGHỆ THÔNG TIN
────────── ✦ ──────────

BÁO CÁO CHUYÊN NGÀNH
XÂY DỰNG WEBSITE KHẢO SÁT
MỨC ĐỘ HÀI LÒNG CỦA SINH VIÊN
TRƯỜNG ĐẠI HỌC ĐÀ LẠT

Giảng viên hướng dẫn: ThS. Trần Thị Phương Linh
Sinh viên thực hiện:
  1. 2312741 – Nguyễn Thanh Tâm (Trưởng nhóm)
  2. 2312800 – Võ Công Vinh
  3. 2312774 – Nguyễn Đức Tín

BẢNG PHÂN CÔNG NHIỆM VỤ THÀNH VIÊN:
| STT | Thành viên | MSSV | Vai trò | Nhiệm vụ chính đảm nhiệm | Đóng góp |
| :---: | :--- | :---: | :---: | :--- | :---: |
| 1 | Nguyễn Thanh Tâm | 2312741 | Trưởng nhóm | Kiến trúc hệ thống, CSDL quan hệ 3NF (10 bảng), lõi xác thực tập trung duy nhất qua Google Workspace SSO DLU (`@dlu.edu.vn`) & JWT, phân quyền RBAC 3 vai trò, dịch vụ tự động gửi Email nhắc hạn khảo sát (`emailService.js` & Cron Scheduler), rà soát an ninh bảo mật và thiết lập môi trường Cloud CI/CD (Vercel & Render) | 100% |
| 2 | Võ Công Vinh | 2312800 | Thành viên | Thiết kế & xây dựng toàn bộ giao diện người dùng nhận diện DLU (React 18 + Tailwind CSS), phân hệ Sinh viên kèm cơ chế Tự chủ Ẩn danh / Công khai danh tính khi làm bài, trực quan hóa biểu đồ Chart.js (Likert, Trắc nghiệm), sinh mã QR động và quản lý trạng thái phiên làm việc | 100% |
| 3 | Nguyễn Đức Tín | 2312774 | Thành viên | Phân hệ Cán bộ khảo sát (Quản lý vòng đời khảo sát, Question Builder, nhân bản khảo sát, theo dõi & kích hoạt nhắc hạn qua Email), xuất báo cáo Excel 2 sheets & PDF Unicode Roboto bảo vệ ẩn danh, xây dựng bộ kiểm thử tự động 6 module (`api.test.js`) và biên soạn tài liệu | 100% |

Đà Lạt, tháng 9 năm 2026

────────────────────────────────────────────────────────────

MỤC LỤC
CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI	1
1.1. Bối cảnh và lý do chọn đề tài	1
1.2. Mục tiêu đề tài	1
1.3. Phạm vi và dữ liệu thực nghiệm	2
CHƯƠNG 2. CÔNG NGHỆ VÀ KIẾN TRÚC HỆ THỐNG	3
2.1. Công nghệ sử dụng và môi trường triển khai	3
2.2. Kiến trúc phân tầng phía máy chủ (Layered Architecture)	3
2.3. Tổ chức và điều hướng phía giao diện (Frontend)	4
CHƯƠNG 3. THIẾT KẾ CƠ SỞ DỮ LIỆU	5
3.1. Mô hình thực thể mối kết hợp (ERD) và chuẩn hóa 3NF	5
3.2. Danh mục 10 bảng và ràng buộc toàn vẹn	5
CHƯƠNG 4. CÁC PHÂN HỆ VÀ CHỨC NĂNG CHÍNH	7
4.1. Phân hệ sinh viên (Student Portal & Respondent-Controlled Anonymity)	7
4.2. Phân hệ cán bộ khảo sát (Staff Management & Automated Email Reminders)	8
4.3. Phân hệ quản trị hệ thống (Admin & Audit Logs)	9
CHƯƠNG 5. CÁC MẪU THIẾT KẾ ÁP DỤNG	10
5.1. Kiến trúc phân tầng (Layered Architecture)	10
5.2. Mẫu Singleton (Single Instance)	10
5.3. Mẫu Facade (Giao diện đơn giản hóa CSDL)	10
5.4. Mẫu Chain of Responsibility (Chuỗi xử lý Middleware)	10
5.5. Mẫu Factory Function (Khởi tạo Middleware RBAC)	11
5.6. Mẫu Provider và Observer ở phía giao diện React	11
CHƯƠNG 6. RÀ SOÁT, TỐI ƯU VÀ KHẮC PHỤC LỖI	12
6.1. Các lỗ hổng bảo mật và giải pháp xử lý	12
6.2. Các lỗi logic nghiệp vụ và tối ưu trải nghiệm người dùng	13
6.3. Tối ưu triển khai Cloud (Vercel & Render, CORS, Cold Start)	15
CHƯƠNG 7. KIỂM THỬ VÀ ĐÁNH GIÁ HỆ THỐNG	16
7.1. Kiểm thử tự động (Automated Testing Suite)	16
7.2. Kiểm thử thủ công và kiểm thử tích hợp HTTP/CORS	17
CHƯƠNG 8. ĐỊNH HƯỚNG PHÁT TRIỂN ĐỀ TÀI Ở QUY MÔ LỚN (ENTERPRISE & UNIVERSITY-WIDE SCALE)	18
8.1. Hạ tầng CSDL Phân tán & Hàng đợi Bất đồng bộ (PostgreSQL HA + Redis + BullMQ)	18
8.2. Ứng dụng Trí tuệ Nhân tạo (AI / Vietnamese NLP với PhoBERT & Gemini API)	19
8.3. Liên thông Hệ sinh thái Số Đại học Đà Lạt (ERP Edusoft / LMS Moodle LTI 1.3 & Điểm rèn luyện)	19
8.4. Đa kênh Thông báo Thông minh (Omnichannel Notification)	20
8.5. Động cơ Khảo sát Động Thế hệ mới (Dynamic Survey Engine & Chuẩn MOET / AUN-QA)	20
8.6. Phân tích Dữ liệu Đa chiều & Đối sánh Lịch sử (Longitudinal BI & Early Warning System)	21
8.7. Mật mã học Ẩn danh Tuyệt đối (Zero-Knowledge / Blind Signatures)	21
8.8. Kiến trúc Vi dịch vụ & Đám mây (Microservices, Docker, Kubernetes & CI/CD)	22
CHƯƠNG 9. KẾT LUẬN	23
TÀI LIỆU THAM KHẢO	24

────────────────────────────────────────────────────────────

CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI

1.1. Bối cảnh và lý do chọn đề tài
Trong công tác đảm bảo chất lượng giáo dục đại học, việc khảo sát ý kiến phản hồi của người học về chương trình đào tạo, hoạt động giảng dạy của giảng viên, cơ sở vật chất và dịch vụ hỗ trợ sinh viên là một nhiệm vụ định kỳ mang tính bắt buộc. Tại Trường Đại học Đà Lạt (DLU), phương thức khảo sát truyền thống bằng phiếu in giấy hoặc phân tán qua nhiều biểu mẫu Google Forms bộc lộ nhiều hạn chế:
- Tốn kém thời gian in ấn, phân phát và nhập liệu thủ công.
- Dễ xảy ra sai sót khi cán bộ phải tổng hợp số liệu từ nhiều nguồn vào bảng tính Excel.
- Khó kiểm soát việc sinh viên nộp trùng bài hoặc những người không thuộc đối tượng khảo sát vẫn có thể tham gia điền phiếu.
- Thiếu cơ chế nhắc hạn tự động khiến tỷ lệ sinh viên hoàn thành khảo sát đúng hạn chưa cao, đồng thời thiếu cơ chế linh hoạt để sinh viên chủ động chọn giữa việc ẩn danh hoàn toàn hoặc công khai danh tính khi cần Khoa hỗ trợ trực tiếp.
- Thiếu tính đồng bộ và nhận diện thương hiệu chung của Nhà trường.

Xuất phát từ thực tế đó, nhóm chúng em lựa chọn đề tài: "Xây dựng website khảo sát mức độ hài lòng của sinh viên Trường Đại học Đà Lạt". Hệ thống được thiết kế hướng tới việc tự động hóa toàn bộ quy trình: từ xác thực tập trung duy nhất qua Google Workspace DLU (`@dlu.edu.vn`), tạo lập phiếu khảo sát, phân phối qua mã QR, trao quyền tự chủ ẩn danh cho sinh viên, kiểm soát mỗi sinh viên chỉ nộp đúng một lần, tự động gửi email nhắc hạn khảo sát sắp đóng, đến tổng hợp số liệu thời gian thực bằng biểu đồ trực quan và xuất báo cáo hành chính chuẩn hóa (Excel, PDF).

Báo cáo chuyên ngành này trình bày chi tiết về kiến trúc hệ thống, cơ sở dữ liệu, việc áp dụng các mẫu thiết kế (Design Patterns) chuẩn mực trong công nghệ phần mềm, quá trình rà soát vá các lỗ hổng bảo mật, cũng như lộ trình mở rộng hệ thống ở quy mô lớn (Enterprise & University-Wide Scale) phục vụ toàn bộ 15.000–20.000 sinh viên toàn trường.

1.2. Mục tiêu đề tài
- Xây dựng một ứng dụng Web full-stack hoàn chỉnh, có giao diện hiện đại theo tông màu nhận diện thương hiệu Trường Đại học Đà Lạt.
- Phân quyền chặt chẽ theo 3 vai trò: Quản trị viên (ADMIN), Cán bộ khảo sát (STAFF) và Sinh viên (STUDENT).
- Cơ chế xác thực duy nhất (Single Sign-On): Sử dụng duy nhất một phương thức đăng nhập tập trung qua Google Workspace DLU (`@dlu.edu.vn`) chuẩn OAuth 2.0, loại bỏ hoàn toàn form mật khẩu truyền thống và form nhập email thủ công để triệt tiêu nguy cơ tấn công dò mật khẩu hoặc giả mạo định danh; đồng thời tự động phân tích niên khóa và lớp học từ cấu trúc email sinh viên.
- Quyền tự chủ Danh tính của Sinh viên (Respondent-Controlled Anonymity): Cho phép sinh viên khi làm bài được chủ động lựa chọn giữa chế độ Công khai danh tính (hiển thị Họ tên, MSSV, Lớp để Khoa hỗ trợ trực tiếp) hoặc Ẩn danh hoàn toàn (`is_anonymous = 1`, xóa dấu vết IP và che giấu toàn bộ định danh trên giao diện thống kê cũng như trong báo cáo Excel/PDF).
- Hệ thống Tự động Gửi Email Nhắc hạn Khảo sát (Automated Deadline Email Reminder): Tích hợp tiến trình ngầm (Background Cron Scheduler) tự động quét các khảo sát sắp hết hạn (dưới 72 giờ), lọc danh sách sinh viên thuộc đối tượng mục tiêu nhưng chưa nộp bài để tự động gửi email nhắc nhở qua địa chỉ `@dlu.edu.vn` kèm cơ chế chống spam 24 giờ.
- Hỗ trợ đa dạng 4 dạng câu hỏi khảo sát: Thang đo Likert 5 mức độ, trắc nghiệm 1 lựa chọn (Single Choice), trắc nghiệm nhiều lựa chọn (Multiple Choice) và câu hỏi tự luận (Text/Feedback).
- Đảm bảo tính toàn vẹn dữ liệu: Mỗi sinh viên chỉ được làm và nộp một lần duy nhất cho mỗi phiếu khảo sát (chống nộp trùng bằng Database Unique Constraint và Transaction).
- Trực quan hóa dữ liệu tự động bằng các biểu đồ thống kê chuyên sâu (Chart.js) và xuất báo cáo nghiệp vụ 2 định dạng: Excel (2 sheets) và PDF chuẩn font Unicode tiếng Việt.
- Lưu vết nhật ký hoạt động (Audit Logs) phục vụ công tác thanh tra, giám sát hệ thống.

1.3. Phạm vi và dữ liệu thực nghiệm
Hệ thống được thiết kế linh hoạt, có khả năng mở rộng quy mô toàn trường nhưng được tập trung thử nghiệm sâu tại Khoa Công nghệ Thông tin. Dữ liệu mẫu (Seed Data) chuẩn hóa của hệ thống bao gồm:
- 4 Khoa / Phòng ban: Khoa Công nghệ Thông tin (CNTT), Khoa Kinh tế & Quản trị Kinh doanh (KT-QTKD), Khoa Ngoại ngữ (NN), Khoa Toán - Tin học (TOAN).
- 14 Người dùng mẫu xác thực qua Google Workspace DLU (`@dlu.edu.vn`):
  + 01 Quản trị viên hệ thống: `admin@dlu.edu.vn` (vai trò ADMIN).
  + 02 Cán bộ khảo sát: `canbo.cntt@dlu.edu.vn` (ThS. Nguyễn Văn Hải - Trợ lý Đào tạo CNTT) và `canbo.dbcl@dlu.edu.vn` (Trần Thị Thu Hà - Phòng Đảm bảo Chất lượng).
  + 11 Sinh viên đại diện đủ 4 khóa: K45 (2111234, 2111235, 2111240 - Lớp CTK45), K46 (2211236, 2211237, 2211250 - Lớp CTK46), K47 (2311238, 2311239, 2311260 - Lớp CTK47), K48 (2411270, 2411271 - Lớp CTK48).
- 03 Phiếu khảo sát mẫu:
  + Phiếu 1 (Đã phát hành - PUBLISHED): "Khảo sát mức độ hài lòng về chất lượng đào tạo & cơ sở vật chất HK1 (2025 - 2026)" — Áp dụng riêng cho Khoa CNTT (7 câu hỏi đủ 4 loại).
  + Phiếu 2 (Đã phát hành - PUBLISHED): "Khảo sát ý kiến sinh viên về dịch vụ Thư viện và Không gian Tự học DLU" — Áp dụng toàn trường (ALL) cho tất cả sinh viên.
  + Phiếu 3 (Bản nháp - DRAFT): "Khảo sát nhu cầu tham gia IT Job Fair và Câu lạc bộ Tin học 2026" — Dành cho cán bộ tiếp tục biên tập câu hỏi.

────────────────────────────────────────────────────────────

CHƯƠNG 2. CÔNG NGHỆ VÀ KIẾN TRÚC HỆ THỐNG

2.1. Công nghệ sử dụng và môi trường triển khai
Hệ thống được xây dựng theo mô hình Client-Server hiện đại, phân tách hoàn toàn giữa giao diện người dùng và máy chủ cung cấp dịch vụ dữ liệu qua giao thức RESTful API. Mọi phiên làm việc có bảo vệ đều sử dụng JSON Web Token (JWT) mang theo trong HTTP Header `Authorization: Bearer <token>`.

Bảng 2.1. Danh mục công nghệ chính của hệ thống
| Thành phần | Công nghệ / Thư viện | Vai trò kỹ thuật |
| :--- | :--- | :--- |
| Giao diện Frontend | React 18, Vite, Tailwind CSS, Lucide Icons | Xây dựng giao diện Single Page Application (SPA), đáp ứng đa thiết bị (Responsive Mobile/Desktop), nhận diện DLU |
| Trực quan hóa dữ liệu | Chart.js, react-chartjs-2 | Vẽ biểu đồ cột ngang cho thang đo Likert 5 mức, biểu đồ tròn/doughnut cho trắc nghiệm |
| Mã QR động | qrcode.react, qrcode | Tự động tạo mã QR dẫn trực tiếp tới phiếu khảo sát, tải ảnh PNG phục vụ in ấn poster |
| Máy chủ Backend | Node.js (≥ 20), Express 4 | Xử lý logic nghiệp vụ, xác thực SSO, phân quyền, cung cấp RESTful API |
| Cơ sở dữ liệu | SQLite qua module `node:sqlite` (chế độ WAL) | Lưu trữ quan hệ ACID (10 bảng), hỗ trợ Foreign Keys ON DELETE CASCADE, Transaction đồng thời |
| Xác thực & An toàn | Google OAuth 2.0, jsonwebtoken, bcryptjs, crypto | Xác thực tập trung duy nhất qua Google Workspace `@dlu.edu.vn`, ký JWT 7 ngày, bảo vệ ẩn danh phản hồi |
| Nhắc hạn tự động | Nodemailer & Background Cron Scheduler | Tự động quét khảo sát sắp hết hạn và gửi email nhắc nhở tới sinh viên `@dlu.edu.vn` chưa nộp bài |
| Xuất báo cáo | ExcelJS, PDFKit | Xuất file Excel (.xlsx) 2 sheet tự động kẻ bảng định dạng và file PDF chuẩn văn bản hành chính nhúng font Roboto Unicode |
| Triển khai Cloud | Vercel (Frontend), Render (Backend) | Triển khai liên tục (CI/CD) tự động từ GitHub, hỗ trợ SSL HTTPS và phân phối toàn cầu |

2.2. Kiến trúc phân tầng phía máy chủ (Layered Architecture)
Mã nguồn Backend được tổ chức nghiêm ngặt theo mô hình 4 tầng độc lập:
1. Tầng Route (Định tuyến): Tiếp nhận yêu cầu HTTP, gắn các middleware xác thực token (`authenticateToken`), phân quyền (`authorizeRoles`) và chuyển tiếp tới Controller.
2. Tầng Controller (Điều khiển): Trích xuất tham số từ request (params, query, body), ủy quyền xử lý cho Service, sau đó định dạng dữ liệu trả về client theo cấu trúc JSON chuẩn: `{ success: true, data: ..., message: ... }`.
3. Tầng Service (Nghiệp vụ cốt lõi): Nơi tập trung toàn bộ quy tắc nghiệp vụ (Business Rules): xác thực Google Workspace DLU (`authService.js`), quản lý khảo sát (`surveyService.js`), kiểm tra điều kiện sinh viên thuộc đối tượng khảo sát và xử lý chế độ tự chủ ẩn danh (`responseService.js`), tính toán điểm Likert trung bình (`analyticsService.js`), và tự động quét gửi email nhắc hạn (`emailService.js`).
4. Tầng Data Access (Truy cập dữ liệu): Bao gồm `db.js` (đóng gói kết nối và hàm giao tiếp CSDL) và `schema.js` (khởi tạo cấu trúc 10 bảng, chỉ mục và ràng buộc).

Ví dụ luồng xử lý khi nộp bài khảo sát kèm tùy chọn ẩn danh:
Yêu cầu `POST /api/responses/take/:surveyId/submit` -> đi qua middleware kiểm tra JWT -> `ResponseController` trích xuất `req.ip`, cờ `is_anonymous` do sinh viên lựa chọn và dữ liệu trả lời -> `ResponseService` kiểm tra:
- Khảo sát có đang ở trạng thái `PUBLISHED` và trong thời hạn hợp lệ không.
- Sinh viên có thuộc đối tượng áp dụng của khảo sát (`isStudentEligible`) không.
- Sinh viên đã từng nộp bài chưa (`UNIQUE(survey_id, student_id)`).
- Tính hợp lệ của từng câu trả lời: điểm Likert phải từ 1 đến 5, câu hỏi/phương án phải thuộc đúng phiếu khảo sát đó.
- Xác định chế độ ẩn danh hiệu lực (`effectiveAnonymous = survey.is_anonymous ? 1 : (is_anonymous ? 1 : 0)`): nếu ẩn danh, hệ thống lưu `ip_address = NULL` và `is_anonymous = 1`.
Toàn bộ thao tác lưu bản ghi nộp bài (`survey_responses`) và câu trả lời chi tiết (`answers`) được thực thi trong một Database Transaction duy nhất. Nếu có bất kỳ lỗi nào, hệ thống tự động Rollback và trả về thông báo lỗi thân thiện qua middleware `errorHandler`.

2.3. Tổ chức và điều hướng phía giao diện (Frontend)
Frontend được xây dựng bằng React 18 và Vite, chia thành 12 trang chức năng chính quản lý qua React Router:
- Nhóm Xác thực: `LoginPage` (giao diện đăng nhập tập trung duy nhất qua Google Workspace DLU `@dlu.edu.vn`), `GoogleCallbackPage` (tiếp nhận callback OAuth 2.0 từ Google).
- Nhóm Sinh viên: `StudentSurveysPage` (danh sách khảo sát sinh viên được tham gia, hiển thị cảnh báo sắp hết hạn), `TakeSurveyPage` (giao diện làm bài khảo sát tối ưu cho smartphone, tích hợp bảng chọn chế độ Công khai danh tính hoặc Ẩn danh hoàn toàn), `SurveySuccessPage` (màn hình cảm ơn sau khi hoàn tất).
- Nhóm Cán bộ: `SurveyListPage` (quản lý danh sách khảo sát của khoa/đơn vị), `SurveyEditorPage` (tạo/chỉnh sửa thông tin, thời hạn và đối tượng áp dụng), `QuestionBuilderPage` (trình tạo câu hỏi tương tác).
- Nhóm Thống kê & Báo cáo: `SurveyAnalyticsPage` (bảng điều khiển trực quan hóa biểu đồ, tính điểm trung bình, theo dõi danh sách sinh viên chưa nộp kèm nút gửi Email nhắc hạn và xuất Excel/PDF), `SurveyHistoryPage` (lịch sử phản hồi chi tiết có che giấu danh tính đối với các lượt nộp ẩn danh).
- Nhóm Quản trị: `UserManagementPage` (quản lý người dùng, khóa/mở khóa tài khoản), `AuditLogPage` (nhật ký kiểm toán toàn hệ thống).

Trạng thái phiên đăng nhập được duy trì tập trung qua `AuthContext` và đồng bộ bền vững với `localStorage`. Các thông báo tương tác (thành công, cảnh báo, lỗi) được điều phối thông qua `ToastContext`. Tất cả các lệnh gọi API đều đi qua instance Axios duy nhất tại `api.js`, nơi tự động gắn JWT Header và xử lý timeout 60 giây khi Backend Render khởi động từ trạng thái ngủ.

────────────────────────────────────────────────────────────

CHƯƠNG 3. THIẾT KẾ CƠ SỞ DỮ LIỆU

3.1. Mô hình thực thể mối kết hợp (ERD) và chuẩn hóa 3NF
Cơ sở dữ liệu của hệ thống gồm 10 bảng được chuẩn hóa đạt dạng chuẩn 3 (3NF), loại bỏ hoàn toàn các dị thường dư thừa dữ liệu (insertion, update, deletion anomalies).

Bảng 3.1. Danh mục 10 bảng trong cơ sở dữ liệu
| Tên bảng | Chức năng lưu trữ dữ liệu |
| :--- | :--- |
| `faculties` | Danh mục các Khoa, Phòng ban trong toàn trường (Mã khoa, Tên khoa) |
| `users` | Tài khoản người dùng (ADMIN, STAFF, STUDENT), kèm MSSV, email `@dlu.edu.vn`, lớp, khóa, trạng thái kích hoạt |
| `surveys` | Thông tin phiếu khảo sát: tiêu đề, mô tả, trạng thái (DRAFT, PUBLISHED, CLOSED), thời gian mở/đóng, cờ bắt buộc ẩn danh, mã token QR |
| `survey_targets` | Quy định phạm vi đối tượng áp dụng của khảo sát: toàn trường (ALL), theo khoa (FACULTY), theo lớp (CLASS) hoặc theo khóa (ACADEMIC_YEAR) |
| `questions` | Ngân hàng câu hỏi: nội dung câu hỏi, loại câu hỏi (LIKERT_5, SINGLE_CHOICE, MULTIPLE_CHOICE, TEXT), danh mục tiêu chí, cờ bắt buộc, thứ tự sắp xếp |
| `question_options` | Danh sách phương án lựa chọn cho các câu hỏi trắc nghiệm |
| `survey_responses` | Bản ghi một lượt nộp bài của sinh viên cho một phiếu khảo sát (kèm cờ tự chủ ẩn danh `is_anonymous`, thời gian hoàn thành, địa chỉ IP nếu công khai) |
| `answers` | Chi tiết câu trả lời của từng câu hỏi trong mỗi lượt nộp |
| `email_reminders` | Lịch sử gửi email nhắc hạn khảo sát cho sinh viên chưa nộp bài (`survey_id`, `student_id`, `recipient_email`, `reminder_type`, `status`, `sent_at`) |
| `audit_logs` | Nhật ký ghi vết hoạt động: người thực hiện, hành vi (Action), đối tượng tác động (Entity) và chi tiết thời gian |

3.2. Ràng buộc toàn vẹn và Chỉ mục hiệu năng
1. Chống nộp bài trùng lặp tuyệt đối kết hợp bảo vệ ẩn danh: Bảng `survey_responses` được thiết lập ràng buộc duy nhất `UNIQUE(survey_id, student_id)` cùng cột `is_anonymous INTEGER DEFAULT 0`. Khi sinh viên chọn chế độ Ẩn danh hoàn toàn (`is_anonymous = 1`), hệ thống xóa địa chỉ IP (`ip_address = NULL`) và ẩn toàn bộ thông tin cá nhân ở tầng hiển thị/báo cáo, nhưng vẫn giữ khóa nội bộ để đảm bảo sinh viên đó không thể nộp bài lần thứ 2 và không bị hệ thống gửi email nhắc hạn làm phiền.
2. Kiểm soát chống spam Email nhắc hạn: Bảng `email_reminders` lưu vết từng lần gửi nhắc nhở theo cặp `(survey_id, student_id)` kèm dấu thời gian `sent_at`, đảm bảo mỗi sinh viên chưa làm bài chỉ nhận tối đa 1 email nhắc nhở tự động trong mỗi chu kỳ 24 giờ.
3. Ràng buộc khóa ngoại an toàn:
   - Các bảng phụ thuộc chặt chẽ như `questions`, `survey_targets`, `survey_responses`, `email_reminders` sử dụng `ON DELETE CASCADE`: khi một phiếu khảo sát bị xóa, toàn bộ câu hỏi, kết quả và lịch sử nhắc hạn đi kèm được dọn dẹp sạch sẽ.
   - Bảng `users` liên kết với `survey_responses` sử dụng `ON DELETE SET NULL`: khi một tài khoản sinh viên tốt nghiệp hoặc bị xóa khỏi hệ thống, dữ liệu phản hồi khảo sát trước đó vẫn được giữ lại để không làm sai lệch số liệu thống kê lịch sử của Nhà trường.
4. Chỉ mục (Indexes) tối ưu hóa truy vấn:
   - `idx_surveys_status`: Tăng tốc lọc danh sách khảo sát đang mở và quét khảo sát sắp đến hạn.
   - `idx_questions_survey`: Tăng tốc tải toàn bộ câu hỏi của một phiếu khảo sát.
   - `idx_responses_survey` & `idx_responses_student`: Tối ưu hóa việc đếm và kiểm tra sinh viên đã nộp bài hay chưa.
   - `idx_answers_response` & `idx_answers_question`: Tối ưu hóa phép tính thống kê tổng hợp và xuất dữ liệu báo cáo.
   - `idx_reminders_survey_student`: Tăng tốc đối soát lịch sử gửi email nhắc hạn trong vòng 24 giờ.

────────────────────────────────────────────────────────────

CHƯƠNG 4. CÁC PHÂN HỆ VÀ CHỨC NĂNG CHÍNH

4.1. Phân hệ sinh viên (Student Portal & Respondent-Controlled Anonymity)
- Cơ chế xác thực duy nhất qua Google Workspace DLU (Single Sign-On):
  + Hệ thống sử dụng duy nhất 1 phương thức đăng nhập tập trung qua Google Workspace DLU (`@dlu.edu.vn`) chuẩn OAuth 2.0. Việc loại bỏ hoàn toàn form mật khẩu truyền thống và form nhập email thủ công giúp sinh viên không cần ghi nhớ thêm mật khẩu mới, đồng thời triệt tiêu hoàn toàn nguy cơ tấn công dò mật khẩu (Brute-force / Credential Stuffing) và giả mạo định danh.
  + Ngay trong lần đăng nhập đầu tiên qua Google `@dlu.edu.vn`, hệ thống tự động phân tích tiền tố MSSV (ví dụ `2312741@dlu.edu.vn` -> Khóa K47, Lớp CTK47) để khởi tạo hồ sơ sinh viên chính xác.
- Danh sách khảo sát được cá nhân hóa: Hệ thống tự động đối chiếu thông tin cá nhân của sinh viên (Khoa, Lớp, Khóa) với phạm vi của từng khảo sát (`isStudentEligible`). Sinh viên chỉ nhìn thấy và được làm những phiếu dành riêng cho mình hoặc phiếu mở cho toàn trường, kèm nhãn cảnh báo nổi bật đối với các khảo sát sắp hết hạn.
- Quyền tự chủ Danh tính của Sinh viên (Respondent-Controlled Anonymity):
  + Khi thực hiện mỗi bài khảo sát trên trang `TakeSurveyPage`, sinh viên được trao quyền chủ động lựa chọn giữa 2 chế độ danh tính:
    * Chế độ Công khai danh tính (`is_anonymous = 0`): Hiển thị đầy đủ Họ tên, MSSV, Lớp sinh hoạt kèm theo câu trả lời để Khoa/Phòng ban dễ dàng liên hệ, xác minh và hỗ trợ giải quyết kiến nghị trực tiếp cho sinh viên.
    * Chế độ Ẩn danh hoàn toàn (`is_anonymous = 1`): Hệ thống xóa dấu vết địa chỉ IP và che giấu hoàn toàn Họ tên, MSSV, Lớp sinh hoạt (hiển thị là `"Sinh viên ẩn danh"`) trên giao diện lịch sử phản hồi cũng như trong file báo cáo Excel và PDF xuất ra, giúp sinh viên hoàn toàn yên tâm đóng góp các ý kiến phê bình thẳng thắn, trung thực.
  + Đối với những khảo sát nhạy cảm được Cán bộ cấu hình bắt buộc ẩn danh ở cấp độ phiếu (`survey.is_anonymous = 1`), hệ thống sẽ tự động khóa cố định ở chế độ Ẩn danh hoàn toàn.
- Giao diện làm bài trực quan, tương thích di động:
  + Thang đo Likert 5 mức độ được hiển thị dạng nút chọn trực quan từ "Hoàn toàn không đồng ý" (1 sao/điểm) đến "Hoàn toàn đồng ý" (5 sao/điểm).
  + Câu hỏi trắc nghiệm một lựa chọn dạng radio button, trắc nghiệm nhiều lựa chọn dạng checkbox, câu hỏi tự luận có đếm ký tự.

4.2. Phân hệ cán bộ khảo sát (Staff Management & Automated Email Reminders)
- Quản lý vòng đời phiếu khảo sát: Tạo mới, cập nhật thông tin, thiết lập thời gian bắt đầu/kết thúc, chọn đối tượng áp dụng (Toàn trường, theo Khoa, theo Lớp, theo Khóa học) và quản lý 3 trạng thái: Bản nháp (`DRAFT`), Đã phát hành (`PUBLISHED`), Đã đóng (`CLOSED`).
- Trình soạn thảo câu hỏi linh hoạt (Question Builder) & Nhân bản khảo sát (Duplicate Survey): Cho phép thêm mới, chỉnh sửa, xóa, sắp xếp thứ tự câu hỏi theo nhóm tiêu chí và sao chép toàn bộ phiếu khảo sát cũ sang học kỳ mới chỉ với 1 click.
- Chia sẻ và phát hành qua mã QR: Tự động sinh mã QR dẫn trực tiếp tới phiếu khảo sát để trình chiếu tại lớp học hoặc tải ảnh PNG in ấn.
- Hệ thống Tự động Gửi Email Nhắc hạn Khảo sát (`email_reminders` & Background Scheduler):
  + Tiến trình ngầm (Background Cron Scheduler) khởi chạy cùng máy chủ sẽ tự động quét định kỳ (mỗi 60 phút) các phiếu khảo sát đang mở (`PUBLISHED`) có thời hạn đóng (`end_time`) còn dưới 72 giờ.
  + Hệ thống tự động đối chiếu danh sách toàn bộ sinh viên thuộc đối tượng mục tiêu (`isStudentEligible`) với danh sách sinh viên đã nộp bài để lọc ra những sinh viên chưa hoàn thành khảo sát.
  + Tự động gửi email nhắc nhở chuẩn nhận diện DLU tới hộp thư `@dlu.edu.vn` của từng sinh viên chưa nộp (kèm tên khảo sát, số giờ còn lại và nút liên kết làm bài trực tiếp), đồng thời kiểm tra bảng `email_reminders` để không gửi lặp lại trong vòng 24 giờ.
  + Ngoài chế độ tự động, trên trang Thống kê (`SurveyAnalyticsPage`), Cán bộ khảo sát có thể theo dõi tỷ lệ sinh viên chưa hoàn thành và chủ động bấm nút kích hoạt gửi chiến dịch Email nhắc hạn tức thời.
- Bảng điều khiển phân tích số liệu thời gian thực & Xuất báo cáo tôn trọng quyền ẩn danh:
  + Tự động tính tỷ lệ hoàn thành, điểm trung bình toàn bài, điểm trung bình theo từng nhóm tiêu chí, vẽ biểu đồ cột ngang Likert và biểu đồ tròn trắc nghiệm.
  + Xuất file Excel (.xlsx) 2 sheets và file PDF chuẩn văn bản hành chính nhúng font Unicode Roboto; tự động ẩn toàn bộ thông tin định danh (MSSV, Họ tên, Lớp) đối với các bản ghi có `is_anonymous = 1`.

4.3. Phân hệ quản trị hệ thống (Admin & Audit Logs)
- Toàn quyền quản trị khảo sát của toàn bộ các đơn vị trong trường.
- Quản lý người dùng: Cấp phát tài khoản cán bộ/sinh viên, phân quyền vai trò, kích hoạt hoặc khóa tài khoản vi phạm.
- Nhật ký kiểm toán (Audit Logs): Ghi nhận toàn bộ thao tác trọng yếu (Đăng nhập Google SSO, tạo khảo sát, sửa câu hỏi, xóa phiếu, nộp bài, gửi chiến dịch nhắc hạn email, v.v.) kèm thông tin định danh người thực hiện, địa chỉ IP và dấu mốc thời gian.

────────────────────────────────────────────────────────────

CHƯƠNG 5. CÁC MẪU THIẾT KẾ ÁP DỤNG

5.1. Kiến trúc phân tầng (Layered Architecture)
Toàn bộ Backend được phân tách thành 4 tầng: `Route` -> `Controller` -> `Service` -> `Data Access`. Lợi ích lớn nhất của mẫu kiến trúc này là phân định trách nhiệm rõ ràng (Separation of Concerns). Khi kiểm thử tự động, bộ test có thể gọi trực tiếp các phương thức của tầng Service (`authService`, `surveyService`, `responseService`, `analyticsService`, `emailService`) mà không cần phải dựng môi trường HTTP server giả lập, giúp việc kiểm thử diễn ra nhanh chóng và chính xác.

5.2. Mẫu Singleton (Single Instance)
Các lớp dịch vụ nghiệp vụ (`AuthService`, `SurveyService`, `ResponseService`, `AnalyticsService`, `EmailService`) đều được khởi tạo và xuất ra dưới dạng thể hiện duy nhất: `module.exports = new EmailService()`. Nhờ cơ chế module caching của Node.js, mọi file trong ứng dụng khi `require` đều nhận về cùng một tham chiếu duy nhất. Tương tự, kết nối cơ sở dữ liệu trong `db.js` cũng là một Singleton, đảm bảo toàn bộ tiến trình Express chỉ mở đúng một file kết nối SQLite, tránh xung đột khóa ghi file CSDL.

5.3. Mẫu Facade (Giao diện đơn giản hóa CSDL)
Module `server/src/config/db.js` đóng vai trò là một Facade che giấu các chi tiết phức tạp của thư viện `node:sqlite`. Thay vì phải viết câu lệnh `prepare()`, quản lý con trỏ truy vấn hoặc tự gõ thủ công `BEGIN TRANSACTION`, `COMMIT`, `ROLLBACK`, các Service chỉ cần tương tác qua 4 hàm giao diện thanh lịch:
- `db.query(sql, params)`: Truy vấn danh sách bản ghi.
- `db.get(sql, params)`: Lấy 1 bản ghi duy nhất.
- `db.run(sql, params)`: Thực thi INSERT/UPDATE/DELETE.
- `db.transaction(fn)`: Thực thi khối lệnh an toàn trong một transaction.
Nếu trong tương lai hệ thống chuyển sang PostgreSQL hoặc MySQL, nhóm chỉ cần viết lại tầng Facade này mà không phải sửa đổi logic trong các tầng Service.

5.4. Mẫu Chain of Responsibility (Chuỗi xử lý Middleware)
Kiến trúc middleware của Express thể hiện trọn vẹn tinh thần của Chain of Responsibility. Một yêu cầu gửi đến sẽ tuần tự đi qua các mắt xích:
- `cors()`: Kiểm tra nguồn gốc tên miền hợp lệ.
- `express.json()`: Giải mã payload dữ liệu.
- `authenticateToken`: Giải mã và xác thực tính hợp lệ của JWT.
- `authorizeRoles('STAFF', 'ADMIN')`: Kiểm tra vai trò quyền hạn.
- `Controller`: Xử lý nghiệp vụ.
- `errorHandler`: Mắt xích cuối cùng chuyên trách bắt lỗi tập trung và trả mã lỗi chuẩn hóa.
Nếu bất kỳ mắt xích nào phát hiện sai phạm (ví dụ token hết hạn hoặc tài khoản bị khóa), chuỗi sẽ lập tức ngắt quãng và trả về mã lỗi 401/403 mà không cho phép đi tiếp vào các tầng sâu hơn.

5.5. Mẫu Factory Function (Khởi tạo Middleware RBAC)
Hàm `authorizeRoles(...allowedRoles)` đóng vai trò là một Factory Function. Hàm này nhận vào danh sách các quyền được phép (ví dụ `'STAFF'`, `'ADMIN'`) và trả về (sản sinh ra) một hàm middleware Express hoàn chỉnh đã được cấu hình sẵn logic kiểm tra vai trò người dùng. Cách tiếp cận này giúp mã nguồn định tuyến cực kỳ gọn gàng và dễ đọc: `router.post('/:id/remind', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), surveyController.sendReminders)`.

5.6. Mẫu Provider và Observer ở phía giao diện React
Ở phía Frontend, `AuthContext.Provider` và `ToastContext.Provider` hoạt động theo nguyên lý của mẫu Observer. Context đóng vai trò là Subject (nơi lưu trữ trạng thái phiên làm việc và hàng đợi thông báo), còn các Component giao diện (Navbar, các trang làm bài, các nút bấm) là các Observers đăng ký theo dõi thông qua các custom hook `useAuth()` và `useToast()`. Khi trạng thái người dùng thay đổi (đăng nhập Google SSO thành công hoặc đăng xuất), mọi component liên quan lập tức được kích hoạt render lại đồng bộ mà không cần truyền props thủ công qua nhiều tầng (tránh hiện tượng Prop Drilling).

────────────────────────────────────────────────────────────

CHƯƠNG 6. RÀ SOÁT, TỐI ƯU VÀ KHẮC PHỤC LỖI

Trong giai đoạn hoàn thiện dự án và chuẩn bị triển khai lên môi trường Internet thực tế, nhóm đã tiến hành rà soát chuyên sâu toàn bộ mã nguồn dưới góc độ kiểm thử bảo mật (Pentest) và kiểm thử trải nghiệm người dùng (UX). Quá trình này đã phát hiện và khắc phục triệt để nhiều vấn đề nghiêm trọng:

6.1. Các lỗ hổng bảo mật và giải pháp xử lý
1. Chuyển đổi sang Cơ chế Xác thực Duy nhất qua Google Workspace DLU (Single Sign-On) & Loại bỏ hoàn toàn bề mặt tấn công mật khẩu:
   - Hiện trạng cũ: Hệ thống tồn tại song song form đăng nhập mật khẩu truyền thống (có lỗ hổng mật khẩu "vạn năng" `123456` ghi đè tài khoản Admin và tự tạo tài khoản mới với MSSV bất kỳ) cùng ô nhập email thủ công dễ bị tấn công dò mật khẩu (Brute-force) hoặc giả mạo định danh.
   - Giải pháp: Loại bỏ hoàn toàn form đăng nhập mật khẩu truyền thống và ô nhập email thủ công trên giao diện. Hệ thống áp dụng duy nhất phương thức xác thực tập trung qua **Google Workspace DLU (`@dlu.edu.vn`)** chuẩn OAuth 2.0.
2. Lỗ hổng giả mạo đăng nhập Google SSO chỉ bằng email trần:
   - Hiện trạng cũ: Endpoint `/api/auth/google-dlu` chỉ đọc chuỗi email từ request body mà không xác minh chữ ký từ Google. Kẻ tấn công có thể dùng Postman/cURL gửi `{"email":"admin@dlu.edu.vn"}` để nhận về token quản trị.
   - Giải pháp: Bắt buộc xác thực Google ID Token hợp lệ qua dịch vụ `https://oauth2.googleapis.com/tokeninfo` để kiểm tra chữ ký số của Google, đối chiếu `GOOGLE_CLIENT_ID`, cờ `email_verified` và hậu tố `@dlu.edu.vn`.
3. Bảo vệ quyền riêng tư khi Sinh viên chọn chế độ Ẩn danh (`is_anonymous = 1`):
   - Hiện trạng cũ: Chế độ ẩn danh chỉ được cấu hình cứng ở cấp độ toàn phiếu khảo sát; sinh viên không thể tự quyết định việc ẩn danh hay công khai danh tính cho từng lượt phản hồi của mình.
   - Giải pháp: Bổ sung cột `is_anonymous` vào bảng `survey_responses` và đồng bộ hóa trên toàn bộ luồng dữ liệu: khi `r.is_anonymous === 1` (hoặc `survey.is_anonymous === 1`), hệ thống xóa địa chỉ IP (`ip_address = NULL`) và che giấu tuyệt đối Họ tên, MSSV, Lớp trên cả API lịch sử phản hồi, giao diện `SurveyHistoryPage`, file báo cáo Excel (Sheet 2) và báo cáo PDF.
4. Lỗ hổng lộ khóa bí mật JWT và CORS mở hoàn toàn:
   - Giải pháp: Tách `JWT_SECRET` sang biến môi trường riêng (bắt buộc tối thiểu 32 ký tự ở production). Cấu hình danh sách trắng CORS động an toàn.
5. Lỗ hổng tài khoản bị khóa nhưng token cũ vẫn thao tác được:
   - Giải pháp: Bổ sung bước kiểm tra trạng thái trong `authMiddleware.js`: mỗi request đều truy vấn nhanh CSDL để kiểm tra người dùng có còn `is_active = 1` hay không.
6. Nguy cơ giả mạo IP qua Header:
   - Giải pháp: Chuyển từ việc đọc thủ công `X-Forwarded-For` sang sử dụng `req.ip` chuẩn của Express kết hợp cấu hình `app.set('trust proxy', 1)`.

Bảng 6.1. Tổng hợp các lỗ hổng bảo mật đã khắc phục
| STT | Lỗ hổng / Vấn đề bảo mật | Mức độ nguy cơ | Biện pháp khắc phục triệt để |
| :---: | :--- | :---: | :--- |
| 1 | Bề mặt tấn công mật khẩu truyền thống & cửa hậu `123456` | Rất nghiêm trọng | Chuyển sang xác thực duy nhất qua Google Workspace DLU (`@dlu.edu.vn`) chuẩn OAuth 2.0, loại bỏ form mật khẩu |
| 2 | Giả mạo đăng nhập Google SSO chỉ bằng email trần | Rất nghiêm trọng | Bắt buộc kiểm tra chữ ký ID Token qua Google API, kiểm tra Audience Client ID và miền `@dlu.edu.vn` |
| 3 | Lộ danh tính sinh viên khi phản hồi nhạy cảm | Cao | Trao quyền tự chủ ẩn danh (`is_anonymous = 1`) cho sinh viên; xóa IP và ẩn danh tính trên UI, Excel, PDF |
| 4 | JWT Secret viết cứng, CORS mở không giới hạn | Cao | Bắt buộc cấu hình `JWT_SECRET` ≥ 32 ký tự ở production, thắt chặt danh sách trắng CORS |
| 5 | Tài khoản bị khóa vẫn gửi được dữ liệu | Trung bình | Kiểm tra trạng thái kích hoạt `is_active` tức thời tại mỗi request API |
| 6 | Giả mạo IP thông qua HTTP Header | Thấp | Sử dụng `req.ip` của Express kết hợp cấu hình `trust proxy` |

6.2. Các lỗi logic nghiệp vụ và tối ưu trải nghiệm người dùng
Bên cạnh bảo mật, trong quá trình thử nghiệm thực tế trên hệ thống web, nhóm đã phát hiện và xử lý các lỗi logic và giao diện quan trọng:
1. Lỗi kiểm tra tính hợp lệ của câu trả lời (`validateAnswers`):
   - Ngăn chặn kẻ xấu nộp ID câu hỏi của phiếu khác, ID phương án của câu khác, điểm Likert vượt ngoài thang 1-5, hoặc nộp lặp lại 2 câu trả lời cho cùng 1 câu hỏi.
2. Lỗi sinh viên không thấy khảo sát mới tạo (Survey Target Filter):
   - Khắc phục: Viết lại hàm `isStudentEligible` trong `responseService.js`: chuẩn hóa tất cả mã khoa, lớp, khóa về chữ hoa, đồng thời quy định rõ: nếu khảo sát không có target hoặc target là `ALL` thì toàn bộ sinh viên đều được tham gia. Hàm này cũng được tái sử dụng đồng nhất trong `emailService.js` để xác định chính xác danh sách sinh viên cần gửi email nhắc hạn.
3. Lỗi mất phiên đăng nhập khi bấm vào Logo / Trang chủ (Session Persistence):
   - Khắc phục: Đồng bộ hóa cờ `loading` trong `AuthContext` và `HomeRedirect`. Chỉ khi xác nhận chắc chắn `loading === false` và không có thông tin xác thực thì mới chuyển về `/login`; nếu đã đăng nhập thì chuyển hướng chính xác theo vai trò (`/student/surveys` hoặc `/staff/surveys`).
4. Tối ưu hóa luồng tự động nhắc hạn khảo sát chống Spam:
   - Thiết kế cơ chế đối soát kép trong `emailService.js`: chỉ lọc các sinh viên đang hoạt động (`is_active = 1`), thuộc đúng đối tượng khảo sát (`isStudentEligible`), chưa có bản ghi trong `survey_responses`, và chưa từng nhận email nhắc nhở thành công cho khảo sát đó trong vòng 24 giờ qua (`email_reminders`).

6.3. Tối ưu triển khai Cloud (Vercel & Render, CORS, Cold Start)
Khi đưa website lên môi trường Internet thực tế (Frontend deploy trên Vercel tại địa chỉ `https://webkhaosatdlu.vercel.app`, Backend API deploy trên Render), nhóm đã giải quyết triệt để 3 vấn đề hạ tầng:
1. Cơ chế mở khóa CORS động cho Vercel & Render:
   - Nâng cấp hàm `isOriginAllowed` trong `server.js`: tự động cho phép mọi domain `*.vercel.app`, `*.onrender.com`, `localhost` và các domain trong biến `CLIENT_URL`; phản hồi preflight `OPTIONS` HTTP 204 với thời gian cache 24 giờ.
2. Xử lý hiện tượng "Cold Start" của Render (Free Tier):
   - Nâng timeout của Axios trong `api.js` lên `60000ms` (60 giây) và bổ sung nút **"🔄 Thử kết nối lại"** trên trang `GoogleCallbackPage.jsx` để sinh viên phục hồi phiên đăng nhập mượt mà khi máy chủ Render thức dậy từ trạng thái ngủ.
3. Giải mã JWT an toàn tương thích mọi trình duyệt:
   - Bổ sung hàm `parseJwtPayload` ở client xử lý chuẩn hóa ký tự Base64URL và bảng mã UTF-8 bằng `TextDecoder`, khắc phục triệt để lỗi hiển thị tiếng Việt có dấu trên Safari (iOS/macOS) và Chrome.

────────────────────────────────────────────────────────────

CHƯƠNG 7. KIỂM THỬ VÀ ĐÁNH GIÁ HỆ THỐNG

7.1. Kiểm thử tự động (Automated Testing Suite)
Dự án được trang bị bộ kiểm thử tự động toàn diện đặt tại file `server/test/api.test.js`, chạy trực tiếp bằng lệnh `npm test`. Bộ kiểm thử thực hiện nạp lại dữ liệu mẫu sạch và tuần tự kiểm thử 6 Module nghiệp vụ với 100% tỷ lệ vượt qua (Pass):

1. Module 1 - Xác thực Google Workspace DLU & Phân quyền RBAC:
   - Đăng nhập Google Workspace DLU (`@dlu.edu.vn`) thành công với các vai trò Admin, Cán bộ, Sinh viên.
   - Chặn giả mạo Google SSO bằng cách chỉ gửi email trần không có token hợp lệ (kết quả mong đợi: 401).
   - Chặn email ngoài tên miền trường (`@gmail.com`) chính xác (kết quả mong đợi: 400).
   - Không tự cấp quyền Cán bộ cho email không phải sinh viên (kết quả mong đợi: 403).
2. Module 2 - Quản lý Phiếu khảo sát & Câu hỏi:
   - Tạo khảo sát mới, thêm câu hỏi Likert và Trắc nghiệm thành công.
   - Chuyển trạng thái phát hành (`PUBLISHED`) và nhân bản khảo sát (`Duplicate`) thành công.
3. Module 3 - Thu thập phản hồi, Tự chủ Ẩn danh & Chống nộp trùng:
   - Sinh viên truy cập thấy đầy đủ các khảo sát hợp lệ được phát hành.
   - Sinh viên nộp câu trả lời ở chế độ Công khai danh tính (`is_anonymous = 0`) hoặc Ẩn danh hoàn toàn (`is_anonymous = 1`) thành công; nộp lại lần 2 bị chặn hoàn toàn.
   - Khi sinh viên chọn chế độ Ẩn danh (`is_anonymous = 1`), hệ thống không lưu địa chỉ IP và ẩn hoàn toàn Họ tên, MSSV, Lớp khi truy xuất danh sách phản hồi.
   - Chặn Cán bộ và Admin tham gia nộp phiếu khảo sát; chặn sinh viên nộp khảo sát không thuộc lớp/khoa của mình.
4. Module 4 - Thống kê, Trực quan hóa dữ liệu & Gửi Email Nhắc hạn:
   - Tính toán chính xác tổng lượt nộp, điểm trung bình toàn bài, điểm trung bình từng tiêu chí và phân bổ phương án trắc nghiệm.
   - Quét chính xác danh sách sinh viên chưa hoàn thành khảo sát sắp hết hạn, gửi email nhắc nhở thành công và chặn gửi trùng lặp trong vòng 24 giờ (`email_reminders`).
5. Module 5 - Xuất báo cáo Excel & PDF:
   - Xuất file Excel (`.xlsx`) gồm 2 sheet định dạng chuẩn thành công, bảo đảm ẩn danh cho các lượt nộp có `is_anonymous = 1`.
   - Xuất file PDF văn bản hành chính nhúng font tiếng Việt Unicode thành công.
6. Module 6 - Quản trị Hệ thống & Nhật ký Audit:
   - Quản lý người dùng, khóa/mở khóa tài khoản và lưu vết đầy đủ các sự kiện trong Audit Logs.

Kết quả thực thi: `🎉 TẤT CẢ 6 MODULE BACKEND ĐÃ ĐẠT 100% KIỂM THỬ THÀNH CÔNG!`

7.2. Kiểm thử thủ công và kiểm thử tích hợp HTTP/CORS
Bên cạnh kiểm thử tầng Service, nhóm tiến hành kiểm thử tích hợp qua giao thức HTTP thực tế bằng cURL và trên trình duyệt web tại môi trường Cloud:

Bảng 7.1. Kết quả kiểm thử thủ công và tích hợp HTTP
| Kịch bản kiểm thử | Dữ liệu đầu vào / Thao tác | Kết quả mong đợi | Kết quả thực tế | Đánh giá |
| :--- | :--- | :--- | :--- | :---: |
| Đăng nhập duy nhất qua Google DLU | Chọn tài khoản `@dlu.edu.vn` | Xác thực OAuth 2.0 thành công, cấp JWT theo đúng vai trò | Đăng nhập mượt mà, vào đúng phân hệ | Đạt |
| Giả mạo Google SSO không token | Body: `{"email":"admin@dlu.edu.vn"}` | Bị từ chối HTTP 401 | HTTP 401 Unauthorized | Đạt |
| Sinh viên chọn Ẩn danh khi làm bài | Bật chế độ "Ẩn danh hoàn toàn" (`is_anonymous = 1`) | Xóa IP, ẩn Họ tên/MSSV/Lớp trên trang thống kê và file Excel/PDF | Hiển thị "Sinh viên ẩn danh", IP = NULL | Đạt |
| Sinh viên chọn Công khai danh tính | Chọn "Công khai danh tính" (`is_anonymous = 0`) | Hiển thị đầy đủ Họ tên, MSSV, Lớp cho Cán bộ khảo sát | Hiển thị đúng Họ tên, MSSV, Lớp | Đạt |
| Tự động gửi Email nhắc hạn khảo sát | Khảo sát còn < 72h, sinh viên chưa nộp | Gửi email nhắc hạn tới `@dlu.edu.vn`, ghi bảng `email_reminders`, chống gửi lặp 24h | Gửi thành công đúng danh sách chưa nộp | Đạt |
| Gọi API từ domain lạ (CORS) | Header `Origin: https://evil.com` | Không cấp header `Access-Control-Allow-Origin` | Header Allow Origin: null | Đạt |
| Gọi API từ domain Vercel | Header `Origin: https://webkhaosatdlu.vercel.app` | Cấp phép CORS, phản hồi OPTIONS 204 | Header Allow Origin: Vercel, Status 204 | Đạt |
| Admin khóa tài khoản đang đăng nhập | Đổi `is_active = 0` trong CSDL | Request tiếp theo bị chặn | HTTP 403 Tài khoản bị khóa | Đạt |
| Nộp lại bài lần thứ 2 | Vào lại link bài đã làm (kể cả đã nộp ẩn danh) | Khóa nút nộp, báo đã hoàn thành | Bị chặn, không cho nộp lại | Đạt |

────────────────────────────────────────────────────────────

CHƯƠNG 8. ĐỊNH HƯỚNG PHÁT TRIỂN ĐỀ TÀI Ở QUY MÔ LỚN (ENTERPRISE & UNIVERSITY-WIDE SCALE)

Hiện tại, hệ thống đã đáp ứng trọn vẹn nhu cầu khảo sát ở quy mô cấp Khoa và bước đầu thử nghiệm liên Khoa với kiến trúc gọn nhẹ, chuẩn mực. Tuy nhiên, để đưa hệ thống trở thành **Nền tảng Khảo sát & Đảm bảo Chất lượng Số cốt lõi của toàn Trường Đại học Đà Lạt** (phục vụ đồng thời **15.000 – 20.000 sinh viên**, hơn **600 giảng viên/cán bộ** thuộc **16 Khoa chuyên môn** và các Phòng ban chức năng trong các đợt khảo sát cao điểm cuối học kỳ), nhóm đề xuất lộ trình nâng cấp quy mô lớn gồm **8 định hướng chiến lược** sau:

8.1. Hạ tầng Cơ sở dữ liệu Phân tán & Hàng đợi Bất đồng bộ (PostgreSQL HA + Redis Cache + BullMQ Worker Queue)
- Chuyển đổi sang Hệ quản trị CSDL Phân tán (PostgreSQL High Availability):
  + Ở quy mô một Khoa, SQLite chế độ WAL hoạt động rất hiệu quả. Tuy nhiên, vào tuần lễ cao điểm cuối học kỳ (khi 15.000 sinh viên bắt buộc hoàn thành khảo sát đánh giá học phần trước khi xem điểm thi), lưu lượng ghi đồng thời (Concurrent Writes) có thể đạt hàng ngàn giao dịch mỗi giây (TPS).
  + Nhờ mẫu thiết kế **Facade** đã xây dựng tại `server/src/config/db.js`, hệ thống có thể chuyển đổi liền mạch sang cụm **PostgreSQL (Primary – Read Replicas)** kết hợp bộ điều phối kết nối **PgBouncer (Connection Pooling)**: mọi thao tác nộp bài (`INSERT` vào `survey_responses`, `answers`) được định tuyến về nhánh Primary, trong khi các truy vấn thống kê biểu đồ nặng của Cán bộ được phân tải sang các nhánh Read Replicas.
- Tăng tốc truy vấn bằng bộ nhớ đệm trong RAM (Redis In-Memory Caching):
  + Tích hợp **Redis Cluster** để lưu đệm (cache) cấu trúc đề khảo sát (`questions`, `question_options`) và kết quả tổng hợp thống kê (`Analytics Dashboard`) với cơ chế vô hiệu hóa thông minh (Cache Invalidation / TTL 60 giây). Giải pháp này giúp giảm hơn 85% tải truy vấn lặp lại xuống CSDL chính khi hàng ngàn sinh viên cùng mở một phiếu khảo sát qua mã QR tại hội trường.
- Xử lý bất đồng bộ bằng Hàng đợi Tin nhắn (Message Queue với BullMQ):
  + Tách các tác vụ tốn tài nguyên như **gửi hàng vạn Email nhắc hạn khảo sát cuối kỳ** (`emailService`) và **kết xuất báo cáo PDF/Excel dung lượng lớn** ra khỏi luồng xử lý HTTP chính (Main Event Loop) của Node.js, đưa vào các tiến trình **Background Worker (BullMQ trên nền Redis)** có cơ chế tự động thử lại (Exponential Backoff Retry) khi máy chủ SMTP giới hạn băng thông (Rate Limit).

8.2. Ứng dụng Trí tuệ Nhân tạo (AI / Vietnamese NLP với PhoBERT & Gemini API) Phân tích Phản hồi Tự luận
Trong mỗi đợt khảo sát toàn trường, các câu hỏi mở (Text Feedback) thu về hàng chục ngàn ý kiến đóng góp bằng tiếng Việt của sinh viên. Nếu đọc thủ công, cán bộ Phòng Đảm bảo Chất lượng sẽ mất nhiều tuần lễ. Hệ thống sẽ tích hợp đường ống xử lý ngôn ngữ tự nhiên tiếng Việt (Vietnamese NLP Pipeline):
- Phân tích Cảm xúc Tự động (Sentiment Analysis):
  + Sử dụng mô hình ngôn ngữ tiền huấn luyện cho tiếng Việt (**PhoBERT** hoặc **Google Gemini API**) để tự động gán nhãn từng ý kiến tự luận theo 4 sắc thái: *Tích cực (Positive)*, *Trung lập (Neutral)*, *Tiêu cực/Góp ý (Negative)* và *Cảnh báo Khẩn cấp (Urgent/Critical — ví dụ: phản ánh sự cố an toàn thiết bị phòng máy, hành vi thiếu chuẩn mực sư phạm)*.
- Gom cụm Chủ đề Tự động (Automated Topic Modeling & Aspect Extraction):
  + Tự động bóc tách và gom nhóm các ý kiến tự luận vào các chủ đề cốt lõi: *Cơ sở vật chất & Wifi*, *Phương pháp giảng dạy*, *Tài liệu & Giáo trình*, *Thái độ phục vụ hành chính*, *Hoạt động Đoàn – Hội*, giúp Ban Chủ nhiệm Khoa nắm bắt tức thời vấn đề nào đang được sinh viên quan tâm nhiều nhất.
- Báo cáo Tóm tắt Điều hành bằng AI Tạo sinh (Generative AI Executive Summary):
  + Tích hợp mô hình ngôn ngữ lớn (LLM) để tự động tổng hợp hàng ngàn phản hồi thành bản **Báo cáo Tóm tắt Điều hành (1-Page Executive Brief)** nêu bật: 3 điểm mạnh nhất, 3 điểm nghẽn cần khắc phục ngay và các kiến nghị đề xuất gửi trực tiếp cho Ban Giám hiệu và Hội đồng Khoa học & Đào tạo.

8.3. Liên thông Hệ sinh thái Số Đại học Đà Lạt (ERP / Edusoft / LMS Moodle LTI 1.3 & Hệ thống Điểm rèn luyện)
Để hệ thống vận hành hoàn toàn tự động trong lòng đô thị đại học thông minh DLU, nền tảng sẽ kết nối API hai chiều với các hệ thống lõi của Nhà trường:
- Đồng bộ tự động với Phần mềm Quản lý Đào tạo (Edusoft.NET / cổng sinh viên DLU):
  + Tự động đồng bộ danh sách Lớp sinh hoạt, Khoa, Niên khóa, trạng thái học vụ và đặc biệt là **Danh sách Lớp học phần (Course Roster)** theo từng học kỳ. Hệ thống sẽ tự động khóa cố định thông tin Khoa/Lớp theo dữ liệu gốc của Phòng Quản lý Đào tạo, ngăn chặn tuyệt đối việc sinh viên khai báo sai lớp.
- Khảo sát Đánh giá Học phần Tự động & Tích hợp LMS Moodle (Chuẩn LTI 1.3):
  + Tự động sinh phiếu khảo sát *"Lấy ý kiến người học về hoạt động giảng dạy của giảng viên"* cho từng mã lớp học phần vào 2 tuần cuối kỳ. Nhúng trực tiếp phiếu khảo sát vào hệ thống **LMS Moodle của DLU** qua chuẩn **LTI 1.3**, giúp sinh viên làm khảo sát ngay trong trang khóa học trực tuyến.
- Liên thông Hệ thống Đánh giá Điểm rèn luyện Sinh viên (Phòng Chính trị & Công tác Sinh viên):
  + Khi sinh viên hoàn thành đầy đủ các đợt khảo sát bắt buộc của Nhà trường, hệ thống tự động phát sự kiện (Webhook / API) sang phân hệ Điểm rèn luyện để **tự động cộng điểm rèn luyện** (Mục: *Ý thức tham gia các hoạt động, khảo sát của Nhà trường*), tạo động lực mạnh mẽ nâng tỷ lệ phản hồi toàn trường đạt trên 95%.

8.4. Đa kênh Thông báo Thông minh (Omnichannel Notification Architecture)
Bên cạnh hệ thống **Tự động gửi Email nhắc hạn qua `@dlu.edu.vn`** đã được triển khai trong phiên bản hiện tại, khi mở rộng toàn trường, hệ thống sẽ phát triển kiến trúc thông báo đa kênh hợp nhất:
- Web Push Notification & Progressive Web App (PWA):
  + Nâng cấp giao diện React thành **PWA** tích hợp **Firebase Cloud Messaging (FCM)**, cho phép đẩy thông báo nhắc hạn trực tiếp lên màn hình điện thoại (Android/iOS) và trình duyệt máy tính của sinh viên ngay cả khi sinh viên không mở tab trình duyệt.
- Tích hợp Ứng dụng Di động Sinh viên DLU (Flutter Mobile App) & Zalo Official Account (Zalo ZNS):
  + Kết nối cổng thông báo qua ứng dụng di động sinh viên và kênh **Zalo Official Account của Trường Đại học Đà Lạt** để gửi tin nhắn nhắc hạn tự động cho những sinh viên ít kiểm tra hộp thư điện tử.
- Lập lịch Nhắc hạn Thích ứng (Adaptive Smart Throttling):
  + Tự động điều chỉnh tần suất nhắc nhở theo mức độ khẩn cấp: nhắc nhẹ trước 72 giờ, nhắc ưu tiên trước 24 giờ và thông báo khẩn trước 6 giờ cuối cùng trước khi đóng cổng khảo sát.

8.5. Động cơ Khảo sát Động Thế hệ mới (Dynamic Survey Engine & Chuẩn kiểm định MOET / AUN-QA)
- Câu hỏi Rẽ nhánh có Điều kiện (Conditional Branching / Skip Logic):
  + Cho phép cấu hình luồng câu hỏi thông minh: ví dụ nếu sinh viên đánh giá mức 1 hoặc 2 sao ở câu hỏi *"Mức độ hài lòng về phòng thực hành máy tính"*, hệ thống sẽ tự động hiển thị thêm câu hỏi phụ yêu cầu chọn phòng máy cụ thể (A27.1, A27.2...) và mô tả chi tiết thiết bị hỏng hóc; ngược lại nếu chọn 4–5 sao sẽ chuyển thẳng sang phần tiếp theo.
- Mở rộng các dạng câu hỏi nâng cao:
  + Bổ sung câu hỏi **Ma trận thang đo (Matrix/Grid Likert)**, câu hỏi **Kéo thả xếp hạng thứ tự ưu tiên (Drag-and-Drop Ranking)**, và chỉ số **Net Promoter Score (NPS)**.
- Ngân hàng Câu hỏi Chuẩn Kiểm định Chất lượng Giáo dục (MOET & AUN-QA Templates):
  + Xây dựng kho mẫu phiếu khảo sát chuẩn hóa theo bộ tiêu chuẩn kiểm định của **Bộ Giáo dục & Đào tạo (MOET)** và mạng lưới các trường đại học Đông Nam Á (**AUN-QA**) cho đa dạng đối tượng: *Sinh viên đang học, Sinh viên chuẩn bị tốt nghiệp, Cựu sinh viên (Alumni), Giảng viên và Doanh nghiệp tuyển dụng*.

8.6. Phân tích Dữ liệu Đa chiều & Đối sánh Lịch sử (Longitudinal BI & Early Warning System)
- Phân tích Xu hướng Đa kỳ (Longitudinal Trend Analysis):
  + Xây dựng kho dữ liệu phân tích (**Data Warehouse / OLAP**) cho phép Ban Giám hiệu và các Khoa theo dõi biến thiên mức độ hài lòng qua nhiều học kỳ và nhiều năm học liên tiếp (ví dụ: so sánh chỉ số hài lòng về cơ sở vật chất từ HK1 2024-2025 đến HK2 2026-2027).
- Đối sánh Chuẩn Nội bộ (Cross-Faculty Benchmarking):
  + Cung cấp biểu đồ Radar (Spider Chart) và Heatmap đối sánh mức độ hài lòng của từng Khoa/Ngành so với mặt bằng điểm chuẩn trung bình của toàn Trường Đại học Đà Lạt.
- Hệ thống Cảnh báo Sớm Chất lượng (Quality Early Warning System):
  + Tự động phát cảnh báo tới Lãnh đạo Khoa và Phòng Đảm bảo Chất lượng khi bất kỳ tiêu chí đánh giá nào có điểm trung bình Likert tụt xuống dưới ngưỡng an toàn (ví dụ `< 3.0 / 5.0`) hoặc giảm đột ngột quá 15% so với học kỳ liền kề trước đó.

8.7. Mật mã học Ẩn danh Tuyệt đối (Cryptographic Zero-Knowledge / Blind Signatures)
Trong phiên bản hiện tại, hệ thống đã cho phép sinh viên tự chủ bật chế độ **Ẩn danh hoàn toàn (`is_anonymous = 1`)** để xóa dấu vết IP và che giấu toàn bộ định danh trên giao diện cũng như trong báo cáo. Ở cấp độ nghiên cứu bảo mật cao hơn nữa cho quy mô toàn trường:
- Cơ chế Chữ ký Mù Mật mã học (Cryptographic Blind Signatures / Split-Token Architecture):
  + Tách rời hoàn toàn bảng **Biên lai Hoàn thành (`completion_receipts` lưu `student_id`, `survey_id`)** và bảng **Nội dung Phản hồi (`anonymous_payloads` chỉ lưu nội dung câu trả lời kèm chữ ký số mù)**.
  + Khi sinh viên nộp bài ẩn danh, máy chủ xác thực cấp một token mù (Blind Token) xác nhận sinh viên đủ điều kiện và chưa từng nộp bài; sau đó nội dung câu trả lời được ghi vào kho dữ liệu bằng token mù này mà không lưu bất kỳ khóa ngoại nào nối ngược về `student_id`. Nhờ đó, ngay cả Quản trị viên cơ sở dữ liệu (DBA) có quyền truy cập trực tiếp vào ổ cứng máy chủ cũng không thể biết câu trả lời cụ thể đó thuộc về sinh viên nào, nhưng hệ thống vẫn đảm bảo 100% chống nộp trùng và cộng điểm rèn luyện chính xác.

8.8. Kiến trúc Vi dịch vụ & Đám mây (Microservices, Docker, Kubernetes & CI/CD)
- Đóng gói Container & Điều phối Tự động Co giãn (Docker & Kubernetes Auto-scaling):
  + Đóng gói toàn bộ các phân hệ (Auth Service, Survey Core Service, Analytics & Export Service, Notification & AI Worker Service) thành các **Docker Containers** và triển khai trên cụm **Kubernetes (K8s)** hoặc **Google Cloud Run**.
  + Cấu hình **Horizontal Pod Autoscaler (HPA)**: tự động nhân bản số lượng container xử lý từ 2 lên 20+ instances trong các khung giờ cao điểm khảo sát toàn trường, và tự động thu gọn về mức tối thiểu vào ngày thường để tối ưu chi phí hạ tầng cho Nhà trường.
- Giám sát Toàn diện & An ninh Chuẩn Quốc tế (Observability & WAF):
  + Tích hợp bộ công cụ giám sát thời gian thực **Prometheus + Grafana** (theo dõi độ trễ API p95/p99, thông lượng hàng đợi, tỷ lệ lỗi) cùng tường lửa ứng dụng web **Cloudflare WAF** và lưu trữ Token trong **Cookie `HttpOnly; Secure; SameSite=Strict`** nhằm bảo vệ hệ thống toàn diện trước các cuộc tấn công DDoS và XSS.

────────────────────────────────────────────────────────────

CHƯƠNG 9. KẾT LUẬN

Qua quá trình nghiên cứu và thực hiện đề tài Báo cáo Chuyên ngành "Xây dựng website khảo sát mức độ hài lòng của sinh viên Trường Đại học Đà Lạt", nhóm chúng em đã đạt được các kết quả nổi bật:
1. Xây dựng hoàn chỉnh một ứng dụng Web chuyên nghiệp, bám sát các yêu cầu thực tế của công tác đảm bảo chất lượng giáo dục tại Trường Đại học Đà Lạt: xác thực tập trung duy nhất qua Google Workspace DLU (`@dlu.edu.vn`), phân quyền chặt chẽ 3 vai trò, trao quyền tự chủ ẩn danh hoặc công khai danh tính cho sinh viên trên từng lượt khảo sát, tự động quét và gửi email nhắc hạn khảo sát sắp đóng, hỗ trợ 4 dạng câu hỏi khảo sát, chống nộp trùng lặp, chia sẻ linh hoạt qua mã QR, phân tích trực quan hóa biểu đồ và xuất báo cáo 2 định dạng Excel, PDF.
2. Vận dụng hiệu quả và nhuần nhuyễn các mẫu thiết kế phần mềm kinh điển: Kiến trúc phân tầng (Layered Architecture), Singleton, Facade, Chain of Responsibility, Factory Function và Observer/Provider, giúp mã nguồn có tính module hóa cao, trong sáng, dễ mở rộng và thuận lợi cho việc kiểm thử tự động.
3. Rèn luyện tư duy phản biện, an toàn thông tin và tầm nhìn kiến trúc quy mô lớn: Nhóm không chỉ phát hiện và vá triệt để các lỗ hổng bảo mật, tối ưu hóa hệ thống trên môi trường Cloud (Vercel & Render), mà còn xây dựng lộ trình 8 hướng phát triển quy mô lớn (từ PostgreSQL HA, Redis, BullMQ, AI tiếng Việt PhoBERT/Gemini, liên thông ERP/LMS/Điểm rèn luyện đến mật mã học ẩn danh và Kubernetes) sẵn sàng đưa sản phẩm ứng dụng thực tiễn trên phạm vi toàn Trường Đại học Đà Lạt.

Đề tài đã mang lại cho nhóm những trải nghiệm thực chiến vô cùng quý báu về quy trình phát triển phần mềm chuẩn mực: từ phân tích yêu cầu, thiết kế kiến trúc, tổ chức CSDL, lập trình full-stack, viết bộ kiểm thử tự động đến triển khai và vận hành hệ thống thực tế trên Internet.

────────────────────────────────────────────────────────────

TÀI LIỆU THAM KHẢO

[1] E. Gamma, R. Helm, R. Johnson, J. Vlissides, Design Patterns: Elements of Reusable Object-Oriented Software, Addison-Wesley, 1994.
[2] OWASP Foundation, OWASP Top 10 – 2021: The Ten Most Critical Web Application Security Risks, https://owasp.org/Top10/
[3] Google for Developers, Authenticate with a backend server using Google Identity Services (OAuth 2.0), https://developers.google.com/identity/sign-in/web/backend-auth
[4] Express.js Documentation, Production best practices: Performance and Reliability & Express behind proxies, https://expressjs.com/en/guide/behind-proxies.html
[5] Node.js Technical Documentation, SQLite module (node:sqlite) & Built-in Crypto, https://nodejs.org/api/sqlite.html
[6] React Documentation, Managing State with Context and Hooks, https://react.dev/learn/passing-data-deeply-with-context
[7] Trường Đại học Đà Lạt, Cổng thông tin Đảm bảo Chất lượng Giáo dục DLU, https://dlu.edu.vn
[8] Dat Quoc Nguyen, Anh Tuan Nguyen, PhoBERT: Pre-trained language models for Vietnamese, Findings of EMNLP, 2020.
