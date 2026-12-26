const assert = require('assert');
const ExcelJS = require('exceljs');
const { seed } = require('../src/seeders/seedData');
const authService = require('../src/services/authService');
const surveyService = require('../src/services/surveyService');
const questionService = require('../src/services/questionService');
const responseService = require('../src/services/responseService');
const analyticsService = require('../src/services/analyticsService');
const userService = require('../src/services/userService');
const studentImportService = require('../src/services/studentImportService');
const emailReminderService = require('../src/services/emailReminderService');
const alertService = require('../src/services/alertService');
const demoSurveyGeneratorService = require('../src/services/demoSurveyGeneratorService');
const dbBackupService = require('../src/services/dbBackupService');
const app = require('../src/server');
const { generateSurveyExcel } = require('../src/utils/excelGenerator');
const { generateSurveyPdf } = require('../src/utils/pdfGenerator');
const db = require('../src/config/db');

async function expectError(fn, statusCode) {
  try {
    await fn();
  } catch (err) {
    assert.strictEqual(err.statusCode, statusCode, `Mong đợi lỗi ${statusCode}, nhận được: ${err.statusCode} - ${err.message}`);
    return err;
  }
  assert.fail(`Mong đợi lỗi ${statusCode} nhưng thao tác lại thành công`);
}

