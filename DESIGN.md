# DESIGN.md - Cổng khảo sát sinh viên Khoa CNTT, Trường Đại học Đà Lạt

## Context (from discovery)

- Artifact type: Ứng dụng nghiệp vụ nội bộ trường đại học (cổng khảo sát dành cho sinh viên trên di động, bảng quản trị và thống kê cho cán bộ/quản trị viên trên máy tính).
- Positioning: Chính thống, hành chính học vụ (Utilitarian / Institutional).
- Audience:
  - Sinh viên Khoa CNTT: chủ yếu mở từ điện thoại qua email hoặc mã QR, cần biết ngay cần làm phiếu nào, hạn chót khi nào, và hoàn thành trong 2-3 phút.
  - Cán bộ khảo sát: làm việc trên máy tính, thao tác với bảng danh sách, theo dõi lịch nhắc hạn và xuất báo cáo Excel/PDF.
  - Quản trị viên: nhập danh sách sinh viên từ Excel, quản lý tài khoản cán bộ/sinh viên và theo dõi tình trạng vận hành hệ thống.
- Primary action:
  - Sinh viên: đăng nhập Google DLU, mở phiếu chưa nộp và hoàn thành khảo sát trước hạn.
  - Cán bộ/Admin: tạo/sửa phiếu, rà soát thống kê theo công khai/ẩn danh, xuất báo cáo và nhập danh sách sinh viên.
- Adjectives: Chính thống, Rõ ràng, Gọn gàng, Đáng tin, Điềm tĩnh.
- Visual word translations:
  - Chính thống -> Xanh lá đậm lấy từ logo Đại học Đà Lạt làm màu nhận diện chính, bỏ thanh trang trí và khẩu hiệu lặp lại.
  - Rõ ràng -> Danh sách dài hiển thị dạng bảng chuẩn (chữ căn trái, số `tabular-nums` căn phải), tiêu đề viết hoa chữ cái đầu, bỏ các khối thẻ trang trí rườm rà.
  - Gọn gàng -> Mỗi màn hình một luồng việc chính, sidebar sáng cho cán bộ/admin không trùng menu ngang, tối đa 2 giá trị bo góc (`6px` và `8px`).
  - Đáng tin -> Tương phản chữ đạt WCAG AA trở lên, cảnh báo và lỗi nêu rõ chuyện gì xảy ra kèm hướng xử lý.
  - Điềm tĩnh -> Nền trắng và xám trung tính, bỏ gradient, bỏ đổ bóng trên khung thường, chỉ dùng cam cho cảnh báo hạn và đỏ cho lỗi.
- Aesthetic essence (3 words): Chính thống, Rõ ràng, Điềm tĩnh.
- Single-minded proposition: Cổng khảo sát học vụ chính thức của Khoa CNTT DLU, làm nhanh trên điện thoại và xử lý số liệu tin cậy trên máy tính.
- References:
  - Tham khảo: Cổng đào tạo đại học Việt Nam được làm cẩn thận; trang dịch vụ công trực tuyến; giao diện cài đặt của GitHub (bảng rõ ràng, viền mảnh 1px, ít trang trí).
  - Tránh: Giao diện SaaS AI nhiều gradient/bo tròn lớn (`rounded-2xl/3xl`), thẻ số liệu kèm ô icon vuông tô màu, chữ quảng cáo ("Bảo mật tuyệt đối", "Minh bạch").
- Mode: Light only (chỉ giao diện sáng) | Density: Cân bằng cho trang sinh viên, gọn/dày vừa phải cho bảng cán bộ và quản trị.
- Constraints:
  - Giữ nguyên stack React 18, Vite, Tailwind CSS v3, `lucide-react`, Chart.js. Không cài thêm thư viện UI (shadcn, MUI, Ant Design, framer-motion).
  - Thứ tự ưu tiên khi mâu thuẫn: Tài liệu yêu cầu dự án (`mục 7`) > `DESIGN.md` > skill.

## Aesthetic

