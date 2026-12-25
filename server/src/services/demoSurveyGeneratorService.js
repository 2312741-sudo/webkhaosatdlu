const db = require('../config/db');
const { logAction } = require('../utils/auditLogger');

/**
 * Băm chuỗi thành số nguyên 32-bit không dấu (FNV-1a) để seed PRNG ổn định
 */
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * PRNG Mulberry32 — kết quả tự nhiên, đa dạng và tái lập được
 */
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatSqlDateTime(dateObj) {
  return (
    `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())} ` +
    `${pad2(dateObj.getHours())}:${pad2(dateObj.getMinutes())}:${pad2(dateObj.getSeconds())}`
  );
}

function pickWeighted(rng, weights) {
  const total = weights.reduce((s, w) => s + w, 0);
  if (total <= 0) return 0;
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

function isStudentEligibleForTargets(student, targets) {
  if (!targets || targets.length === 0) return true;
  const facultyCode = String(student.faculty_code || '').trim().toUpperCase();
  const facultyId = student.faculty_id ? String(student.faculty_id) : '';
  const className = String(student.class_name || '').trim().toUpperCase();
  const academicYear = String(student.academic_year || '').trim().toUpperCase();

  return targets.some((t) => {
    const type = String(t.target_type || t.type || '').trim().toUpperCase();
    const val = String(t.target_value || t.value || '').trim().toUpperCase();
    if (type === 'ALL') return true;
    if (!val) return false;
    if (type === 'FACULTY') return val === facultyCode || val === facultyId;
    if (type === 'CLASS') return Boolean(className) && val === className;
    if (type === 'ACADEMIC_YEAR') return Boolean(academicYear) && val === academicYear;
    return false;
  });
}

function parseSurveyDate(val, fallback) {
  if (!val) return fallback;
  const normalized = String(val).includes('T') ? String(val) : String(val).replace(' ', 'T');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function buildCohortShift(academicYear) {
  switch (String(academicYear || '').toUpperCase()) {
    case 'K45':
      return -0.15;
    case 'K46':
      return -0.05;
    case 'K47':
      return 0.05;
    case 'K48':
      return 0.1;
    case 'K49':
      return 0.18;
    default:
      return 0;
  }
}

function generateLikertRating(rng, baseWeights, academicYear) {
  const shift = buildCohortShift(academicYear);
  const adjusted = baseWeights.map((w, idx) => {
    const score = idx + 1;
    const factor = 1 + shift * (score - 3) * 0.45;
    return Math.max(0.5, w * factor);
  });
  return pickWeighted(rng, adjusted) + 1;
}

function generateSyntheticIp(rng) {
  const octet3 = 10 + Math.floor(rng() * 40);
  const octet4 = 2 + Math.floor(rng() * 250);
  return `10.14.${octet3}.${octet4}`;
}

const TEXT_POOLS = {
  'dlu-cntt-giangday-hk2-2026': [
    'Giảng viên giảng dạy rất dễ hiểu, ví dụ thực tế gắn liền với dự án doanh nghiệp.',
    'Mong Khoa cập nhật thêm các phần mềm và IDE phiên bản mới trên phòng máy A27 và A28.',
    'Đề cương môn học rõ ràng, tài liệu trên hệ thống LMS đầy đủ và cập nhật đúng tiến độ.',
    'Nên tăng thêm thời lượng bài tập thực hành lab cho các học phần lập trình web và cơ sở dữ liệu.',
    'Thầy cô nhiệt tình giải đáp thắc mắc cả trên lớp lẫn qua email và nhóm trao đổi học phần.',
    'Tốc độ mạng wifi ở dãy nhà A28 đôi lúc hơi chậm vào giờ cao điểm buổi chiều.',
    'Hình thức chấm điểm kết hợp giữa bài tập nhóm và đồ án cuối kỳ giúp rèn kỹ năng làm việc nhóm tốt.',
    'Nên có thêm hướng dẫn chi tiết về chuẩn code, Git và cách viết báo cáo kỹ thuật.',
    'Phòng máy tầng 2 cần bổ sung thêm ổ cắm điện cho sinh viên mang laptop cá nhân.',
    'Nội dung học phần chuyên ngành bám sát xu hướng công nghệ mới như Docker, REST API và React.',
    'Đề nghị công bố rubric đánh giá đồ án sớm hơn để sinh viên chủ động phân chia công việc.',
    'Tài liệu tham khảo tiếng Anh rất hay, mong thầy cô giới thiệu thêm bản tóm tắt tiếng Việt.',
    'Các buổi demo sản phẩm cuối kỳ tạo động lực học tập và giúp tự tin thuyết trình hơn.',
    'Nên bố trí thêm buổi phụ đạo trước kỳ thi cho sinh viên năm nhất và năm hai.',
    'Thời khóa biểu giữa các môn thực hành khá hợp lý, ít bị trùng lịch phòng máy.',
    'Cần cải thiện âm thanh micro và máy chiếu ở một số phòng học lý thuyết lớn.',
    'Đánh giá cao sự công tâm, minh bạch trong phản hồi và nhận xét bài tập lớn của giảng viên.',
    'Rất hài lòng với tinh thần hỗ trợ của trợ giảng trong các ca thực hành buổi sáng.',
    'Nên tổ chức thêm buổi chia sẻ kinh nghiệm học tốt môn cấu trúc dữ liệu và giải thuật.',
    'Một số câu hỏi trong ngân hàng đề thi hơi dài so với thời gian làm bài 60 phút.',
    'Mong Khoa duy trì việc quay video hướng dẫn cài đặt môi trường cho sinh viên tự ôn tập.'
  ],
  'dlu-an-danh-moi-truong-hoc-tap-2026': [
    'Môi trường học tập ở Khoa thân thiện, các bạn trong lớp sẵn sàng hỗ trợ nhau làm bài tập nhóm.',
    'Đôi khi khối lượng đồ án dồn vào cùng 2 tuần cuối kỳ khiến sinh viên khá áp lực.',
    'Cố vấn học tập giải đáp nhanh về quy chế đăng ký học phần và tín chỉ.',
    'Mong nhà trường mở rộng thêm không gian tự học yên tĩnh có ổ cắm điện vào mùa thi.',
    'Em cảm thấy thoải mái khi được góp ý ẩn danh về những vấn đề khó nói trên lớp.',
    'Áp lực lớn nhất hiện tại là cân bằng giữa việc học trên trường và tự trau dồi ngoại ngữ.',
    'Cần thông báo lịch thi và hạn nộp bài tập lớn sớm hơn để sinh viên sắp xếp thời gian.',
    'Hoạt động tư vấn tâm lý học đường rất cần thiết, mong trường truyền thông rộng rãi hơn.',
    'Một số thành viên làm việc nhóm chưa đều, mong có mẫu đánh giá đóng góp rõ ràng hơn.',
    'Cố vấn học tập rất tâm lý, luôn nhắc nhở kịp thời về tiến độ tích lũy tín chỉ.',
    'Không khí lớp học tích cực, giảng viên luôn lắng nghe phản hồi mà không tạo áp lực.',
    'Nên có thêm kênh ẩn danh định kỳ để sinh viên chia sẻ khó khăn về học phí và học bổng.',
    'Các buổi sinh hoạt lớp đầu kỳ giúp sinh viên mới nhanh chóng hòa nhập với môi trường DLU.',
    'Mong trường giảm bớt tình trạng xếp nhiều môn có bài tập lớn vào chung một học kỳ.',
    'Rất mong có thêm góc thảo luận nhóm nhỏ mà không ảnh hưởng khu vực đọc yên tĩnh.',
    'Tinh thần đoàn kết giữa các khóa K46, K47, K48, K49 khá tốt thông qua các buổi học nhóm.',
    'Hài lòng với cách cố vấn học tập hướng dẫn lộ trình chọn môn tự chọn theo định hướng nghề nghiệp.',
    'Đôi khi em hơi ngại hỏi trực tiếp trên lớp đông, hình thức hỏi đáp ẩn danh rất hữu ích.',
    'Khu vực ghế đá và wifi ngoài trời quanh khu A27 rất dễ chịu để ôn bài buổi sáng.',
    'Cần cải thiện tốc độ phản hồi khi sinh viên gửi email hỏi về lịch thực tập và xét tốt nghiệp.'
  ],
  'dlu-thuc-tap-nghe-nghiep-k46-k47-2026': [
    'Rất mong Khoa mời thêm các công ty phần mềm tại TP.HCM và Đà Nẵng về phỏng vấn trực tiếp.',
    'Em muốn có thêm buổi review CV và phỏng vấn thử (mock interview) trước kỳ thực tập.',
    'Danh sách doanh nghiệp tiếp nhận thực tập nên được công bố sớm hơn khoảng 1-2 tháng.',
    'Sinh viên cần được hướng dẫn rõ hơn về quy trình viết nhật ký và báo cáo thực tập tốt nghiệp.',
    'Nên tổ chức thêm hội thảo về vị trí Backend Node.js/Java và kiểm thử phần mềm tự động.',
    'Nhiều bạn quan tâm đến chương trình thực tập hybrid hoặc làm việc từ xa có mentor hướng dẫn.',
    'Các anh chị cựu sinh viên chia sẻ kinh nghiệm làm việc thực tế rất gần gũi và thiết thực.',
    'Mong Khoa hỗ trợ giới thiệu thêm các dự án mã nguồn mở hoặc freelance để sinh viên tích lũy portfolio.',
    'Cần thêm chuyên đề rèn luyện kỹ năng tiếng Anh chuyên ngành CNTT phục vụ phỏng vấn.',
    'Tôi định hướng theo mảng Data Engineering và AI, mong có thêm doanh nghiệp đúng lĩnh vực.',
    'Workshop về Docker, CI/CD và cloud cơ bản sẽ giúp sinh viên tự tin hơn khi đi thực tập.',
    'Rất hài lòng với buổi định hướng nghề nghiệp vừa qua, thông tin lương và lộ trình rất thực tế.',
    'Nên tạo nhóm kết nối cựu sinh viên CNTT DLU theo từng mảng Web, Mobile, QA và DevOps.',
    'Thời lượng thực tập hiện tại phù hợp để làm quen với quy trình Scrum/Agile tại công ty.',
    'Em mong trường hỗ trợ xác nhận giấy giới thiệu thực tập online nhanh gọn hơn.',
    'Nên có bài kiểm tra đánh giá năng lực đầu vào giả lập giống bài test của các công ty công nghệ.',
    'Mong Khoa hợp tác thêm với các startup công nghệ tại Đà Lạt để sinh viên có lựa chọn gần trường.',
    'Rất cần buổi hướng dẫn kỹ năng trình bày dự án cá nhân trên GitHub chuyên nghiệp.',
    'Thông tin tuyển dụng thực tập trên fanpage Khoa khá đều, nên phân loại theo yêu cầu kỹ năng.',
    'Cảm ơn Khoa đã tạo điều kiện cho sinh viên khóa trên tiếp cận sớm với thị trường lao động.'
  ],
  'dlu-doan-hoi-clb-cntt-2026-closed': [
    'Các buổi sinh hoạt chuyên đề của CLB Tin học rất bổ ích, giúp làm quen thêm nhiều bạn cùng sở thích.',
    'Công tác tổ chức cuộc thi lập trình và Hackathon năm nay rất chuyên nghiệp và sôi nổi.',
    'Mong Đoàn - Hội đăng thông báo hoạt động sớm hơn ít nhất 1 tuần để sinh viên sắp xếp lịch học.',
    'Nên tăng thêm các workshop thực hành ngắn buổi tối cuối tuần thay vì chỉ tổ chức hội thảo lý thuyết.',
    'Điểm rèn luyện được cập nhật khá minh bạch và nhanh chóng sau mỗi chương trình.',
    'Các hoạt động tình nguyện và giao lưu thể thao tạo sự gắn kết rất tốt giữa các lớp CTK.',
    'Mong có thêm sân chơi về thiết kế UI/UX, AI sáng tạo và an toàn thông tin cho năm nhất.',
    'Đội ngũ tình nguyện viên hỗ trợ check-in và hướng dẫn sinh viên rất nhiệt tình.',
    'Nên đa dạng hóa hình thức đăng ký tham gia trực tuyến và điểm danh bằng mã QR.',
    'Buổi giao lưu chào đón tân sinh viên K49 rất ấm cúng và để lại nhiều ấn tượng đẹp.',
    'Mong CLB tổ chức nhóm học kèm lập trình căn bản cho các bạn mới bắt đầu.',
    'Phần thưởng và giấy chứng nhận cuộc thi học thuật nên được trao gọn gàng, đúng hẹn hơn.',
    'Rất thích chuỗi talkshow chia sẻ kinh nghiệm thực chiến từ các anh chị khóa trên.',
    'Cần cải thiện khâu truyền thông trên Zalo/Email để không bỏ sót sinh viên ở các lớp ít hoạt động.',
    'Không khí các giải bóng đá, cầu lông Khoa CNTT rất công bằng và hào hứng.',
    'Mong năm sau tiếp tục duy trì mô hình đội nhóm dự án nhỏ trong CLB Tin học.',
    'Các hoạt động văn nghệ và hội trại giúp giảm căng thẳng rất nhiều sau kỳ thi giữa kỳ.',
    'Đánh giá cao sự nhiệt huyết của Ban chấp hành Đoàn Khoa và Ban chủ nhiệm CLB.',
    'Nên mở thêm khảo sát góp ý sau từng sự kiện lớn để cải thiện cho lần tổ chức tiếp theo.',
    'Hoạt động hỗ trợ học bổng và khuyến học của Hội sinh viên rất ý nghĩa.'
  ],
  'dlu-cntt-hk1-2025': [
    'Phòng máy A28 hoạt động ổn định, mong Khoa thay mới thêm một số chuột và bàn phím cũ.',
    'Thầy cô nhiệt tình, bài giảng có nhiều ví dụ minh họa dễ tiếp thu.',
    'Văn phòng Khoa hỗ trợ xác nhận giấy tờ sinh viên nhanh và thân thiện.',
    'Mong có thêm lớp chuyên đề về AI, Docker và kiểm thử tự động trong học kỳ tới.',
    'Hệ thống mạng wifi tại giảng đường thỉnh thoảng chập chờn khi cả lớp cùng truy cập.',
    'Tài liệu học phần đầy đủ trên cổng đào tạo, rất thuận tiện khi ôn tập.',
    'Nên bổ sung thêm máy chiếu độ sáng cao tại các phòng học buổi sáng bị chói nắng.',
    'Mong Khoa duy trì tổ chức thêm các buổi workshop kết nối doanh nghiệp.',
    'Các ca thực hành được phân bổ hợp lý, trợ giảng hỗ trợ kịp thời khi gặp lỗi cài đặt.',
    'Rất hài lòng với chất lượng đào tạo và sự quan tâm của Khoa CNTT.'
  ],
  'dlu-thuvien-2025': [
    'Không gian tự học rất yên tĩnh và thoáng mát, thích hợp để ôn thi.',
    'Mong thư viện bổ sung thêm ổ cắm điện ở các bàn học dọc cửa sổ.',
    'Giáo trình chuyên ngành CNTT phong phú nhưng cần cập nhật thêm các đầu sách mới về AI và Cloud.',
    'Thủ tục mượn trả sách nhanh chóng, cô chú thủ thư rất nhiệt tình hướng dẫn.',
    'Mùa thi thư viện khá đông, mong nhà trường mở rộng thêm giờ phục vụ buổi tối.',
    'Hệ thống tra cứu sách online dễ dùng, có thể kiểm tra tình trạng còn sách trước khi đến.',
    'Ánh sáng và bàn ghế tại khu vực tự học rất thoải mái.',
    'Rất thích không gian xanh xung quanh thư viện DLU, học tập rất dễ tập trung.'
  ]
};

const DEMO_SURVEY_DEFINITIONS = [
  {
    access_token: 'dlu-cntt-giangday-hk2-2026',
    title: 'Khảo sát chất lượng giảng dạy và học phần chuyên ngành CNTT (HK2 2025 - 2026)',
    description: 'Khảo sát định kỳ đánh giá nội dung học phần, phương pháp giảng dạy, cơ sở vật chất thực hành và hình thức kiểm tra đánh giá các môn chuyên ngành Khoa Công nghệ Thông tin.',
    status: 'PUBLISHED',
    is_anonymous: 0,
    scope: 'FACULTY_CNTT',
    startOffsetDays: -25,
    endOffsetDays: 20,
    targets: [{ target_type: 'FACULTY', target_value: 'CNTT' }],
    participationRate: 0.82,
    anonChoiceRate: 0.35,
    reminder_enabled: 1,
    reminder_offsets: '72,24,3',
    questions: [
      {
        text: 'Nội dung học phần chuyên ngành cập nhật kịp thời với xu hướng công nghệ và thực tế doanh nghiệp?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Nội dung môn học',
        weights: [2, 6, 18, 40, 34]
      },
      {
        text: 'Phương pháp giảng dạy và giải thích của giảng viên giúp bạn dễ nắm bắt kiến thức trọng tâm?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Phương pháp giảng dạy',
        weights: [2, 5, 16, 41, 36]
      },
      {
        text: 'Thời lượng và điều kiện phòng máy thực hành đáp ứng tốt yêu cầu bài tập lab và đồ án?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Thực hành & Phòng máy',
        weights: [4, 11, 27, 36, 22]
      },
      {
        text: 'Hình thức kiểm tra, đánh giá học phần (giữa kỳ, đồ án, thi cuối kỳ) rõ ràng và công bằng?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Đánh giá học phần',
        weights: [2, 6, 19, 43, 30]
      },
      {
        text: 'Hình thức học tập nào mang lại hiệu quả tiếp thu cao nhất đối với bạn?',
        type: 'SINGLE_CHOICE',
        required: 1,
        category: 'Phương pháp học tập',
        options: [
          'Học qua dự án thực tế / đồ án nhóm',
          'Thực hành trực tiếp tại phòng máy (Lab)',
          'Giảng lý thuyết kết hợp ví dụ minh họa trên lớp',
          'Tự học qua video và tài liệu LMS'
        ],
        optionWeights: [38, 32, 20, 10]
      },
      {
        text: 'Bạn gặp khó khăn nhiều nhất ở khâu nào khi học các môn chuyên ngành CNTT? (Chọn tối đa 3)',
        type: 'MULTIPLE_CHOICE',
        required: 0,
        category: 'Khó khăn học tập',
        options: [
          'Khối lượng đồ án dồn vào cuối học kỳ',
          'Tài liệu chuyên ngành tiếng Anh khó đọc hiểu',
          'Cấu hình máy hoặc tốc độ mạng tại phòng thực hành',
          'Cần thêm thời gian hướng dẫn sửa lỗi trực tiếp',
          'Phối hợp công việc khi làm bài tập nhóm'
        ],
        optionWeights: [34, 24, 18, 22, 26]
      },
      {
        text: 'Góp ý cụ thể của bạn để nâng cao chất lượng giảng dạy trong học kỳ tới:',
        type: 'TEXT',
        required: 0,
        category: 'Góp ý tự luận'
      }
    ]
  },
  {
    access_token: 'dlu-an-danh-moi-truong-hoc-tap-2026',
    title: 'Khảo sát ẩn danh về áp lực học tập, môi trường lớp học và hỗ trợ cố vấn học tập',
    description: 'Khảo sát hoàn toàn ẩn danh nhằm lắng nghe phản hồi trung thực của sinh viên về khối lượng học tập, không khí lớp học và công tác cố vấn học tập tại Trường Đại học Đà Lạt. Hệ thống không ghi nhận địa chỉ IP và không hiển thị danh tính người nộp.',
    status: 'PUBLISHED',
    is_anonymous: 1,
    scope: 'ALL',
    startOffsetDays: -20,
    endOffsetDays: 15,
    targets: [{ target_type: 'ALL', target_value: 'ALL' }],
    participationRate: 0.76,
    anonChoiceRate: 1.0,
    reminder_enabled: 1,
    reminder_offsets: '72,24,3',
    questions: [
      {
        text: 'Mức độ áp lực học tập và khối lượng bài tập hiện tại phù hợp với khả năng của bạn?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Áp lực học tập',
        weights: [5, 13, 30, 34, 18]
      },
      {
        text: 'Cố vấn học tập sẵn sàng hỗ trợ và tư vấn kịp thời về kế hoạch học tập, tín chỉ?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Cố vấn học tập',
        weights: [3, 7, 20, 40, 30]
      },
      {
        text: 'Bạn cảm thấy an toàn, được tôn trọng và thoải mái khi trao đổi trong môi trường lớp học?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Môi trường lớp học',
        weights: [2, 5, 15, 42, 36]
      },
      {
        text: 'Yếu tố nào gây áp lực lớn nhất cho bạn trong học kỳ hiện tại?',
        type: 'SINGLE_CHOICE',
        required: 1,
        category: 'Nguyên nhân áp lực',
        options: [
          'Nhiều đồ án và bài kiểm tra trùng thời điểm',
          'Áp lực chuẩn đầu ra ngoại ngữ (tiếng Anh)',
          'Lo lắng về định hướng nghề nghiệp và việc làm',
          'Cân bằng giữa việc học và sinh hoạt / làm thêm',
          'Chưa tìm được phương pháp học đại học hiệu quả'
        ],
        optionWeights: [34, 21, 22, 14, 9]
      },
      {
        text: 'Bạn mong muốn nhà trường và Khoa tăng cường hoạt động hỗ trợ nào? (Chọn tối đa 3)',
        type: 'MULTIPLE_CHOICE',
        required: 0,
        category: 'Hỗ trợ sinh viên',
        options: [
          'Tư vấn tâm lý học đường định kỳ và bảo mật',
          'Phụ đạo học thuật miễn phí từ sinh viên khóa trên',
          'Mở rộng không gian tự học buổi tối và mùa thi',
          'Hướng dẫn kỹ năng quản lý thời gian, giảm căng thẳng',
          'Minh bạch sớm thông tin học bổng và hỗ trợ tài chính'
        ],
        optionWeights: [20, 26, 32, 22, 28]
      },
      {
        text: 'Chia sẻ ẩn danh hoặc đề xuất thêm của bạn gửi đến Khoa và Nhà trường:',
        type: 'TEXT',
        required: 0,
        category: 'Góp ý ẩn danh'
      }
    ]
  },
  {
    access_token: 'dlu-thuc-tap-nghe-nghiep-k46-k47-2026',
    title: 'Khảo sát nhu cầu thực tập doanh nghiệp và định hướng nghề nghiệp (Khóa K46 - K47)',
    description: 'Khảo sát dành riêng cho sinh viên năm 3 và năm 4 (Khóa K46, K47) nhằm hỗ trợ kết nối doanh nghiệp, tổ chức ngày hội việc làm và bồi dưỡng kỹ năng ứng tuyển phù hợp.',
    status: 'PUBLISHED',
    is_anonymous: 0,
    scope: 'FACULTY_CNTT',
    startOffsetDays: -18,
    endOffsetDays: 25,
    targets: [
      { target_type: 'ACADEMIC_YEAR', target_value: 'K46' },
      { target_type: 'ACADEMIC_YEAR', target_value: 'K47' }
    ],
    participationRate: 0.84,
    anonChoiceRate: 0.30,
    reminder_enabled: 1,
    reminder_offsets: '72,24,3',
    questions: [
      {
        text: 'Bạn đánh giá thế nào về thông tin định hướng nghề nghiệp mà Khoa đã cung cấp?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Định hướng nghề nghiệp',
        weights: [2, 8, 22, 42, 26]
      },
      {
        text: 'Các hoạt động kết nối doanh nghiệp, hội thảo tuyển dụng hiện tại đáp ứng tốt nhu cầu của bạn?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Kết nối doanh nghiệp',
        weights: [3, 10, 26, 38, 23]
      },
      {
        text: 'Mức độ tự tin của bạn về kỹ năng viết CV, GitHub portfolio và phỏng vấn xin thực tập?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Kỹ năng ứng tuyển',
        weights: [5, 14, 32, 33, 16]
      },
      {
        text: 'Lĩnh vực nghề nghiệp CNTT nào bạn ưu tiên ứng tuyển thực tập nhất?',
        type: 'SINGLE_CHOICE',
        required: 1,
        category: 'Định hướng chuyên môn',
        options: [
          'Phát triển Web Fullstack (React, Node.js, Java, .NET)',
          'Phát triển ứng dụng Di động (Flutter, React Native)',
          'Dữ liệu & Trí tuệ nhân tạo (Data / AI / ML)',
          'Kiểm thử phần mềm (QA / QC / Automation Test)',
          'Hạ tầng, Đám mây & An toàn thông tin (DevOps / Security)'
        ],
        optionWeights: [38, 16, 20, 14, 12]
      },
      {
        text: 'Bạn muốn tham gia hoạt động chuẩn bị thực tập nào trước kỳ kiến tập? (Chọn tối đa 3)',
        type: 'MULTIPLE_CHOICE',
        required: 0,
        category: 'Kỹ năng cần bổ sung',
        options: [
          'Sửa CV 1-1 và phỏng vấn thử với doanh nghiệp',
          'Ngày hội việc làm và phỏng vấn trực tiếp tại trường',
          'Workshop quy trình làm việc Agile/Scrum và Git thực tế',
          'Chia sẻ kinh nghiệm từ cựu sinh viên Khoa CNTT',
          'Tập huấn tiếng Anh giao tiếp trong phỏng vấn IT'
        ],
        optionWeights: [32, 36, 26, 24, 22]
      },
      {
        text: 'Đề xuất doanh nghiệp, vị trí thực tập hoặc mong muốn khác của bạn:',
        type: 'TEXT',
        required: 0,
        category: 'Đề xuất'
      }
    ]
  },
  {
    access_token: 'dlu-doan-hoi-clb-cntt-2026-closed',
    title: 'Khảo sát tổng kết hoạt động Đoàn - Hội, CLB Tin học và phong trào sinh viên CNTT',
    description: 'Khảo sát đã kết thúc nhằm tổng kết chất lượng tổ chức các chương trình học thuật, cuộc thi lập trình, hoạt động tình nguyện và phong trào sinh viên Khoa CNTT trong năm học vừa qua.',
    status: 'CLOSED',
    is_anonymous: 0,
    scope: 'FACULTY_CNTT',
    startOffsetDays: -45,
    endOffsetDays: -5,
    targets: [{ target_type: 'FACULTY', target_value: 'CNTT' }],
    participationRate: 0.88,
    anonChoiceRate: 0.28,
    reminder_enabled: 0,
    reminder_offsets: '72,24,3',
    questions: [
      {
        text: 'Các hoạt động học thuật (CLB Tin học, cuộc thi lập trình, workshop) mang lại kiến thức thiết thực?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Hoạt động học thuật',
        weights: [1, 5, 16, 40, 38]
      },
      {
        text: 'Công tác tổ chức, truyền thông và cập nhật điểm rèn luyện diễn ra rõ ràng, đúng tiến độ?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Công tác tổ chức',
        weights: [2, 6, 18, 42, 32]
      },
      {
        text: 'Mức độ hài lòng chung của bạn đối với các phong trào Đoàn - Hội Khoa CNTT năm qua?',
        type: 'LIKERT_5',
        required: 1,
        category: 'Mức độ hài lòng chung',
        weights: [1, 4, 15, 43, 37]
      },
      {
        text: 'Loại hình hoạt động nào bạn yêu thích và tham gia tích cực nhất?',
        type: 'SINGLE_CHOICE',
        required: 1,
        category: 'Loại hình yêu thích',
        options: [
          'Cuộc thi lập trình / Hackathon / Học thuật',
          'Workshop kỹ năng và giao lưu doanh nghiệp',
          'Hoạt động tình nguyện và cộng đồng',
          'Văn nghệ, thể thao và hội trại truyền thống'
        ],
        optionWeights: [30, 34, 18, 18]
      },
      {
        text: 'Bạn mong muốn năm học tới Đoàn - Hội mở rộng thêm mảng hoạt động nào? (Chọn tối đa 3)',
        type: 'MULTIPLE_CHOICE',
        required: 0,
        category: 'Định hướng năm tới',
        options: [
          'Nhóm kèm cặp lập trình căn bản cho tân sinh viên',
          'Câu lạc bộ chuyên sâu về AI & Thiết kế UI/UX',
          'Giải đấu thể thao điện tử và giao lưu giữa các khóa',
          'Chương trình gây quỹ học bổng cho sinh viên khó khăn',
          'Buổi hướng dẫn kỹ năng thuyết trình và làm việc nhóm'
        ],
        optionWeights: [30, 28, 18, 22, 24]
      },
      {
        text: 'Nhận xét hoặc đề xuất cho hoạt động Đoàn - Hội, CLB Tin học năm học tới:',
        type: 'TEXT',
        required: 0,
        category: 'Góp ý tự luận'
      }
    ]
  }
];

const EXISTING_SURVEY_TOKENS = [
  { access_token: 'dlu-cntt-hk1-2025', participationRate: 0.75, anonChoiceRate: 0.30 },
  { access_token: 'dlu-thuvien-2025', participationRate: 0.75, anonChoiceRate: 0.30 }
];

class DemoSurveyGeneratorService {
  getDefaultLikertWeights(questionIndex) {
    const presets = [
      [2, 6, 19, 41, 32],
      [2, 5, 17, 42, 34],
      [1, 4, 15, 42, 38],
      [2, 7, 20, 41, 30]
    ];
    return presets[questionIndex % presets.length];
  }

  getDefaultOptionWeights(count) {
    const weights = [];
    for (let i = 0; i < count; i++) {
      weights.push(Math.max(10, 32 - i * 5));
    }
    return weights;
  }

  /**
   * Tạo các khảo sát mẫu mới và sinh dữ liệu phản hồi (công khai + ẩn danh)
   * dựa trên toàn bộ sinh viên đang học trong CSDL hiện tại.
   * Idempotent: không tạo trùng khảo sát, không ghi đè phản hồi đã có.
   */
  async generateDemoSurveysAndResponses(actorUser = null) {
    const students = db.query(`
      SELECT u.id, u.student_code, u.full_name, u.faculty_id, u.class_name, u.academic_year,
             UPPER(COALESCE(f.code, '')) as faculty_code
      FROM users u
      LEFT JOIN faculties f ON u.faculty_id = f.id
      WHERE u.role = 'STUDENT' AND u.is_active = 1 AND COALESCE(u.enrollment_status, 'STUDYING') = 'STUDYING'
      ORDER BY u.id ASC
    `);

    if (!students.length) {
      throw {
        statusCode: 400,
        message: 'Chưa có sinh viên đang học nào trong danh sách. Hãy nhập danh sách sinh viên trước.'
      };
    }

    // Xác định người tạo khảo sát
    let creatorId = actorUser?.id || null;
    if (!creatorId) {
      const fallbackCreator = db.get("SELECT id FROM users WHERE role IN ('ADMIN', 'STAFF') ORDER BY CASE WHEN role = 'ADMIN' THEN 0 ELSE 1 END, id ASC LIMIT 1");
      creatorId = fallbackCreator?.id || null;
    }
    if (!creatorId) {
      throw { statusCode: 400, message: 'Không tìm thấy tài khoản Quản trị viên hoặc Cán bộ để gán người tạo khảo sát.' };
    }

    const cnttFaculty = db.get("SELECT id FROM faculties WHERE UPPER(code) = 'CNTT' LIMIT 1");
    const cnttFacultyId = cnttFaculty ? cnttFaculty.id : null;

    const nowMs = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    let surveysCreated = 0;
    let surveysUpdated = 0;
    let totalResponsesAdded = 0;
    let totalPublicAdded = 0;
    let totalAnonymousAdded = 0;
    const details = [];

    db.transaction((tx) => {
      const insertSurveyStmt = tx.db.prepare(`
        INSERT INTO surveys (
          title, description, created_by, faculty_id, status,
          start_time, end_time, is_anonymous, reminder_enabled, reminder_offsets, access_token
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertTargetStmt = tx.db.prepare(`
        INSERT INTO survey_targets (survey_id, target_type, target_value)
        VALUES (?, ?, ?)
      `);
      const insertQuestionStmt = tx.db.prepare(`
        INSERT INTO questions (survey_id, question_text, question_type, is_required, order_index, category)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      const insertOptionStmt = tx.db.prepare(`
        INSERT INTO question_options (question_id, option_text, score_value, order_index)
        VALUES (?, ?, ?, ?)
      `);
      const insertResponseStmt = tx.db.prepare(`
        INSERT INTO survey_responses (survey_id, student_id, submitted_at, completion_time_seconds, ip_address, is_anonymous)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      const insertAnswerStmt = tx.db.prepare(`
        INSERT INTO answers (response_id, question_id, selected_option_id, selected_option_ids_json, rating_value, text_answer)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      const populateResponsesForSurvey = (surveyRow, targets, questionDefs, config) => {
        const surveyId = surveyRow.id;
        const surveyForcedAnon = Boolean(surveyRow.is_anonymous);
        const existingStudentIds = new Set(
          tx.query('SELECT student_id FROM survey_responses WHERE survey_id = ? AND student_id IS NOT NULL', [surveyId])
            .map((r) => Number(r.student_id))
        );

        const eligibleStudents = students.filter((st) => isStudentEligibleForTargets(st, targets));
        const textPool = TEXT_POOLS[surveyRow.access_token] || TEXT_POOLS['dlu-cntt-giangday-hk2-2026'];

        const startDate = parseSurveyDate(surveyRow.start_time, new Date(nowMs - 20 * dayMs));
        const rawEndDate = parseSurveyDate(surveyRow.end_time, new Date(nowMs));
        const maxSubmitMs = Math.min(rawEndDate.getTime(), nowMs - 5 * 60 * 1000);
        const minSubmitMs = Math.min(startDate.getTime(), maxSubmitMs - 3600 * 1000);
        const spanMs = Math.max(3600 * 1000, maxSubmitMs - minSubmitMs);

        let added = 0;
        let publicAdded = 0;
        let anonAdded = 0;

        for (const student of eligibleStudents) {
          if (existingStudentIds.has(Number(student.id))) continue;

          const rng = createRng(hashString(`${student.id}:${surveyRow.access_token}:v1`));
          if (rng() > config.participationRate) continue;

          const isAnon = surveyForcedAnon || rng() < config.anonChoiceRate;
          const submitMs = minSubmitMs + Math.floor(rng() * spanMs);
          const submittedAt = formatSqlDateTime(new Date(submitMs));
          const completionSeconds = 85 + Math.floor(rng() * 306); // 85..390 giây
          const ipAddress = isAnon ? null : generateSyntheticIp(rng);

          const respResult = insertResponseStmt.run(
            surveyId,
            student.id,
            submittedAt,
            completionSeconds,
            ipAddress,
            isAnon ? 1 : 0
          );
          const responseId = Number(respResult.lastInsertRowid);

          let likertIdx = 0;
          for (const q of questionDefs) {
            if (q.question_type === 'LIKERT_5') {
              const baseWeights = q._weights || this.getDefaultLikertWeights(likertIdx++);
              const rating = generateLikertRating(rng, baseWeights, student.academic_year);
              insertAnswerStmt.run(responseId, q.id, null, null, rating, null);
            } else if (q.question_type === 'SINGLE_CHOICE' && q.options && q.options.length > 0) {
              const weights = q._optionWeights && q._optionWeights.length === q.options.length
                ? q._optionWeights
                : this.getDefaultOptionWeights(q.options.length);
              const pickedIdx = pickWeighted(rng, weights);
              insertAnswerStmt.run(responseId, q.id, q.options[pickedIdx].id, null, null, null);
            } else if (q.question_type === 'MULTIPLE_CHOICE' && q.options && q.options.length > 0) {
              const maxPick = Math.min(3, q.options.length);
              const numPick = 1 + Math.floor(rng() * maxPick);
              const weights = q._optionWeights && q._optionWeights.length === q.options.length
                ? q._optionWeights
                : this.getDefaultOptionWeights(q.options.length);
              const pool = q.options.map((opt, idx) => ({ id: opt.id, w: weights[idx] }));
              const pickedIds = [];
              while (pickedIds.length < numPick && pool.length > 0) {
                const idx = pickWeighted(rng, pool.map((p) => p.w));
                pickedIds.push(pool[idx].id);
                pool.splice(idx, 1);
              }
              insertAnswerStmt.run(responseId, q.id, null, JSON.stringify(pickedIds), null, null);
            } else if (q.question_type === 'TEXT') {
              const shouldAnswer = Boolean(q.is_required) || rng() < 0.55;
              if (shouldAnswer) {
                const comment = textPool[Math.floor(rng() * textPool.length)];
                insertAnswerStmt.run(responseId, q.id, null, null, null, comment);
              }
            }
          }

          added++;
          if (isAnon) anonAdded++;
          else publicAdded++;
        }

        const totals = tx.get(`
          SELECT COUNT(*) as total,
                 SUM(CASE WHEN COALESCE(is_anonymous, 0) = 0 THEN 1 ELSE 0 END) as pub_cnt,
                 SUM(CASE WHEN COALESCE(is_anonymous, 0) = 1 THEN 1 ELSE 0 END) as anon_cnt
          FROM survey_responses
          WHERE survey_id = ?
        `, [surveyId]);

        totalResponsesAdded += added;
        totalPublicAdded += publicAdded;
        totalAnonymousAdded += anonAdded;

        if (added > 0 && !config.justCreated) {
          surveysUpdated++;
        }

        details.push({
          survey_id: surveyId,
          access_token: surveyRow.access_token,
          title: surveyRow.title,
          status: surveyRow.status,
          forced_anonymous: surveyForcedAnon,
          created: Boolean(config.justCreated),
          eligible_students: eligibleStudents.length,
          added_responses: added,
          added_public: publicAdded,
          added_anonymous: anonAdded,
          total_responses: Number(totals?.total || 0),
          total_public: surveyForcedAnon ? 0 : Number(totals?.pub_cnt || 0),
          total_anonymous: surveyForcedAnon ? Number(totals?.total || 0) : Number(totals?.anon_cnt || 0)
        });
      };

      const loadQuestionsWithOptions = (surveyId, metaQuestions = null) => {
        const qs = tx.query('SELECT * FROM questions WHERE survey_id = ? ORDER BY order_index ASC, id ASC', [surveyId]);
        return qs.map((q, idx) => {
          const opts = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.question_type)
            ? tx.query('SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index ASC, id ASC', [q.id])
            : [];
          const meta = metaQuestions && metaQuestions[idx] ? metaQuestions[idx] : null;
          return {
            ...q,
            options: opts,
            _weights: meta?.weights || null,
            _optionWeights: meta?.optionWeights || null
          };
        });
      };

      // 1. Tạo (nếu chưa có) và đổ dữ liệu cho 4 khảo sát mới
      for (const def of DEMO_SURVEY_DEFINITIONS) {
        let surveyRow = tx.get('SELECT * FROM surveys WHERE access_token = ?', [def.access_token]);
        let justCreated = false;

        if (!surveyRow) {
          const startTime = formatSqlDateTime(new Date(nowMs + def.startOffsetDays * dayMs));
          const endTime = formatSqlDateTime(new Date(nowMs + def.endOffsetDays * dayMs));
          const facultyId = def.scope === 'FACULTY_CNTT' ? cnttFacultyId : null;

          const res = insertSurveyStmt.run(
            def.title,
            def.description,
            creatorId,
            facultyId,
            def.status,
            startTime,
            endTime,
            def.is_anonymous ? 1 : 0,
            def.reminder_enabled ? 1 : 0,
            def.reminder_offsets || '72,24,3',
            def.access_token
          );
          const surveyId = Number(res.lastInsertRowid);

          for (const t of def.targets) {
            insertTargetStmt.run(surveyId, t.target_type, t.target_value);
          }

          def.questions.forEach((qDef, idx) => {
            const qRes = insertQuestionStmt.run(
              surveyId,
              qDef.text,
              qDef.type,
              qDef.required ? 1 : 0,
              idx + 1,
              qDef.category || 'Chung'
            );
            const questionId = Number(qRes.lastInsertRowid);
            if (Array.isArray(qDef.options)) {
              qDef.options.forEach((optText, oIdx) => {
                insertOptionStmt.run(questionId, optText, 0, oIdx + 1);
              });
            }
          });

          surveyRow = tx.get('SELECT * FROM surveys WHERE id = ?', [surveyId]);
          justCreated = true;
          surveysCreated++;
        }

        const targets = tx.query('SELECT target_type, target_value FROM survey_targets WHERE survey_id = ?', [surveyRow.id]);
        const questions = loadQuestionsWithOptions(surveyRow.id, def.questions);
        if (questions.length > 0) {
          populateResponsesForSurvey(surveyRow, targets, questions, {
            participationRate: def.participationRate,
            anonChoiceRate: def.is_anonymous ? 1.0 : def.anonChoiceRate,
            justCreated
          });
        }
      }

      // 2. Bổ sung phản hồi cho các khảo sát mẫu đã có sẵn (dlu-cntt-hk1-2025, dlu-thuvien-2025)
      for (const existingDef of EXISTING_SURVEY_TOKENS) {
        const surveyRow = tx.get('SELECT * FROM surveys WHERE access_token = ?', [existingDef.access_token]);
        if (!surveyRow) continue;
        const targets = tx.query('SELECT target_type, target_value FROM survey_targets WHERE survey_id = ?', [surveyRow.id]);
        const questions = loadQuestionsWithOptions(surveyRow.id, null);
        if (questions.length === 0) continue;

        populateResponsesForSurvey(surveyRow, targets, questions, {
          participationRate: existingDef.participationRate,
          anonChoiceRate: surveyRow.is_anonymous ? 1.0 : existingDef.anonChoiceRate,
          justCreated: false
        });
      }
    });

    logAction(
      actorUser?.id || null,
      'GENERATE_DEMO_SURVEYS',
      'SURVEY',
      null,
      `Tạo khảo sát & dữ liệu mẫu: ${surveysCreated} khảo sát mới, +${totalResponsesAdded} phản hồi (công khai: ${totalPublicAdded}, ẩn danh: ${totalAnonymousAdded}) từ ${students.length} sinh viên đang học`
    );

    return {
      total_studying_students: students.length,
      surveys_created: surveysCreated,
      surveys_updated: surveysUpdated,
      responses_added: totalResponsesAdded,
      public_responses_added: totalPublicAdded,
      anonymous_responses_added: totalAnonymousAdded,
      details
    };
  }
}

module.exports = new DemoSurveyGeneratorService();