async function runTests() {
  console.log('Bắt đầu chạy bộ kiểm thử Backend DLU Survey...\n');

  // 1. Reset and seed database
  seed();
  console.log('Bước 1: Khởi tạo dữ liệu kiểm thử (Seed) thành công.\n');

  // 2. Test Auth Module
  console.log('Kiểm tra Module 1: Xác thực & Phân quyền chuẩn DLU...');
  
  // Test admin login
  const adminAuth = await authService.login('admin@dlu.edu.vn', 'admin123');
  assert(adminAuth.token, 'Admin phải nhận được JWT token');
  assert.strictEqual(adminAuth.user.role, 'ADMIN', 'Vai trò phải là ADMIN');
  console.log('  - Đăng nhập Admin thành công');

  // Test staff login
  const staffAuth = await authService.login('canbo.cntt@dlu.edu.vn', 'canbo123');
  assert.strictEqual(staffAuth.user.role, 'STAFF', 'Vai trò phải là STAFF');
  console.log('  - Đăng nhập Cán bộ thành công');

  // Test student login with student code
  const studentAuth = await authService.login('2111234', '123456');
  assert.strictEqual(studentAuth.user.role, 'STUDENT', 'Vai trò phải là STUDENT');
  assert.strictEqual(studentAuth.user.studentCode, '2111234', 'Mã sinh viên chính xác');
  console.log('  - Đăng nhập Sinh viên bằng Mã SV thành công');

  // Mật khẩu "123456" không còn là chìa khóa vạn năng
  await expectError(() => authService.login('admin@dlu.edu.vn', '123456'), 401);
  await expectError(() => authService.login('canbo.cntt@dlu.edu.vn', 'dlu123456'), 401);
  const adminStillWorks = await authService.login('admin@dlu.edu.vn', 'admin123');
  assert.strictEqual(adminStillWorks.user.role, 'ADMIN', 'Mật khẩu Admin không bị ghi đè');
  console.log('  - Chặn đăng nhập Admin / Cán bộ bằng mật khẩu mặc định 123456');

  // Không tự tạo tài khoản qua form mật khẩu với MSSV bất kỳ
  await expectError(() => authService.login('2211999@dlu.edu.vn', '123456'), 401);
  console.log('  - Không tự cấp tài khoản khi đăng nhập bằng MSSV chưa tồn tại');

  // Google SSO: gửi email trần (không có token Google) phải bị từ chối
  delete process.env.ALLOW_DEV_GOOGLE_LOGIN;
  await expectError(() => authService.loginWithDluGoogle({ email: 'admin@dlu.edu.vn' }), 401);
  await expectError(() => authService.loginWithDluGoogle({ email: '2311888@dlu.edu.vn', fullName: 'Nguyễn Thị Hoa' }), 401);
  console.log('  - Chặn giả mạo Google SSO bằng cách chỉ gửi email');

  // Google SSO với token đã được Google xác minh (giả lập kết quả xác minh)
  const originalVerify = authService.verifyGoogleToken;
  let verifiedEmail = '2311888@dlu.edu.vn';
  authService.verifyGoogleToken = async () => ({ email: verifiedEmail, name: 'Tên Google Khác' });

  // 8.1 Email @dlu.edu.vn không có trong danh sách bị từ chối với NOT_IN_ROSTER
  const notInRosterErr = await expectError(() => authService.loginWithDluGoogle({ idToken: 'verified-token' }), 403);
  assert.strictEqual(notInRosterErr.code, 'NOT_IN_ROSTER', 'Mã lỗi phải là NOT_IN_ROSTER');
  assert(notInRosterErr.contactEmail, 'Phải trả về contactEmail quản trị viên');
  console.log('  - Từ chối email @dlu.edu.vn ngoài danh sách (NOT_IN_ROSTER)');

  // Sinh viên đã có trong danh sách đăng nhập thành công và không bị ghi đè họ tên từ Google
  verifiedEmail = '2311238@dlu.edu.vn';
  const googleDluAuth = await authService.loginWithDluGoogle({ idToken: 'verified-token' });
  assert(googleDluAuth.token);
  assert.strictEqual(googleDluAuth.user.studentCode, '2311238');
  assert.strictEqual(googleDluAuth.user.academicYear, 'K47');
  assert.strictEqual(googleDluAuth.user.role, 'STUDENT');
  assert.strictEqual(googleDluAuth.user.fullName, 'Đặng Quốc Hùng', 'Không ghi đè họ tên trong danh sách bằng tên Google');
  console.log('  - Đăng nhập Google Workspace DLU (@dlu.edu.vn) cho sinh viên trong danh sách thành công');

  verifiedEmail = 'test@gmail.com';
  await expectError(() => authService.loginWithDluGoogle({ idToken: 'verified-token' }), 400);
  console.log('  - Chặn email ngoài trường (@gmail.com) chính xác');

  verifiedEmail = 'nguoila@dlu.edu.vn';
  const strangerErr = await expectError(() => authService.loginWithDluGoogle({ idToken: 'verified-token' }), 403);
  assert.strictEqual(strangerErr.code, 'NOT_IN_ROSTER');
  console.log('  - Không tự cấp quyền cho email không có trong danh sách');

  // 8.2 Sinh viên trạng thái DROPPED bị từ chối đăng nhập
  db.run("INSERT INTO users (student_code, email, password_hash, full_name, role, faculty_id, class_name, academic_year, is_active, enrollment_status) VALUES ('2211299', '2211299@dlu.edu.vn', 'x', 'Sinh viên Thôi học', 'STUDENT', 1, 'CTK46', 'K46', 1, 'DROPPED')");
  verifiedEmail = '2211299@dlu.edu.vn';
  const droppedErr = await expectError(() => authService.loginWithDluGoogle({ idToken: 'verified-token' }), 403);
  assert.strictEqual(droppedErr.code, 'STUDENT_DROPPED', 'Sinh viên thôi học phải nhận STUDENT_DROPPED');
  assert(droppedErr.contactEmail, 'Phải trả về contactEmail khi bị chặn DROPPED');
  db.run("DELETE FROM users WHERE email = '2211299@dlu.edu.vn'");
  console.log('  - Từ chối sinh viên trạng thái Thôi học (STUDENT_DROPPED)');

  // Bootstrap Admin email (2312741@dlu.edu.vn) đăng nhập qua Google OAuth thật -> tự động nhận quyền ADMIN
  verifiedEmail = '2312741@dlu.edu.vn';
  const bootstrapAdminAuth = await authService.loginWithDluGoogle({ idToken: 'verified-token' });
  assert.strictEqual(bootstrapAdminAuth.user.role, 'ADMIN', 'Email bootstrap phải tự động có quyền ADMIN');
  assert.strictEqual(bootstrapAdminAuth.user.baseRole, 'ADMIN');
  assert.strictEqual(bootstrapAdminAuth.user.isRoleSwitched, false);

  // Ngay cả khi tài khoản đó trước đó từng là STUDENT, đăng nhập Google thật vẫn được nâng lên ADMIN
  db.run("UPDATE users SET role = 'STUDENT' WHERE id = ?", [bootstrapAdminAuth.user.id]);
  const promotedAdminAuth = await authService.loginWithDluGoogle({ idToken: 'verified-token' });
  assert.strictEqual(promotedAdminAuth.user.role, 'ADMIN', 'Email bootstrap phải được đồng bộ lên ADMIN khi xác thực Google thật');
  authService.verifyGoogleToken = originalVerify;
  console.log('  - Tự động cấp quyền ADMIN cho email bootstrap (2312741@dlu.edu.vn) qua Google SSO');

  // Chế độ demo cục bộ: chỉ vào được tài khoản sinh viên có trong danh sách
  process.env.ALLOW_DEV_GOOGLE_LOGIN = 'true';
  await expectError(() => authService.loginWithDluGoogle({ email: 'admin@dlu.edu.vn' }), 403);
  await expectError(() => authService.loginWithDluGoogle({ email: '2312741@dlu.edu.vn' }), 403);
  const devNotInRoster = await expectError(() => authService.loginWithDluGoogle({ email: '2312999@dlu.edu.vn' }), 403);
  assert.strictEqual(devNotInRoster.code, 'NOT_IN_ROSTER');
  const devStudent = await authService.loginWithDluGoogle({ email: '2211236@dlu.edu.vn' });
  assert.strictEqual(devStudent.user.role, 'STUDENT');
  delete process.env.ALLOW_DEV_GOOGLE_LOGIN;
  console.log('  - Chế độ demo Google tuân thủ quy tắc danh sách và chỉ cho sinh viên');

  // 8.5 Sinh viên không được tự sửa hồ sơ cá nhân; cán bộ sửa được họ tên
  await expectError(() => authService.updateProfile(studentAuth.user.id, { fullName: 'Tên Mới' }), 403);
  const staffUpdate = await authService.updateProfile(staffAuth.user.id, { fullName: 'ThS. Nguyễn Văn Hải' });
  assert.strictEqual(staffUpdate.success, true);
  console.log('  - Chặn sinh viên tự sửa hồ sơ (403) và giữ quyền sửa họ tên cho cán bộ');

  // Admin chuyển đổi vai trò xem thử (Role Switcher) & phân quyền bảo mật
  const switchedToStudent = await authService.switchRole(bootstrapAdminAuth.user.id, 'STUDENT');
  assert.strictEqual(switchedToStudent.user.role, 'STUDENT');
  assert.strictEqual(switchedToStudent.user.baseRole, 'ADMIN');
  assert.strictEqual(switchedToStudent.user.isRoleSwitched, true);

  const switchedToStaff = await authService.switchRole(bootstrapAdminAuth.user.id, 'STAFF');
  assert.strictEqual(switchedToStaff.user.role, 'STAFF');
  assert.strictEqual(switchedToStaff.user.baseRole, 'ADMIN');
  assert.strictEqual(switchedToStaff.user.isRoleSwitched, true);

  const switchedBackAdmin = await authService.switchRole(bootstrapAdminAuth.user.id, 'ADMIN');
  assert.strictEqual(switchedBackAdmin.user.role, 'ADMIN');
  assert.strictEqual(switchedBackAdmin.user.baseRole, 'ADMIN');
  assert.strictEqual(switchedBackAdmin.user.isRoleSwitched, false);

  await expectError(() => authService.switchRole(bootstrapAdminAuth.user.id, 'SUPERADMIN'), 400);
  await expectError(() => authService.switchRole(studentAuth.user.id, 'ADMIN'), 403);
  await expectError(() => authService.switchRole(staffAuth.user.id, 'ADMIN'), 403);
  console.log('  - Admin chuyển vai trò xem thử (ADMIN / STAFF / STUDENT) và chặn non-admin thành công');

  // Tạo tài khoản Google SSO không cần mật khẩu từ Admin
  const ssoStaffUser = await userService.createUser({
    email: 'canbo.sso@dlu.edu.vn',
    full_name: 'Cán bộ SSO Test',
    role: 'STAFF',
    faculty_id: 1
  }, adminAuth.user);
  assert.strictEqual(ssoStaffUser.role, 'STAFF');
  console.log('  - Admin tạo tài khoản Google SSO không cần mật khẩu thành công');

  // Test wrong password
  try {
    await authService.login('admin@dlu.edu.vn', 'wrongpass');
    assert.fail('Đăng nhập sai mật khẩu phải ném lỗi');
  } catch (err) {
    assert.strictEqual(err.statusCode, 401);
    console.log('  - Bắt lỗi sai mật khẩu chính xác');
  }
  console.log('Module 1 PASS\n');

  // 3. Test Survey Management Module
  console.log('Kiểm tra Module 2: Quản lý Phiếu khảo sát & Câu hỏi...');
  
  const newSurvey = await surveyService.createSurvey({
    title: 'Khảo sát kiểm thử tự động 2026',
    description: 'Mô tả bài test',
    start_time: '2026-01-01 00:00:00',
    end_time: '2026-12-31 23:59:59',
    targets: [{ target_type: 'FACULTY', target_value: 'CNTT' }]
  }, staffAuth.user);

  assert(newSurvey.id, 'Phải tạo được khảo sát mới');
  assert.strictEqual(newSurvey.status, 'DRAFT', 'Trạng thái mặc định phải là DRAFT');
  console.log(`  - Tạo khảo sát mới thành công (ID: ${newSurvey.id})`);

  // Add Likert question
  const q1 = await questionService.createQuestion(newSurvey.id, {
    question_text: 'Mức độ hài lòng với phần mềm?',
    question_type: 'LIKERT_5',
    is_required: 1,
    category: 'Chất lượng phần mềm'
  }, staffAuth.user);
  assert.strictEqual(q1.question_type, 'LIKERT_5');

  // Add Single Choice question
  const q2 = await questionService.createQuestion(newSurvey.id, {
    question_text: 'Bạn đang dùng thiết bị gì?',
    question_type: 'SINGLE_CHOICE',
    is_required: 1,
    options: ['Laptop', 'Điện thoại di động', 'Máy tính bảng']
  }, staffAuth.user);
  assert.strictEqual(q2.options.length, 3);
  console.log('  - Thêm câu hỏi Likert và Trắc nghiệm thành công');

  // Publish survey
  await surveyService.updateSurveyStatus(newSurvey.id, 'PUBLISHED', staffAuth.user);
  const publishedSurvey = await surveyService.getSurveyDetail(newSurvey.id, staffAuth.user);
  assert.strictEqual(publishedSurvey.status, 'PUBLISHED');
  console.log('  - Phát hành (Publish) khảo sát thành công');

  // Duplicate survey
  const dupSurvey = await surveyService.duplicateSurvey(newSurvey.id, staffAuth.user);
  assert(dupSurvey.id !== newSurvey.id);
  assert.strictEqual(dupSurvey.questions.length, 2);
  assert.strictEqual(dupSurvey.status, 'DRAFT');
  console.log('  - Nhân bản khảo sát thành công');

  // Chỉnh sửa thời hạn khảo sát (gia hạn / kiểm tra hợp lệ ngày / giữ nguyên targets)
  const extendedEnd = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
  const editedDeadlineSurvey = await surveyService.updateSurvey(newSurvey.id, {
    end_time: extendedEnd,
    status: 'PUBLISHED'
  }, staffAuth.user);
  assert.strictEqual(editedDeadlineSurvey.end_time, extendedEnd, 'Phải cập nhật được hạn chót mới');
  assert.strictEqual(editedDeadlineSurvey.targets.length, 1, 'Cập nhật hạn không được làm mất đối tượng áp dụng hiện có');
  await expectError(() => surveyService.updateSurvey(newSurvey.id, {
    start_time: '2026-12-20T10:00:00.000Z',
    end_time: '2026-12-19T10:00:00.000Z'
  }, staffAuth.user), 400);
  console.log('  - Chỉnh sửa và kiểm tra hợp lệ thời hạn khảo sát thành công');
  console.log('Module 2 PASS\n');

  // 4. Test Response & Anti-Duplicate Module
  console.log('Kiểm tra Module 3: Thu thập phản hồi & Chặn nộp trùng...');
  
  // Student 8 (Dang Quoc Hung) takes survey 1
  const student8Auth = await authService.login('2311238', '123456');
  assert.strictEqual(student8Auth.user.facultyCode, 'CNTT', 'Mã khoa sinh viên phải là CNTT');

  const studentSurveys = await responseService.getStudentSurveys(student8Auth.user);
  assert(studentSurveys.length >= 2, 'Sinh viên phải thấy đầy đủ các khảo sát được phát hành (không bị ẩn chỉ còn 1 bài)');
  console.log(`  - Sinh viên truy cập thấy đầy đủ ${studentSurveys.length} khảo sát được phát hành`);
  
  const submitResult = await responseService.submitSurveyResponse(1, {
    completion_time_seconds: 120,
    answers: [
      { question_id: 1, rating_value: 5 },
      { question_id: 2, rating_value: 5 },
      { question_id: 3, rating_value: 4 },
      { question_id: 4, rating_value: 4 },
      { question_id: 5, selected_option_id: 1 },
      { question_id: 6, selected_option_ids: [5, 7] },
      { question_id: 7, text_answer: 'Phần mềm rất mượt mà và trực quan!' }
    ]
  }, student8Auth.user, '127.0.0.1');

  assert(submitResult.success, 'Nộp bài khảo sát phải thành công');
  console.log('  - Sinh viên nộp câu trả lời thành công');

  // Attempt duplicate submission
  try {
    await responseService.submitSurveyResponse(1, {
      answers: [{ question_id: 1, rating_value: 5 }]
    }, student8Auth.user, '127.0.0.1');
    assert.fail('Không được cho phép nộp bài lần 2');
  } catch (err) {
    assert.strictEqual(err.statusCode, 400);
    assert(err.message.includes('Mỗi sinh viên chỉ được nộp một lần'), 'Thông báo chặn nộp trùng chính xác');
    console.log('  - Chặn nộp bài trùng lặp hoạt động hoàn hảo');
  }

  // Cán bộ không được nộp bài (tránh làm sai lệch thống kê)
  await expectError(() => responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 5 }, { question_id: q2.id, selected_option_id: q2.options[0].id }]
  }, staffAuth.user), 403);
  console.log('  - Chặn Cán bộ nộp phiếu khảo sát');

  // Kiểm tra tính hợp lệ của câu trả lời
  const student7Auth = await authService.login('2211236', '123456');
  const validSingle = { question_id: q2.id, selected_option_id: q2.options[0].id };
  await expectError(() => responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 5 }, validSingle, { question_id: 1, rating_value: 1 }]
  }, student7Auth.user), 400);
  await expectError(() => responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 5 }, { question_id: q2.id, selected_option_id: 1 }]
  }, student7Auth.user), 400);
  await expectError(() => responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 9 }, validSingle]
  }, student7Auth.user), 400);
  await expectError(() => responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 5 }, { question_id: q1.id, rating_value: 1 }, validSingle]
  }, student7Auth.user), 400);
  console.log('  - Từ chối câu hỏi / phương án của khảo sát khác, điểm Likert sai, câu trả lời trùng');

  const validSubmit = await responseService.submitSurveyResponse(newSurvey.id, {
    answers: [{ question_id: q1.id, rating_value: 4 }, validSingle]
  }, student7Auth.user, '10.0.0.1');
  assert(validSubmit.success);
  console.log('  - Câu trả lời hợp lệ vẫn được ghi nhận');

  // Khảo sát chỉ dành cho một lớp khác
  const classSurvey = await surveyService.createSurvey({
    title: 'Khảo sát riêng lớp CTK99',
    targets: [{ target_type: 'CLASS', target_value: 'CTK99' }]
  }, staffAuth.user);
  const classQ = await questionService.createQuestion(classSurvey.id, {
    question_text: 'Đánh giá chung?', question_type: 'LIKERT_5', is_required: 1
  }, staffAuth.user);
  await surveyService.updateSurveyStatus(classSurvey.id, 'PUBLISHED', staffAuth.user);

  const student8Surveys = await responseService.getStudentSurveys(student8Auth.user);
  assert(!student8Surveys.some(s => s.id === classSurvey.id), 'Sinh viên lớp khác không được thấy khảo sát riêng lớp CTK99');
  await expectError(() => responseService.getSurveyForAnswering(String(classSurvey.id), student8Auth.user), 403);
  await expectError(() => responseService.submitSurveyResponse(classSurvey.id, {
    answers: [{ question_id: classQ.id, rating_value: 5 }]
  }, student8Auth.user), 403);
  console.log('  - Chặn sinh viên xem / nộp khảo sát không dành cho lớp của mình');

  // 8.2 Sinh viên bảo lưu (DEFERRED) không thấy phiếu và không mở/nộp được
  const deferredAuth = await authService.login('2211290', '123456');
  const deferredSurveysRes = await responseService.getStudentSurveysWithNotice(deferredAuth.user);
  assert.strictEqual(deferredSurveysRes.surveys.length, 0, 'Sinh viên bảo lưu phải nhận danh sách phiếu rỗng');
  assert(deferredSurveysRes.notice && deferredSurveysRes.notice.includes('bảo lưu'), 'Phải trả về notice bảo lưu');
  await expectError(() => responseService.getSurveyForAnswering('1', deferredAuth.user), 403);
  await expectError(() => responseService.submitSurveyResponse(1, { answers: [] }, deferredAuth.user), 403);
  console.log('  - Sinh viên bảo lưu nhận danh sách rỗng + notice và bị 403 khi mở/nộp phiếu');

  // 8.3 Sinh viên học lại (MSSV K46 nhưng lớp CTK47, khóa K47) thấy phiếu dành cho CTK47
  const ctk47Survey = await surveyService.createSurvey({
    title: 'Khảo sát riêng lớp CTK47',
    targets: [{ target_type: 'CLASS', target_value: 'CTK47' }]
  }, staffAuth.user);
  await questionService.createQuestion(ctk47Survey.id, {
    question_text: 'Đánh giá môn học?', question_type: 'LIKERT_5', is_required: 1
  }, staffAuth.user);
  await surveyService.updateSurveyStatus(ctk47Survey.id, 'PUBLISHED', staffAuth.user);
  const repeatStudentAuth = await authService.login('2211291', '123456');
  const repeatStudentSurveys = await responseService.getStudentSurveys(repeatStudentAuth.user);
  assert(repeatStudentSurveys.some(s => s.id === ctk47Survey.id), 'Sinh viên học lại ở lớp CTK47 phải thấy khảo sát của lớp CTK47');
  const k46StudentSurveys = await responseService.getStudentSurveys(student7Auth.user);
  assert(!k46StudentSurveys.some(s => s.id === ctk47Survey.id), 'Sinh viên lớp CTK46 không thấy khảo sát lớp CTK47');
  await surveyService.updateSurveyStatus(ctk47Survey.id, 'CLOSED', staffAuth.user);
  console.log('  - Sinh viên học lại (MSSV K46, lớp CTK47) khớp đúng khảo sát theo danh sách CSDL');

  // Khảo sát ẩn danh không lưu IP
  const anonSurvey = await surveyService.createSurvey({
    title: 'Khảo sát ẩn danh', is_anonymous: 1, targets: [{ target_type: 'ALL', target_value: 'ALL' }]
  }, staffAuth.user);
  const anonQ = await questionService.createQuestion(anonSurvey.id, {
    question_text: 'Góp ý?', question_type: 'TEXT', is_required: 1
  }, staffAuth.user);
  await surveyService.updateSurveyStatus(anonSurvey.id, 'PUBLISHED', staffAuth.user);
  const anonResult = await responseService.submitSurveyResponse(anonSurvey.id, {
    answers: [{ question_id: anonQ.id, text_answer: 'Ổn' }]
  }, student8Auth.user, '10.0.0.2');
  const anonRow = db.get('SELECT ip_address FROM survey_responses WHERE id = ?', [anonResult.responseId]);
  assert.strictEqual(anonRow.ip_address, null, 'Khảo sát ẩn danh không được lưu IP');
  console.log('  - Khảo sát ẩn danh không lưu địa chỉ IP');

  // Admin chuyển sang vai trò STUDENT có thể tham gia làm và nộp khảo sát như sinh viên
  const adminAsStudent = await authService.switchRole(bootstrapAdminAuth.user.id, 'STUDENT');
  const adminAsStudentSubmit = await responseService.submitSurveyResponse(anonSurvey.id, {
    answers: [{ question_id: anonQ.id, text_answer: 'Test dưới vai trò Sinh viên' }]
  }, adminAsStudent.user, '127.0.0.1');
  assert(adminAsStudentSubmit.success, 'Admin chuyển sang vai trò STUDENT phải nộp được khảo sát');
  console.log('  - Admin chuyển sang vai trò STUDENT làm và nộp khảo sát thành công');

  // Sinh viên tự chọn chế độ Ẩn danh (is_anonymous: true) trên khảo sát thông thường
  const student9Auth = await authService.login('2211250', '123456'); // Trần Đức Trọng
  const selfAnonResult = await responseService.submitSurveyResponse(1, {
    is_anonymous: true,
    completion_time_seconds: 95,
    answers: [
      { question_id: 1, rating_value: 5 },
      { question_id: 2, rating_value: 4 },
      { question_id: 3, rating_value: 5 },
      { question_id: 4, rating_value: 5 },
      { question_id: 5, selected_option_id: 1 },
      { question_id: 6, selected_option_ids: [5] },
      { question_id: 7, text_answer: 'Ý kiến đóng góp ở chế độ ẩn danh tự chọn!' }
    ]
  }, student9Auth.user, '10.0.0.99');
  assert.strictEqual(selfAnonResult.isAnonymous, true, 'Phải ghi nhận trạng thái nộp ẩn danh theo lựa chọn của sinh viên');
  const selfAnonRow = db.get('SELECT ip_address, is_anonymous FROM survey_responses WHERE id = ?', [selfAnonResult.responseId]);
  assert.strictEqual(selfAnonRow.ip_address, null, 'Khi sinh viên chọn ẩn danh thì không được lưu IP');
  assert.strictEqual(selfAnonRow.is_anonymous, 1, 'Cột is_anonymous phải bằng 1');
  console.log('  - Sinh viên tùy chọn nộp ẩn danh hoặc công khai danh tính trên từng khảo sát hoạt động chính xác');
  console.log('Module 3 PASS\n');

  // 5. Test Analytics Module
  console.log('Kiểm tra Module 4: Thống kê & Trực quan hóa dữ liệu...');
  const analytics = await analyticsService.getSurveyAnalytics(1);
  assert(analytics.summary.total_responses >= 6, 'Phải có ít nhất 6 phản hồi sau khi nộp');
  assert(analytics.summary.anonymous_responses >= 2, 'Phải thống kê đúng số lượng phản hồi ẩn danh');
  assert(analytics.summary.public_responses >= 4, 'Phải thống kê đúng số lượng phản hồi công khai');
  assert(Array.isArray(analytics.respondents), 'Phải trả về danh sách người phản hồi (đã che danh tính nếu ẩn danh)');
  const maskedRespondent = analytics.respondents.find(r => r.id === selfAnonResult.responseId);
  assert(maskedRespondent && maskedRespondent.is_anonymous === true && maskedRespondent.student_code === 'Ẩn danh', 'Danh tính người chọn ẩn danh phải được bảo vệ trên bảng thống kê');
  const publicRespondent = analytics.respondents.find(r => r.id === submitResult.responseId);
  assert(publicRespondent && publicRespondent.is_anonymous === false && publicRespondent.student_code === '2311238', 'Danh tính người chọn công khai phải hiển thị đầy đủ');
  assert(analytics.summary.overall_satisfaction_score > 4.0, 'Điểm hài lòng phải được tính toán chính xác');
  assert(analytics.questions.length > 0, 'Phải có danh sách thống kê câu hỏi');

  // 8.6 Lọc thống kê Công khai / Ẩn danh & identity_breakdown
  assert(analytics.identity_breakdown, 'Phải trả về identity_breakdown');
  assert.strictEqual(analytics.identity_breakdown.all.count, analytics.summary.total_responses);
  assert.strictEqual(analytics.identity_breakdown.public.count, analytics.summary.public_responses);
  assert.strictEqual(analytics.identity_breakdown.anonymous.count, analytics.summary.anonymous_responses);

  const publicOnly = await analyticsService.getSurveyAnalytics(1, { identity: 'PUBLIC' });
  assert.strictEqual(publicOnly.summary.total_responses, analytics.identity_breakdown.public.count, 'identity=PUBLIC chỉ đếm phản hồi công khai');
  assert.strictEqual(publicOnly.summary.anonymous_responses, 0);
  assert(publicOnly.respondents.every(r => r.is_anonymous === false));
  assert.strictEqual(publicOnly.summary.overall_satisfaction_score, analytics.identity_breakdown.public.avg_score, 'Điểm TB công khai phải khớp identity_breakdown');
  assert.strictEqual(publicOnly.identity_breakdown.all.count, analytics.identity_breakdown.all.count, 'identity_breakdown không thay đổi khi lọc');

  const anonOnly = await analyticsService.getSurveyAnalytics(1, { identity: 'ANONYMOUS' });
  assert.strictEqual(anonOnly.summary.total_responses, analytics.identity_breakdown.anonymous.count, 'identity=ANONYMOUS chỉ đếm phản hồi ẩn danh');
  assert.strictEqual(anonOnly.summary.public_responses, 0);
  assert(anonOnly.respondents.every(r => r.is_anonymous === true));

  console.log(`  - Thống kê khảo sát & lọc Công khai/Ẩn danh: Tổng ${analytics.summary.total_responses} (Công khai: ${analytics.summary.public_responses}, Ẩn danh: ${analytics.summary.anonymous_responses}), Điểm TB: ${analytics.summary.overall_satisfaction_score}/5.0`);
  console.log('Module 4 PASS\n');

  // 6. Test Reports Module
  console.log('Kiểm tra Module 5: Xuất báo cáo Excel & PDF...');
  const excelWorkbook = await generateSurveyExcel(1);
  assert(excelWorkbook.worksheets.length === 2, 'File Excel phải có 2 worksheets (Tổng quan + Dữ liệu thô)');

  const publicExcel = await generateSurveyExcel(1, { identity: 'PUBLIC' });
  const rawSheet = publicExcel.worksheets[1];
  assert.strictEqual(rawSheet.rowCount - 1, analytics.identity_breakdown.public.count, 'Sheet dữ liệu thô lọc PUBLIC phải đúng số dòng công khai');
  console.log('  - Xuất file Excel (.xlsx) 2 sheets (toàn bộ & theo bộ lọc) thành công');

  const pdfBuffer = await generateSurveyPdf(1, { identity: 'ANONYMOUS' });
  assert(pdfBuffer.length > 1000, 'PDF Buffer phải có kích thước hợp lệ');
  console.log(`  - Xuất file PDF theo bộ lọc thành công (${pdfBuffer.length} bytes)`);
  console.log('Module 5 PASS\n');

  // 7. Test Admin Management Module
  console.log('Kiểm tra Module 6: Quản trị Hệ thống & Nhật ký Audit...');
  const userList = await userService.getAllUsers();
  assert(userList.length >= 9, 'Phải có danh sách người dùng đầy đủ');
  
  const auditLogs = await userService.getAuditLogs();
  assert(auditLogs.length > 0, 'Phải ghi nhận được nhật ký hoạt động hệ thống');
  console.log(`  - Quản lý người dùng và Audit Log (${auditLogs.length} sự kiện) hoạt động tốt`);

  // 8.4 Kiểm tra Import danh sách sinh viên từ Excel
  const templateWb = await studentImportService.generateTemplateWorkbook();
  assert.strictEqual(templateWb.worksheets.length, 2, 'File mẫu phải có 2 sheet');

  const importWb = new ExcelJS.Workbook();
  const importSheet = importWb.addWorksheet('Danh sách');
  importSheet.addRow(['MSSV', 'Họ tên', 'Email', 'Lớp', 'Khóa', 'Khoa', 'Trạng thái']);
  importSheet.addRow(['2312888', 'Nguyễn Minh Trí', '2312888@dlu.edu.vn', 'CTK47', '47', 'CNTT', 'Đang học']);
  importSheet.addRow(['2111234', 'Trần Văn An (Cập nhật)', '2111234@dlu.edu.vn', 'CTK45', 'K45', 'CNTT', 'Đang học']);
  importSheet.addRow(['2312889', 'Sai Email', 'sai@gmail.com', 'CTK47', 'K47', 'CNTT', 'Đang học']);
  importSheet.addRow(['2312890', 'Trùng 1', 'trung1@dlu.edu.vn', 'CTK47', 'K47', 'CNTT', 'Đang học']);
  importSheet.addRow(['2312890', 'Trùng 2', 'trung2@dlu.edu.vn', 'CTK47', 'K47', 'CNTT', 'Đang học']);
  importSheet.addRow(['2399999', 'Trùng Email Cán Bộ', 'canbo.cntt@dlu.edu.vn', 'CTK47', 'K47', 'CNTT', 'Đang học']);

  const importBuffer = await importWb.xlsx.writeBuffer();
  const previewRes = await studentImportService.previewImport(importBuffer);
  assert.strictEqual(previewRes.summary.create, 1, 'Phải có 1 dòng CREATE');
  assert.strictEqual(previewRes.summary.update, 1, 'Phải có 1 dòng UPDATE');
  assert.strictEqual(previewRes.summary.error, 4, 'Phải phát hiện 4 dòng lỗi (gmail, 2 dòng trùng MSSV, email STAFF)');
  assert.strictEqual(previewRes.rows[0].data.academic_year, 'K47', 'Khóa "47" phải được chuẩn hóa thành "K47"');
  assert(previewRes.rows[5].errors.some(e => e.includes('Cán bộ')), 'Dòng email của STAFF phải bị báo lỗi');

  const commitRes = await studentImportService.commitImport(previewRes.previewId, adminAuth.user);
  assert.strictEqual(commitRes.created, 1);
  assert.strictEqual(commitRes.updated, 1);
  assert.strictEqual(commitRes.skipped_errors, 4);

  const importedStudent = db.get("SELECT * FROM users WHERE student_code = '2312888'");
  assert(importedStudent && importedStudent.role === 'STUDENT' && importedStudent.profile_source === 'IMPORT');
  const updatedAn = db.get("SELECT * FROM users WHERE student_code = '2111234'");
  assert.strictEqual(updatedAn.full_name, 'Trần Văn An (Cập nhật)');
  const staffUnchanged = db.get("SELECT role FROM users WHERE email = 'canbo.cntt@dlu.edu.vn'");
  assert.strictEqual(staffUnchanged.role, 'STAFF', 'Import không bao giờ được đổi role STAFF');

  const rosterPage = await studentImportService.listStudents({ q: '2312888', enrollment_status: 'STUDYING' });
  assert.strictEqual(rosterPage.items.length, 1);
  console.log('  - Import danh sách sinh viên (preview, commit, chuẩn hóa, chặn lỗi) hoạt động chính xác');
  console.log('Module 6 PASS\n');

  // 8. Test Automatic & Manual Email Reminder System
  console.log('Kiểm tra Module 7: Hệ thống Tự động Gửi Email Nhắc nhở Khảo sát Sắp đến hạn...');
  delete process.env.BREVO_API_KEY;
  delete process.env.RESEND_API_KEY;
  delete process.env.SMTP_HOST;

  const reminderStatusBefore = await emailReminderService.getSurveyReminderStatus(2);
  assert.strictEqual(reminderStatusBefore.is_expiring_soon, true, 'Khảo sát 2 (còn 48h) phải ở trạng thái sắp hết hạn');
  assert.strictEqual(reminderStatusBefore.delivery_mode, 'SIMULATED');
  assert(reminderStatusBefore.pending_count > 0, 'Phải xác định được danh sách sinh viên chưa làm Khảo sát 2');
  assert.strictEqual(reminderStatusBefore.pending_students[0].email, '2312741@dlu.edu.vn', 'Tài khoản 2312741@dlu.edu.vn phải được cài sẵn và ưu tiên hàng đầu trong danh sách nhận mail');

  // Quét tự động lần 1: gửi email cho tất cả sinh viên chưa hoàn thành Khảo sát 2
  const autoScan1 = await emailReminderService.scanAndSendAutoReminders({ withinHours: 72 });
  assert(autoScan1.expiring_surveys >= 1, 'Phải phát hiện ít nhất 1 khảo sát sắp hết hạn');
  assert.strictEqual(autoScan1.total_emails_sent, reminderStatusBefore.pending_count, 'Phải gửi email nhắc nhở cho toàn bộ sinh viên chưa nộp bài');
  console.log(`  - Quét tự động gửi thành công ${autoScan1.total_emails_sent} email nhắc nhở cho sinh viên chưa làm Khảo sát 2`);

  // Quét tự động lần 2 ngay lập tức: không gửi trùng trong vòng 24 giờ
  const autoScan2 = await emailReminderService.scanAndSendAutoReminders({ withinHours: 72 });
  assert.strictEqual(autoScan2.total_emails_sent, 0, 'Không được gửi spam trùng lặp trong vòng 24 giờ');
  console.log('  - Cơ chế chống gửi trùng (24h cooldown) hoạt động chính xác');

  // Sinh viên kiểm tra hộp thư nhắc nhở của mình
  const student8Reminders = await emailReminderService.getStudentReminders(student8Auth.user.id);
  assert(student8Reminders.reminders.length >= 1, 'Sinh viên chưa làm bài phải nhận được bản ghi email nhắc nhở');
  assert(student8Reminders.expiring_surveys.some(s => s.id === 2), 'Danh sách khảo sát sắp hết hạn của sinh viên phải có Khảo sát 2');

  // Sinh viên 8 nộp bài Khảo sát 2 -> không còn nằm trong danh sách cần nhắc nhở
  await responseService.submitSurveyResponse(2, {
    is_anonymous: false,
    completion_time_seconds: 80,
    answers: [
      { question_id: 8, rating_value: 5 },
      { question_id: 9, rating_value: 5 },
      { question_id: 10, selected_option_id: 10 },
      { question_id: 11, text_answer: 'Thư viện rất yên tĩnh!' }
    ]
  }, student8Auth.user, '127.0.0.1');

  const reminderStatusAfterSubmit = await emailReminderService.getSurveyReminderStatus(2);
  assert.strictEqual(reminderStatusAfterSubmit.pending_count, reminderStatusBefore.pending_count - 1, 'Sau khi sinh viên nộp bài, số sinh viên chờ nhắc nhở phải giảm đi 1');
  assert(!reminderStatusAfterSubmit.pending_students.some(s => s.id === student8Auth.user.id), 'Sinh viên đã nộp bài không còn trong danh sách nhắc nhở');

  // Cán bộ gửi nhắc nhở thủ công với force = true -> chỉ gửi cho những sinh viên còn lại chưa nộp
  const manualForceSend = await emailReminderService.sendSurveyReminders(2, {
    triggerType: 'MANUAL_STAFF',
    force: true,
    actorUserId: staffAuth.user.id
  });
  assert.strictEqual(manualForceSend.sent_count, reminderStatusBefore.pending_count - 1, 'Gửi nhắc nhở cưỡng bức chỉ gửi cho sinh viên chưa nộp bài');
  console.log('  - Tự động loại sinh viên đã nộp bài khỏi danh sách nhắc hạn thành công');

  // Kiểm tra gửi email thật qua Brevo & Resend HTTP API (giả lập fetch) + đường dẫn /survey/:token
  const originalFetch = global.fetch;
  let lastFetchCall = null;
  global.fetch = async (url, opts) => {
    lastFetchCall = { url, body: JSON.parse(opts.body) };
    return {
      ok: true,
      status: 201,
      json: async () => ({ messageId: '<test-msg-id@brevo>' })
    };
  };

  process.env.BREVO_API_KEY = 'xkeysib-test-key';
  process.env.MAIL_FROM_EMAIL = 'notify@dlu.edu.vn';
  const brevoTest = await emailReminderService.sendTestReminder(2, '2312741@dlu.edu.vn', staffAuth.user);
  assert.strictEqual(brevoTest.status, 'SENT');
  assert.strictEqual(brevoTest.provider, 'BREVO');
  assert(lastFetchCall.url.includes('api.brevo.com'), 'Phải gọi endpoint Brevo HTTP API');
  assert(lastFetchCall.body.htmlContent.includes('/survey/dlu-thuvien-2025'), 'Link trong email phải trỏ đúng route /survey/:token');

  // Nếu API báo lỗi -> trả FAILED thay vì ngụy trang thành SIMULATED
  global.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ message: 'Invalid API key' })
  });
  const failedTest = await emailReminderService.sendTestReminder(2, '2312741@dlu.edu.vn', staffAuth.user);
  assert.strictEqual(failedTest.status, 'FAILED');
  assert.strictEqual(failedTest.error_message, 'Invalid API key');

  // Kiểm tra Resend HTTP API
  delete process.env.BREVO_API_KEY;
  delete process.env.MAIL_FROM_EMAIL;
  process.env.RESEND_API_KEY = 're_test_key';
  global.fetch = async (url, opts) => {
    lastFetchCall = { url, body: JSON.parse(opts.body) };
    return { ok: true, status: 200, json: async () => ({ id: 're_123' }) };
  };
  const resendTest = await emailReminderService.sendTestReminder(2, '2312741@dlu.edu.vn', staffAuth.user);
  assert.strictEqual(resendTest.status, 'SENT');
  assert.strictEqual(resendTest.provider, 'RESEND');
  assert(lastFetchCall.url.includes('api.resend.com'), 'Phải gọi endpoint Resend HTTP API');

  delete process.env.RESEND_API_KEY;
  global.fetch = originalFetch;

  // 8.7 Nhắc hạn theo mốc (20h còn lại -> mốc 24h, bỏ qua bảo lưu, tắt reminder_enabled)
  await expectError(() => surveyService.updateSurvey(2, { reminder_offsets: '24,24' }, adminAuth.user), 400);
  await expectError(() => surveyService.updateSurvey(2, { reminder_offsets: '800' }, adminAuth.user), 400);
  await expectError(() => surveyService.updateSurvey(2, { reminder_offsets: '168,120,72,48,24,3' }, adminAuth.user), 400);
  const fiveMilestones = await surveyService.updateSurvey(2, { reminder_offsets: '168,72,48,24,3' }, adminAuth.user);
  assert.strictEqual(fiveMilestones.reminder_offsets, '168,72,48,24,3', 'Phải cho phép cấu hình tối đa 5 mốc nhắc hạn tùy chỉnh');
  await surveyService.updateSurvey(2, { reminder_offsets: '72,24,3' }, adminAuth.user);

  const previewEmail = await emailReminderService.buildReminderPreview(2);
  assert(previewEmail.html.includes('Nguyễn Văn A'), 'Email xem trước phải dùng tên Nguyễn Văn A');

  const in20Hours = new Date(Date.now() + 20 * 3600 * 1000).toISOString();
  const milestoneSurvey = await surveyService.createSurvey({
    title: 'Khảo sát test mốc 20h',
    status: 'PUBLISHED',
    end_time: in20Hours,
    reminder_enabled: 1,
    reminder_offsets: '72,24,3',
    targets: [{ target_type: 'ALL', target_value: 'ALL' }]
  }, staffAuth.user);

  const mStatus = await emailReminderService.getSurveyReminderStatus(milestoneSurvey.id);
  assert(!mStatus.pending_students.some(s => s.student_code === '2211290'), 'Sinh viên bảo lưu không nằm trong danh sách nhận nhắc hạn');

  // Tắt reminder_enabled ở khảo sát 2 để scan chỉ chạy trên milestoneSurvey
  await surveyService.updateSurvey(2, { reminder_enabled: 0 }, adminAuth.user);
  const milestoneScan1 = await emailReminderService.scanAndSendAutoReminders();
  const msDetail1 = milestoneScan1.details.find(d => d.survey_id === milestoneSurvey.id);
  assert(msDetail1, 'Phải quét được khảo sát còn 20h');
  assert.strictEqual(msDetail1.offset_hours, 24, 'Còn 20h với mốc 72,24,3 phải chọn mốc 24');
  assert.strictEqual(msDetail1.sent_count, mStatus.pending_count, 'Gửi đúng số sinh viên đang học chưa nộp');
  assert(!msDetail1.reminders.some(r => r.recipient_email === '2211290@dlu.edu.vn'), 'Sinh viên bảo lưu không nhận email');

  const milestoneScan2 = await emailReminderService.scanAndSendAutoReminders();
  assert.strictEqual(milestoneScan2.total_emails_sent, 0, 'Quét lần 2 ở cùng mốc 24h phải gửi 0');

  await surveyService.updateSurvey(milestoneSurvey.id, { reminder_enabled: 0 }, staffAuth.user);
  const disabledScan = await emailReminderService.scanAndSendAutoReminders();
  assert.strictEqual(disabledScan.total_emails_sent, 0, 'Khi tắt reminder_enabled phải không gửi');

  const manualHistory = await emailReminderService.getSurveyReminderStatus(2);
  assert(manualHistory.recent_reminders.some(r => r.trigger_type === 'MANUAL_STAFF' && r.sender_name === 'ThS. Nguyễn Văn Hải'), 'Lịch sử gửi thủ công phải lưu sender_name');

  console.log('  - Nhắc hạn theo mốc (20h -> mốc 24h), xem trước email, bảo lưu & tắt nhắc tự động hoạt động chính xác');
  console.log('Module 7 PASS\n');

  // 9. Test Background Monitoring, Alert Throttling & /api/health
  console.log('Kiểm tra Module 8: Giám sát lỗi chạy ngầm, Cảnh báo & /api/health...');
  alertService.resetThrottle();

  const failingSurvey = await surveyService.createSurvey({
    title: 'Khảo sát test lỗi mail',
    status: 'PUBLISHED',
    end_time: in20Hours,
    reminder_enabled: 1,
    reminder_offsets: '72,24,3',
    targets: [{ target_type: 'ALL', target_value: 'ALL' }]
  }, staffAuth.user);

  const originalDispatch = emailReminderService.dispatchEmail.bind(emailReminderService);
  const originalAlertNotify = alertService.notify.bind(alertService);
  let realAlertCalls = 0;
  alertService.notify = async (key, subject, text, opts) => {
    const res = await originalAlertNotify(key, subject, text, opts);
    if (res.sent && !res.throttled) realAlertCalls++;
    return res;
  };
  emailReminderService.dispatchEmail = async () => {
    throw new Error('SMTP connection timeout');
  };

  await emailReminderService.scanAndSendAutoReminders();
  const partialRun = db.get('SELECT * FROM job_runs ORDER BY id DESC LIMIT 1');
  assert.strictEqual(partialRun.status, 'PARTIAL', 'Khi gửi email lỗi phải ghi job_runs.status = PARTIAL');
  assert(partialRun.emails_failed > 0, 'Phải đếm đúng emails_failed');
  const failedReminderRow = db.get('SELECT * FROM email_reminders WHERE survey_id = ? AND status = ? LIMIT 1', [failingSurvey.id, 'FAILED']);
  assert(failedReminderRow, 'Phải có bản ghi FAILED trong email_reminders');
  assert.strictEqual(realAlertCalls, 1, 'alertService.notify phải được gọi thực 1 lần khi quét PARTIAL');

  const throttledRes = await alertService.notify('REMINDER_SCAN_PARTIAL', 'Lặp lại', 'Thử gọi lại trong 30 phút');
  assert.strictEqual(throttledRes.throttled, true, 'Gọi lại cùng key trong 30 phút phải bị throttle');
  assert.strictEqual(realAlertCalls, 1, 'Không gửi thêm cảnh báo trong 30 phút');

  emailReminderService.dispatchEmail = originalDispatch;
  alertService.notify = originalAlertNotify;
  await surveyService.updateSurvey(failingSurvey.id, { reminder_enabled: 0 }, staffAuth.user);

  await emailReminderService.scanAndSendAutoReminders();
  const okRun = db.get('SELECT * FROM job_runs ORDER BY id DESC LIMIT 1');
  assert.strictEqual(okRun.status, 'SUCCESS');

  const httpServer = await new Promise((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  try {
    const { port } = httpServer.address();
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.strictEqual(healthRes.status, 200, 'GET /api/health phải trả HTTP 200 sau lượt quét SUCCESS');
    const healthJson = await healthRes.json();
    assert.strictEqual(healthJson.status, 'ok');
    assert.strictEqual(healthJson.db, 'ok');
    assert.strictEqual(healthJson.scheduler_late, false);
    assert.strictEqual(healthJson.last_reminder_scan.status, 'SUCCESS');
    const rawHealth = JSON.stringify(healthJson);
    assert(!rawHealth.includes('@dlu.edu.vn'), '/api/health không được lộ email người dùng');
  } finally {
    await new Promise((resolve) => httpServer.close(resolve));
  }

  console.log('  - Ghi nhận PARTIAL, throttle cảnh báo 30 phút và GET /api/health trả status ok chính xác');
  console.log('Module 8 PASS\n');

  console.log('Kiểm tra Module 9: Sinh khảo sát & phản hồi mẫu (công khai + ẩn danh)...');
  const genFirst = await demoSurveyGeneratorService.generateDemoSurveysAndResponses(adminAuth.user);
  assert.strictEqual(genFirst.surveys_created, 4, 'Phải tạo đúng 4 khảo sát mẫu mới');
  assert(genFirst.responses_added > 0, 'Phải thêm phản hồi mẫu');
  assert(genFirst.public_responses_added > 0, 'Phải có phản hồi công khai');
  assert(genFirst.anonymous_responses_added > 0, 'Phải có phản hồi ẩn danh');

  const deferredRow = db.get("SELECT id FROM users WHERE student_code = '2211290'");
  if (deferredRow) {
    const deferredRespCount = db.get('SELECT COUNT(*) as cnt FROM survey_responses WHERE student_id = ?', [deferredRow.id]);
    assert.strictEqual(Number(deferredRespCount.cnt), 0, 'Không được sinh phản hồi cho sinh viên bảo lưu');
  }

  const leakedIp = db.get('SELECT COUNT(*) as cnt FROM survey_responses WHERE COALESCE(is_anonymous, 0) = 1 AND ip_address IS NOT NULL');
  assert.strictEqual(Number(leakedIp.cnt), 0, 'Phản hồi ẩn danh không được lưu địa chỉ IP');

  const demoAnonSurvey = db.get("SELECT id FROM surveys WHERE access_token = 'dlu-an-danh-moi-truong-hoc-tap-2026'");
  assert(demoAnonSurvey, 'Phải có khảo sát ẩn danh bắt buộc');
  const anonSurveyCounts = db.get(`
    SELECT SUM(CASE WHEN COALESCE(is_anonymous, 0) = 0 THEN 1 ELSE 0 END) as pub_cnt,
           SUM(CASE WHEN COALESCE(is_anonymous, 0) = 1 THEN 1 ELSE 0 END) as anon_cnt
    FROM survey_responses WHERE survey_id = ?
  `, [demoAnonSurvey.id]);
  assert.strictEqual(Number(anonSurveyCounts.pub_cnt || 0), 0, 'Khảo sát ẩn danh bắt buộc không được có phản hồi công khai');
  assert(Number(anonSurveyCounts.anon_cnt || 0) > 0, 'Khảo sát ẩn danh bắt buộc phải có phản hồi ẩn danh');

  const genSecond = await demoSurveyGeneratorService.generateDemoSurveysAndResponses(adminAuth.user);
  assert.strictEqual(genSecond.surveys_created, 0, 'Gọi lại lần 2 không được tạo trùng khảo sát');
  assert.strictEqual(genSecond.responses_added, 0, 'Gọi lại lần 2 không được thêm trùng phản hồi');

  const hk2Survey = db.get("SELECT id FROM surveys WHERE access_token = 'dlu-cntt-giangday-hk2-2026'");
  const hk2Analytics = await analyticsService.getSurveyAnalytics(hk2Survey.id);
  assert(hk2Analytics.summary.overall_satisfaction_score > 0, 'Điểm trung bình thống kê khảo sát mẫu phải > 0');
  assert(hk2Analytics.identity_breakdown.all.count > 0, 'identity_breakdown.all phải > 0');
  console.log(`  - Tạo 4 khảo sát mới, +${genFirst.responses_added} phản hồi (công khai: ${genFirst.public_responses_added}, ẩn danh: ${genFirst.anonymous_responses_added}), idempotent & analytics OK`);

  // Kiểm tra sao lưu & khôi phục CSDL SQLite (.db)
  const backup = dbBackupService.createBackupBuffer();
  assert(backup.buffer && backup.buffer.length > 4096, 'File sao lưu SQLite phải có kích thước > 4096 bytes');
  assert.strictEqual(backup.buffer.subarray(0, 16).toString('ascii'), 'SQLite format 3\0', 'Header file sao lưu phải là SQLite format 3');
  await expectError(async () => dbBackupService.restoreFromBuffer(Buffer.from('not a sqlite db'), adminAuth.user), 400);

  const countBeforeDelete = Number(db.get('SELECT COUNT(*) as cnt FROM survey_responses').cnt);
  db.run('DELETE FROM surveys WHERE id = ?', [hk2Survey.id]);
  assert(!db.get('SELECT id FROM surveys WHERE id = ?', [hk2Survey.id]), 'Khảo sát HK2 phải đã bị xóa trước khi khôi phục');

  const restoreStats = dbBackupService.restoreFromBuffer(backup.buffer, adminAuth.user);
  assert(db.get('SELECT id FROM surveys WHERE id = ?', [hk2Survey.id]), 'Khôi phục phải đưa lại khảo sát HK2 đã xóa');
  assert.strictEqual(restoreStats.responses, countBeforeDelete, 'Số lượng phản hồi sau khôi phục phải khớp tuyệt đối');
  const fkState = db.get('PRAGMA foreign_keys');
  assert.strictEqual(Number(fkState.foreign_keys), 1, 'PRAGMA foreign_keys phải được bật lại sau khi khôi phục');
  console.log(`  - Sao lưu (${backup.buffer.length} bytes) & khôi phục CSDL SQLite nguyên vẹn, kiểm tra header & foreign_keys OK`);

  // Kiểm tra xóa danh sách sinh viên mẫu (giữ nguyên Admin/Staff và không tạo response mồ côi)
  const delSampleRes = studentImportService.deleteSampleStudents(adminAuth.user);
  assert.strictEqual(delSampleRes.deleted_students, 13, 'Phải xóa đúng 13 sinh viên mẫu');
  const afterDelList = await studentImportService.listStudents();
  assert.strictEqual(afterDelList.sample_count, 0, 'Sau khi xóa phải còn 0 sinh viên mẫu');
  const orphanResp = db.get('SELECT COUNT(*) as cnt FROM survey_responses WHERE student_id IS NULL');
  assert.strictEqual(Number(orphanResp.cnt), 0, 'Không được còn phản hồi mồ côi student_id IS NULL');
  const staffAdminLeft = db.get("SELECT COUNT(*) as cnt FROM users WHERE role IN ('ADMIN', 'STAFF')");
  assert(Number(staffAdminLeft.cnt) >= 4, 'Tài khoản ADMIN và STAFF phải được giữ nguyên');
  console.log(`  - Xóa ${delSampleRes.deleted_students} SV mẫu (${delSampleRes.deleted_responses} phản hồi kèm theo), giữ nguyên Admin/Staff OK`);

  // Kiểm tra mặc định ALERT_EMAILS, Resend sandbox & xóa Staff vướng FOREIGN KEY surveys.created_by
  const prevAlertEmails = process.env.ALERT_EMAILS;
  const prevAdminEmails = process.env.ADMIN_EMAILS;
  delete process.env.ALERT_EMAILS;
  delete process.env.ADMIN_EMAILS;
  assert.deepStrictEqual(alertService.getAlertEmails(), ['2312741@dlu.edu.vn'], 'ALERT_EMAILS trống phải mặc định 2312741@dlu.edu.vn');
  if (prevAlertEmails !== undefined) process.env.ALERT_EMAILS = prevAlertEmails;
  if (prevAdminEmails !== undefined) process.env.ADMIN_EMAILS = prevAdminEmails;

  const savedFetch = global.fetch;
  const prevResendKey = process.env.RESEND_API_KEY;
  const prevBrevoKey = process.env.BREVO_API_KEY;
  const prevMailFrom = process.env.MAIL_FROM_EMAIL;
  delete process.env.BREVO_API_KEY;
  delete process.env.MAIL_FROM_EMAIL;
  process.env.RESEND_API_KEY = 're_sandbox_test';
  let resendCalls = 0;
  global.fetch = async () => {
    resendCalls++;
    return { ok: true, status: 200, json: async () => ({ id: 're_sb_1' }) };
  };
  const sbOwnerRes = await emailReminderService.dispatchEmail({ to: '2312741@dlu.edu.vn', subject: 'Test', html: '<p>Hi</p>' });
  assert.strictEqual(sbOwnerRes.status, 'SENT', 'Resend sandbox phải gửi thật tới 2312741@dlu.edu.vn');
  assert.strictEqual(resendCalls, 1);
  const sbOtherRes = await emailReminderService.dispatchEmail({ to: '2212338@dlu.edu.vn', subject: 'Test', html: '<p>Hi</p>' });
  assert.strictEqual(sbOtherRes.status, 'SIMULATED', 'Resend sandbox phải mô phỏng cho email SV khác để tránh lỗi 403');
  assert.strictEqual(sbOtherRes.errorMessage, null);
  assert.strictEqual(resendCalls, 1, 'Không được gọi API Resend cho email ngoài whitelist sandbox');
  global.fetch = savedFetch;
  if (prevResendKey !== undefined) process.env.RESEND_API_KEY = prevResendKey; else delete process.env.RESEND_API_KEY;
  if (prevBrevoKey !== undefined) process.env.BREVO_API_KEY = prevBrevoKey;
  if (prevMailFrom !== undefined) process.env.MAIL_FROM_EMAIL = prevMailFrom;

  const staffSurveyCountBefore = Number(db.get('SELECT COUNT(*) as cnt FROM surveys WHERE created_by = 2').cnt);
  assert(staffSurveyCountBefore > 0, 'Cán bộ ID 2 phải có khảo sát để kiểm thử chuyển quyền created_by');
  await userService.deleteUser(2, adminAuth.user);
  assert(!db.get('SELECT id FROM users WHERE id = 2'), 'Cán bộ ID 2 phải đã bị xóa không lỗi khóa ngoại');
  const staffSurveyCountAfter = Number(db.get('SELECT COUNT(*) as cnt FROM surveys WHERE created_by = 2').cnt);
  assert.strictEqual(staffSurveyCountAfter, 0, 'Khảo sát của Cán bộ đã xóa phải được chuyển sang Admin');
  console.log(`  - Mặc định ALERT_EMAILS, Resend Sandbox & xóa Cán bộ chuyển quyền ${staffSurveyCountBefore} khảo sát sang Admin OK`);

  // Kiểm tra tính đúng thời gian còn lại thực tế & múi giờ UTC+7 trong email nhắc hạn
  const fixedNow = Date.parse('2026-12-26T07:00:00.000Z'); // 14:00 26/12/2026 UTC+7
  assert.strictEqual(
    emailReminderService.parseDate('2026-12-27 14:00:00').toISOString(),
    '2026-12-27T07:00:00.000Z',
    'Chuỗi ngày giờ không có offset phải được hiểu theo giờ Việt Nam UTC+7'
  );
  assert(
    emailReminderService.buildReminderSubject({
      surveyTitle: 'Test',
      endTime: new Date(fixedNow + 48 * 3600000).toISOString(),
      offsetHours: 72,
      triggerType: 'AUTO_CRON',
      nowMs: fixedNow
    }).includes('Còn 2 ngày để hoàn thành'),
    'Còn 48h không được ghi sai thành Còn 3 ngày'
  );
  assert(
    emailReminderService.buildReminderSubject({
      surveyTitle: 'Test',
      endTime: new Date(fixedNow + (24 * 60 + 10) * 60000).toISOString(),
      offsetHours: 72,
      triggerType: 'AUTO_CRON',
      nowMs: fixedNow
    }).includes('Còn 1 ngày để hoàn thành'),
    'Còn 24h 10p phải ghi Còn 1 ngày'
  );
  assert(
    emailReminderService.buildReminderSubject({
      surveyTitle: 'Test',
      endTime: new Date(fixedNow + 36 * 3600000).toISOString(),
      offsetHours: 72,
      triggerType: 'AUTO_CRON',
      nowMs: fixedNow
    }).includes('Còn 1 ngày 12 giờ để hoàn thành'),
    'Còn 36h phải ghi Còn 1 ngày 12 giờ'
  );
  assert(
    emailReminderService.buildReminderSubject({
      surveyTitle: 'Test',
      endTime: new Date(fixedNow + 20 * 3600000).toISOString(),
      offsetHours: 24,
      triggerType: 'AUTO_CRON',
      nowMs: fixedNow
    }).includes('Còn 20 giờ để hoàn thành'),
    'Còn 20h phải ghi Còn 20 giờ'
  );
  const remHtml = emailReminderService.buildReminderEmailHtml({
    studentName: 'Nguyễn Thanh Tâm',
    studentCode: '2312741',
    surveyTitle: 'Khảo sát Thư viện',
    endTime: new Date(fixedNow + 24 * 3600000).toISOString(),
    surveyLink: 'https://example.com',
    nowMs: fixedNow
  });
  assert(remHtml.includes('Thời gian còn lại: <strong>Còn 1 ngày</strong>'), 'Nội dung email phải hiển thị rõ Thời gian còn lại thực tế');
  console.log('  - Tính đúng thời gian còn lại thực tế & chuẩn múi giờ UTC+7 trong email nhắc hạn OK');
  console.log('Module 9 PASS\n');

  console.log('Tất cả 10 nhóm kiểm thử đã qua.');
}

runTests().catch(err => {
  console.error('[test] Lỗi kiểm thử:', err);
  process.exit(1);
});