- Direction: Cổng học vụ hành chính tối giản (Institutional Academic Utility).
- Defining trait: Bề mặt phẳng tách lớp bằng nền xám rất nhạt (`#F6F7F6`) và đường viền mảnh `1px` (`#E1E5E3`), thay cho đổ bóng và dải màu gradient.
- Signature move: Thanh tiêu đề hành chính sạch gọn kết hợp sidebar nền sáng với mục đang chọn tô xanh nhạt + chữ xanh đậm (`#F0F7F4` / `#1B4D3E`), thang Likert 5 ô số `1 2 3 4 5` nằm một hàng ngang không dùng emoji, và câu chữ hành chính ngắn gọn dùng thì quá khứ cho phản hồi thao tác.

## Typography

- Display & Body: `"Be Vietnam Pro", system-ui, sans-serif` | source: Google Fonts | license: SIL Open Font License (OFL).
- `OVERRIDE: distinct display + body pairing -> Be Vietnam Pro single family [prose: mục 7.1 tài liệu yêu cầu dự án quy định dùng một họ chữ duy nhất]`
- Mono: Không dùng font monospace cho email, MSSV hoặc đường dẫn trong giao diện (chữ thường thẳng hàng dễ đọc hơn trong bảng).
- Scale: tỷ lệ chặt dùng cho ứng dụng chức năng/bảng số liệu (~1.15-1.2, `OVERRIDE: type scale >= 1.25 -> 1.15-1.2 functional UI scale [prose: typography.md functional dashboard exception & mục 7.1]`), cỡ chữ cụ thể:

| Cấp chữ | Cỡ chữ | Độ dày | Chiều cao dòng | Mục đích sử dụng |
|---|---|---|---|---|
| `h1` (tiêu đề trang) | 22px (mobile) / 24px (desktop) | 600 | 1.30 | Tên trang duy nhất ở đầu vùng nội dung |
| `h2` (tiêu đề mục) | 18px | 600 | 1.35 | Tên khối nội dung chính, tiêu đề hộp thoại |
| `h3` (tiêu đề nhỏ) | 16px | 600 | 1.40 | Tên phiếu trong danh sách, câu hỏi khảo sát |
| `body` (thân chữ) | 15px (mobile) / 16px (đọc dài) | 400 / 500 | 1.55 | Mô tả, phương án trả lời, thông báo |
| `table` / `control` | 14px | 400 / 500 | 1.45 | Ô bảng dữ liệu, nhãn ô nhập, nội dung nút bấm |
| `meta` (chú thích) | 12px - 13px | 400 / 500 | 1.40 | Ngày giờ, nhãn trạng thái, ghi chú phụ dưới tiêu đề |

- Quy tắc chữ:
  - Không viết HOA cả câu ở tiêu đề trang, tiêu đề thẻ hay nhãn phụ (bỏ `uppercase` + `tracking-wider/widest`; chỉ được giữ ở tiêu đề cột bảng nếu thật cần phân tách).
  - Mọi con số thống kê, điểm trung bình, số lượt nộp, MSSV và ngày giờ dùng `font-variant-numeric: tabular-nums`.
  - Độ rộng dòng đọc văn bản giới hạn trong khoảng 65ch - 75ch.
  - Định dạng số thập phân theo chuẩn tiếng Việt dùng dấu phẩy (ví dụ `4,56`).

## Color

- Strategy: Lấy màu xanh lá DLU (`#1B4D3E`) từ nhận diện chính thức làm màu chủ đạo duy nhất trên nền trắng và xám rất nhạt. Loại bỏ hoàn toàn màu vàng trang trí (`dlu-accent` / `dlu-gold`), loại bỏ gradient (`bg-gradient-*`) và không dùng tím/chàm.
- Distribution: 60% bề mặt trắng & xám nhạt (`#FFFFFF`, `#F6F7F6`) / 30% chữ tối & viền trung tính (`#181D1B`, `#4B5551`, `#E1E5E3`) / 10% xanh lá DLU (`#1B4D3E`) và màu ngữ nghĩa cảnh báo/lỗi.
- Palette (role -> OKLCH | hex):
  - `brand-800` (hover nút chính): `oklch(0.316 0.051 168.5)` | `#123A2D`
  - `brand-700` (màu chính: header nhấn, nút chính, link): `oklch(0.382 0.060 170.3)` | `#1B4D3E`
  - `brand-600` (viền focus, trạng thái nhấn): `oklch(0.453 0.073 170.2)` | `#236350`
  - `brand-100` (viền mục đang chọn): `oklch(0.942 0.014 169.2)` | `#E3EFEA`
  - `brand-50` (nền mục đang chọn ở sidebar / ô chọn): `oklch(0.970 0.008 168.8)` | `#F0F7F4`
  - `surface-page` (nền trang chính và khung nội dung): `oklch(1.000 0.000 89.9)` | `#FFFFFF`
  - `surface-subtle` (nền sidebar sáng, đầu bảng, khối phụ): `oklch(0.975 0.002 145.6)` | `#F6F7F6`
  - `surface-hover` (hover dòng bảng, hover nút phụ): `oklch(0.953 0.003 165.1)` | `#EEF0EF`
  - `ink-primary` (chữ chính gần đen): `oklch(0.225 0.008 169.5)` | `#181D1B`
  - `ink-secondary` (chữ phụ, nhãn trường nhập): `oklch(0.439 0.014 169.7)` | `#4B5551`
  - `ink-muted` (chú thích, thời gian, dòng phụ): `oklch(0.531 0.015 166.7)` | `#646F6A`
  - `line-default` (viền khung, kẻ bảng 1px): `oklch(0.918 0.005 165.0)` | `#E1E5E3`
  - `line-strong` (viền ô nhập, viền nút phụ): `oklch(0.847 0.010 171.7)` | `#C7CFCC`
  - `success-700` / `success-50` / `success-200` (Đang mở, Đã nộp, Đã gửi, Đang học): `oklch(0.448 0.108 151.3)` | `#166534` trên nền `oklch(0.979 0.022 160.2)` | `#ECFDF3`, viền `oklch(0.925 0.081 156.0)` | `#BBF7D0`
  - `warn-700` / `warn-600` / `warn-50` / `warn-200` (Cảnh báo hạn, Bảo lưu, Mô phỏng): chữ `oklch(0.470 0.143 37.3)` | `#9A3412` hoặc `oklch(0.555 0.146 49.0)` | `#B45309` trên nền `oklch(0.980 0.016 73.7)` | `#FFF7ED`, viền `oklch(0.901 0.073 70.7)` | `#FED7AA`
  - `danger-700` / `danger-600` / `danger-50` / `danger-200` (Lỗi, Thôi học, Đã đóng, Xóa): `oklch(0.505 0.190 27.5)` | `#B91C1C` (`#DC2626` cho `danger-600` nút xóa/cảnh báo) trên nền `oklch(0.971 0.013 17.4)` | `#FEF2F2`, viền `oklch(0.885 0.059 18.3)` | `#FECACA`
- Kiểm tra độ tương phản đã đo (WCAG 2.2 AA yêu cầu >= 4.5:1):
  - `ink-primary` trên `surface-page`: `17.07:1` (PASS)
  - `ink-secondary` trên `surface-page`: `7.73:1` (PASS)
  - `ink-muted` trên `surface-page`: `5.22:1` / trên `surface-subtle`: `4.86:1` (PASS)
  - `surface-page` trên `brand-700`: `9.64:1` (PASS)
  - `brand-700` trên `brand-50`: `8.87:1` (PASS)
  - `success-700` trên `success-50`: `6.76:1` (PASS)
  - `warn-600` trên `surface-page`: `5.02:1` / trên `warn-50`: `4.73:1` (PASS)
  - `warn-700` trên `warn-50`: `6.88:1` (PASS)
  - `danger-700` trên `danger-50`: `5.91:1` / `surface-page` trên `danger-700`: `6.47:1` (PASS)
- Dark mode: Không áp dụng (`OVERRIDE: dark mode tokens -> light only [prose: mục 7.1 chỉ định nền trắng, vùng phụ xám rất nhạt, chữ gần đen]`).

## Spacing, radius, shadow

- Spacing base: `4px`, thang sử dụng: `4px` (1), `8px` (2), `12px` (3), `16px` (4), `24px` (6), `32px` (8), `48px` (12).
- Radius: Đúng 2 giá trị chuẩn, không bo tròn lớn (`rounded-2xl` / `rounded-3xl` bị cấm hoàn toàn):
  - `6px` (`rounded-control`): nút bấm, ô nhập liệu, thẻ chọn Likert, nhãn trạng thái (badge).
  - `8px` (`rounded-panel`): khung nội dung, hộp thoại, menu thả xuống, bảng dữ liệu.
- Shadow approach: Đường viền rõ (`1px solid #E1E5E3`), **không đổ bóng** trên khung thường, bảng hay nút. Chỉ cho phép đổ bóng nhẹ ở lớp phủ (hộp thoại và menu thả xuống): `0 8px 24px rgba(24, 29, 27, 0.08)`.

## Layout and composition

- Grid & width:
  - Trang đăng nhập `/login`: 1 cột căn giữa, rộng tối đa `420px`.
  - Luồng sinh viên (`/student/surveys`, `/survey/:id`): 1 cột nội dung tập trung, rộng tối đa `840px` cho danh sách phiếu và `720px` cho trang làm phiếu để đọc thoải mái trên cả di động lẫn máy tính.
  - Luồng cán bộ và quản trị (`/staff/*`, `/analytics/*`, `/admin/*`): bố cục 2 vùng trên desktop gồm sidebar trái cố định rộng `240px` (nền `#F6F7F6`, viền phải `1px #E1E5E3`) và vùng nội dung chính rộng tối đa `1200px`; trên di động sidebar chuyển thành thanh điều hướng gập gọn.
- Spacing rhythm: Gần nhau trong cùng nhóm (`8px-12px`), giãn rộng giữa các khối độc lập (`24px-32px`). Tiêu đề luôn có khoảng trống phía trên lớn hơn phía dưới.
- Signature layout move: Chuyển toàn bộ danh sách dài (danh sách phiếu của cán bộ, danh sách sinh viên, người dùng, nhật ký, lịch sử phản hồi) từ dạng thẻ rải rác sang **bảng dữ liệu** có phân cấp thao tác rõ (1 nút chính "Xem kết quả", các thao tác phụ nằm trong menu `⋯`).
- Bố cục cụ thể từng màn hình:
  - Header chung: chỉ giữ logo DLU, dòng "Trường Đại học Đà Lạt – Khoa Công nghệ Thông tin", tên "Khảo sát sinh viên", menu đơn giản cho sinh viên và khu tài khoản bên phải (kèm menu thả xuống nhỏ "Xem với vai trò: Admin" khi tài khoản có quyền gốc ADMIN). Bỏ hẳn thanh liên hệ màu tối phía trên cùng.
  - Trang đăng nhập `/login`: Logo, tên trường và khoa, tiêu đề "Khảo sát ý kiến sinh viên", 1 câu mô tả, nút "Đăng nhập với Google", dòng hỗ trợ liên hệ quản trị viên, và khối "Khảo sát này dùng để làm gì" tối đa 3 dòng chữ thường.
  - Trang sinh viên `/student/surveys`: Lời chào một dòng ("Chào [Họ tên]") và dòng phụ ("MSSV · Lớp · Khoa"); khối "Cần làm" xếp theo hạn gần nhất (hiển thị nhãn cam "còn X ngày/giờ" nếu còn dưới 72 giờ và nhãn "Đã gửi email nhắc lúc HH:mm DD/MM" chỉ khi có bản ghi `SENT` thật); khối "Đã nộp" thu gọn bên dưới. Không dùng `HeroBanner` hay hộp nhắc hạn màu vàng riêng.
  - Trang làm phiếu `/survey/:id`: Thanh tiến độ mảnh 3px ở đầu vùng cuộn; phần đầu ghi tên phiếu, đơn vị, hạn chót, mô tả; mỗi câu hỏi là một khối đánh số với dấu `*` cho câu bắt buộc; thang Likert dùng 5 ô số `1 2 3 4 5` trên một hàng ngang (chỉ ghi nhãn ở 2 đầu: "Rất không hài lòng" dưới 1 và "Rất hài lòng" dưới 5); cuối trang là 2 nút radio chọn danh tính đơn giản và nút "Gửi phiếu".
  - Trang thống kê `/analytics/:surveyId`: Đầu trang gồm tên phiếu + hai nút "Xuất Excel" / "Xuất PDF"; bên dưới lần lượt là bộ lọc (Công khai/Ẩn danh + dòng so sánh điểm trung bình, Lớp, Khóa), hàng 4 chỉ số dạng số đơn giản không icon, điểm theo nhóm tiêu chí (thanh tiến độ rộng đúng `điểm / 5 * 100%`), biểu đồ từng câu, và bảng lượt phản hồi.
  - Footer: 1-2 dòng gồm tên đơn vị, địa chỉ, email hỗ trợ (`it@dlu.edu.vn`, `khaosat@dlu.edu.vn`), dòng "Đồ án chuyên ngành – Khoa CNTT, 2026", và giữ duy nhất 1 lần khẩu hiệu "Thụ nhân – Khai phóng – Bản sắc".
- Responsive: Kiểm thử bắt buộc ở hai độ rộng chuẩn `1440px` (desktop) và `390px` (điện thoại). Không xuất hiện thanh cuộn ngang ngoài ý muốn; bảng chuyển thành danh sách dòng gọn trên `390px`.

## Components and states

- Button hierarchy (mỗi khối tối đa 1 nút chính):
  - Primary: Nền `#1B4D3E`, chữ `#FFFFFF`, hover `#123A2D`, active `#0F3126`.
  - Secondary: Nền `#FFFFFF`, viền `1px #C7CFCC`, chữ `#181D1B`, hover `#F6F7F6`.
  - Danger secondary / text: Nền `#FFFFFF` viền `#FECACA` chữ `#B91C1C`, hover `#FEF2F2` (hoặc nút xóa trong menu `⋯`).
  - Mọi nút đều chỉ rõ 5 trạng thái: default, hover, active, `focus-visible` (`box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #236350`), disabled (`opacity: 0.5`, `cursor: not-allowed`) và loading (spinner nhỏ + giữ nguyên kích thước tránh nhảy dòng). Không đổi `font-weight` khi hover/active.
- Inputs & forms:
  - Nhãn đặt rõ ràng phía trên ô nhập (`14px`, weight 500, `#4B5551`), không dùng placeholder thay nhãn.
  - Ô nhập cao tối thiểu `40px` (`44px` trên di động), viền `1px #C7CFCC`, focus chuyển viền `#1B4D3E` kèm ring `0 0 0 3px rgba(27, 77, 62, 0.14)`.
  - Kiểm tra hợp lệ inline ngay dưới ô nhập hoặc ngay dưới câu hỏi thiếu (giữ nguyên dữ liệu người dùng đã nhập).
- Tables:
  - Đầu bảng nền `#F6F7F6`, chữ `#4B5551` (`13px`, weight 600), kẻ ngang `1px #E1E5E3` (không kẻ lưới dọc dày).
  - Chữ căn trái, số liệu căn phải với `tabular-nums`, hover dòng `#EEF0EF`.
  - Trên màn hình `< 768px`, chuyển bảng sang dạng danh sách dòng gọn dễ đọc trên `390px`.
- Overlays (Modal & Menu `⋯`):
  - Hộp thoại có focus trap, đóng bằng phím `Escape` hoặc bấm nền ngoài, trả focus về nút mở khi đóng.
  - Menu `⋯` bung từ góc neo của nút bấm (`transform-origin`), không bị cắt bởi container `overflow-hidden`.
- Badges: Chỉ dùng cho 4 loại: trạng thái phiếu (Bản nháp / Đang mở / Đã đóng), danh tính (Công khai / Ẩn danh), trạng thái học tập (Đang học / Bảo lưu / Thôi học), và kết quả gửi email (Đã gửi / Mô phỏng / Lỗi). Các chỗ khác dùng chữ thường.
- Empty / Loading / Error states:
  - Empty: 1 dòng nêu trạng thái + 1 liên kết hoặc nút thực hiện bước tiếp theo (ví dụ: "Chưa có phiếu nào. Tạo phiếu đầu tiên").
  - Loading: Khung xương hoặc vòng xoay gọn kèm thông báo tĩnh.
  - Error: Hộp viền đỏ nhạt (`#FECACA` trên `#FEF2F2`), chữ `#B91C1C`, nêu rõ sự cố và hành động khắc phục (nút thử lại hoặc email liên hệ).

## Motion

- Duration scale: Chuyển màu/viền `120ms` (`--duration-fast`); mở/đóng hộp thoại và menu `150ms` (`--duration-normal`).
- Easing: `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`).
- What animates: Chỉ dùng chuyển màu/opacity nhẹ khi rê chuột và `transform`/`opacity` khi mở hộp thoại hoặc menu. Cấm hoàn toàn `hover:scale-*`, `animate-bounce`, `animate-pulse` trên badge/nút tĩnh, và cấm hiệu ứng xuất hiện tuần tự từng thẻ.
- Reduced motion: Bắt buộc hỗ trợ `@media (prefers-reduced-motion: reduce)` chuyển mọi dịch chuyển thành tĩnh hoặc mờ nhẹ tức thì.

## Iconography

- Set: `lucide-react` đồng bộ trên toàn bộ ứng dụng.
- Sizing & stroke: Kích thước `16px-18px` (`w-4 h-4` hoặc `w-[18px] h-[18px]`), nét đồng nhất `strokeWidth={1.75}`.
- Usage rules:
  - Chỉ đặt icon bên trong nút hành động và một số chỉ báo trạng thái cần phân biệt không phụ thuộc màu sắc.
  - Không đặt icon trước mọi tiêu đề trang, tiêu đề bảng hay mọi nhãn.
  - Bỏ hoàn toàn mọi icon emoji trong giao diện và console/test.
  - Mọi nút chỉ có icon (ví dụ nút `⋯`, nút đóng hộp thoại `X`) bắt buộc có `aria-label`.

## Imagery and illustration

- Mode: Chỉ sử dụng ảnh logo chính thức Trường Đại học Đà Lạt (`client/src/assets/dlu-logo.png`, `alt="Logo Trường Đại học Đà Lạt"`).
- Avoid: Loại bỏ `HeroBanner.jsx`, không sử dụng hình minh họa sinh từ AI hay ảnh stock trang trí.

## Dark mode

- Out of scope: Cổng khảo sát sử dụng duy nhất chế độ nền sáng (Light mode) để đảm bảo độ tương phản đồng nhất và tính chính thống của hệ thống hành chính học vụ.

## Accessibility

- Contrast: Mọi cặp chữ/nền đều đạt >= 4.5:1 (chữ thường) và >= 3:1 (thành phần giao diện, viền focus).
- Keyboard & Focus: Toàn bộ nút, liên kết, ô chọn radio/Likert, menu `⋯` và hộp thoại thao tác được bằng phím `Tab`, `Enter`, `Space`, `Escape`; vòng focus nhìn rõ (`#236350`) và không bị che bởi header/thanh tiến độ dính.
- Targets: Chiều cao nút bấm và ô chọn Likert >= `44px` trên di động (`390px`), tối thiểu `36px-40px` trên máy tính.
- Semantic HTML: Mỗi trang có đúng 1 `<main>`, `<header>`, `<nav>` (có `aria-label`), `<footer>`; thẻ `<html lang="vi">`; không dùng `<div onClick>` thay thế `<button>` hay `<a>`.
- Color independence: Mọi trạng thái đều đi kèm nhãn chữ rõ ràng, không chỉ dùng màu sắc để phân biệt.

## Copywriting rules (mục 7.4)

- Tiếng Việt chuẩn, câu ngắn, chỉ viết hoa chữ cái đầu câu và danh từ riêng.
- Nhãn nút bắt đầu bằng động từ: "Gửi phiếu", "Xuất Excel", "Nhập từ Excel", "Lưu thay đổi", "Tạo phiếu", "Xem kết quả".
- Thông báo hoàn thành dùng thì quá khứ, không dùng dấu chấm than và không thêm "thành công!": "Đã lưu thay đổi", "Đã gửi 7 email nhắc hạn".
- Thông báo lỗi: nêu chuyện gì xảy ra + hướng xử lý: "File thiếu cột Email. Tải file mẫu và điền lại.".
- Loại bỏ hoàn toàn các cụm chữ mang tính quảng cáo ("Khách quan & Minh bạch", "Bảo mật tuyệt đối", "Cổng xác thực SSO chính thức", "Cam kết bảo mật danh tính").

## Tokens (source of truth)

```css
:root {
  /* Typography */
  --font-sans: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;

  /* Brand (from DLU logo hue, restrained) */
  --color-brand-800: oklch(0.316 0.051 168.5); /* #123A2D */
  --color-brand-700: oklch(0.382 0.060 170.3); /* #1B4D3E */
  --color-brand-600: oklch(0.453 0.073 170.2); /* #236350 */
  --color-brand-100: oklch(0.942 0.014 169.2); /* #E3EFEA */
  --color-brand-50:  oklch(0.970 0.008 168.8); /* #F0F7F4 */

  /* Neutral surfaces & ink */
  --color-surface-page:   oklch(1.000 0.000 89.9);  /* #FFFFFF */
  --color-surface-subtle: oklch(0.975 0.002 145.6); /* #F6F7F6 */
  --color-surface-hover:  oklch(0.953 0.003 165.1); /* #EEF0EF */
  --color-ink-primary:    oklch(0.225 0.008 169.5); /* #181D1B */
  --color-ink-secondary:  oklch(0.439 0.014 169.7); /* #4B5551 */
  --color-ink-muted:      oklch(0.531 0.015 166.7); /* #646F6A */
  --color-line-default:   oklch(0.918 0.005 165.0); /* #E1E5E3 */
  --color-line-strong:    oklch(0.847 0.010 171.7); /* #C7CFCC */

  /* Semantic */
  --color-success-700: oklch(0.448 0.108 151.3); /* #166534 */
  --color-success-50:  oklch(0.979 0.022 160.2); /* #ECFDF3 */
  --color-success-200: oklch(0.925 0.081 156.0); /* #BBF7D0 */

  --color-warn-700: oklch(0.470 0.143 37.3); /* #9A3412 */
  --color-warn-600: oklch(0.555 0.146 49.0); /* #B45309 */
  --color-warn-50:  oklch(0.980 0.016 73.7); /* #FFF7ED */
  --color-warn-200: oklch(0.901 0.073 70.7); /* #FED7AA */

  --color-danger-700: oklch(0.505 0.190 27.5); /* #B91C1C */
  --color-danger-600: oklch(0.577 0.215 27.3); /* #DC2626 */
  --color-danger-50:  oklch(0.971 0.013 17.4); /* #FEF2F2 */
  --color-danger-200: oklch(0.885 0.059 18.3); /* #FECACA */

  /* Shape & depth */
  --radius-control: 6px;
  --radius-panel:   8px;
  --shadow-overlay: 0 8px 24px rgba(24, 29, 27, 0.08);

  /* Motion */
  --duration-fast:   120ms;
  --duration-normal: 150ms;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
}
```

- Adapter: Tailwind CSS v3 (`client/tailwind.config.js`), khai báo đầy đủ các nhóm `brand`, `surface`, `ink`, `line`, `success`, `warn`, `danger` và `borderRadius` (`control`, `panel`). Trong giai đoạn chuyển tiếp trước khi sửa giao diện ở Giai đoạn 8-9, nhóm màu `dlu` cũ được giữ lại tạm thời để các trang hiện tại không bị lỗi build và sẽ được dọn bỏ khi hoàn tất Giai đoạn 9.

## Cards and surfaces

- Khung nội dung dùng nền `#FFFFFF` hoặc `#F6F7F6` kèm viền `1px solid #E1E5E3` và bo góc `8px`, không đổ bóng.
- Tránh đặt khung lồng khung (trừ hộp tiêu chí nằm trong form làm bài đã tách khoảng cách rõ ràng).
- Các danh sách nhiều mục chuyển sang bảng phẳng viền ngang mảnh `1px #E1E5E3`.

## Slop audit (baseline trước khi sửa giao diện ở Giai đoạn 8-9)

- Ngày rà soát baseline: 2026-12-15 | Trạng thái: Ghi nhận các lỗi hiện có để xử lý dứt điểm tại Giai đoạn 8-10.
- Các lỗi P0/HIGH hiện hữu cần loại bỏ:
  - Sử dụng khoảng 74 emoji làm icon và trạng thái trên giao diện/console (kể cả trên 5 mức thang Likert).
  - Tiêu đề viết HOA cả câu, nhãn giãn chữ (`uppercase tracking-wider`) xuất hiện ~63 vị trí.
  - Dải trang trí `bg-gradient-*` trên đầu thẻ (8 file), bo tròn quá mức `rounded-2xl/3xl`, đổ bóng nặng `shadow-xl/2xl`, và `hover:scale-*` trên nút Likert.
  - Thanh topbar tối + sidebar xanh đậm + menu ngang lặp lại mục điều hướng.
  - Thanh tiến độ trong "Điểm theo nhóm tiêu chí" (`SurveyAnalyticsPage.jsx`) và câu chữ quảng cáo cần viết lại theo quy tắc 7.4.

## Changelog

- 2026-12-15: Khởi tạo `DESIGN.md` từ các câu trả lời chiến lược mục 7.1 và quy tắc mục 7.2-7.4 cho Giai đoạn 1.
