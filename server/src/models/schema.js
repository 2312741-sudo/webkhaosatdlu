const db = require('../config/db');

function ensureColumn(tableName, columnName, columnDef) {
  const columns = db.query(`PRAGMA table_info(${tableName})`);
  const exists = columns.some((col) => col.name === columnName);
  if (!exists) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDef};`);
  }
}

function initSchema() {
  const schemaSql = `
    -- 1. Bảng Khoa / Phòng ban
    CREATE TABLE IF NOT EXISTS faculties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. Bảng Người dùng (Sinh viên, Cán bộ khảo sát, Quản trị viên)
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_code TEXT UNIQUE,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('STUDENT', 'STAFF', 'ADMIN')),
      faculty_id INTEGER REFERENCES faculties(id) ON DELETE SET NULL,
      class_name TEXT,
      academic_year TEXT,
      is_active INTEGER DEFAULT 1,
      enrollment_status TEXT DEFAULT 'STUDYING',
      imported_at DATETIME,
      profile_source TEXT DEFAULT 'MANUAL',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. Bảng Phiếu khảo sát
    CREATE TABLE IF NOT EXISTS surveys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      faculty_id INTEGER REFERENCES faculties(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT', 'PUBLISHED', 'CLOSED')),
      start_time DATETIME,
      end_time DATETIME,
      is_anonymous INTEGER DEFAULT 0,
      reminder_enabled INTEGER DEFAULT 1,
      reminder_offsets TEXT DEFAULT '72,24,3',
      access_token TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 4. Bảng Đối tượng áp dụng của khảo sát (Khoa, Khóa, Lớp, Tất cả)
    CREATE TABLE IF NOT EXISTS survey_targets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL CHECK(target_type IN ('ALL', 'FACULTY', 'CLASS', 'ACADEMIC_YEAR')),
      target_value TEXT NOT NULL
    );

    -- 5. Bảng Câu hỏi
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL CHECK(question_type IN ('SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'LIKERT_5', 'TEXT')),
      is_required INTEGER DEFAULT 1,
      order_index INTEGER DEFAULT 0,
      category TEXT DEFAULT 'Chung',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 6. Bảng Tùy chọn cho câu hỏi trắc nghiệm
    CREATE TABLE IF NOT EXISTS question_options (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      option_text TEXT NOT NULL,
      score_value INTEGER DEFAULT NULL,
      order_index INTEGER DEFAULT 0
    );

    -- 7. Bảng Lượt nộp bài khảo sát
    CREATE TABLE IF NOT EXISTS survey_responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      student_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completion_time_seconds INTEGER DEFAULT 0,
      ip_address TEXT,
      is_anonymous INTEGER DEFAULT 0,
      UNIQUE(survey_id, student_id)
    );

    -- 8. Bảng Câu trả lời chi tiết
    CREATE TABLE IF NOT EXISTS answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      response_id INTEGER NOT NULL REFERENCES survey_responses(id) ON DELETE CASCADE,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      selected_option_id INTEGER REFERENCES question_options(id) ON DELETE SET NULL,
      selected_option_ids_json TEXT,
      rating_value INTEGER,
      text_answer TEXT
    );

    -- 9. Bảng Nhật ký hoạt động (Audit log)
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 10. Bảng Nhắc nhở Email Khảo sát (Email Reminders)
    CREATE TABLE IF NOT EXISTS email_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_email TEXT NOT NULL,
      student_name TEXT,
      subject TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SENT' CHECK(status IN ('SENT', 'SIMULATED', 'FAILED')),
      trigger_type TEXT NOT NULL DEFAULT 'AUTO_CRON' CHECK(trigger_type IN ('AUTO_CRON', 'MANUAL_STAFF')),
      offset_hours INTEGER,
      attempt INTEGER DEFAULT 1,
      sent_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      preview_url TEXT,
      error_message TEXT,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 11. Bảng Lịch sử chạy tác vụ nền (Scheduler Job Runs)
    CREATE TABLE IF NOT EXISTS job_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_name TEXT NOT NULL,
      started_at DATETIME NOT NULL,
      finished_at DATETIME,
      status TEXT NOT NULL CHECK(status IN ('RUNNING', 'SUCCESS', 'PARTIAL', 'FAILED')),
      surveys_checked INTEGER DEFAULT 0,
      emails_sent INTEGER DEFAULT 0,
      emails_failed INTEGER DEFAULT 0,
      error_message TEXT
    );

    -- 12. Bảng Lỗi hệ thống (System Errors)
    CREATE TABLE IF NOT EXISTS system_errors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      message TEXT NOT NULL,
      detail TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Index cho bảng mới và bảng hiện có
    CREATE INDEX IF NOT EXISTS idx_surveys_status ON surveys(status);
    CREATE INDEX IF NOT EXISTS idx_surveys_created_by ON surveys(created_by);
    CREATE INDEX IF NOT EXISTS idx_questions_survey ON questions(survey_id);
    CREATE INDEX IF NOT EXISTS idx_responses_survey ON survey_responses(survey_id);
    CREATE INDEX IF NOT EXISTS idx_responses_student ON survey_responses(student_id);
    CREATE INDEX IF NOT EXISTS idx_answers_response ON answers(response_id);
    CREATE INDEX IF NOT EXISTS idx_answers_question ON answers(question_id);
    CREATE INDEX IF NOT EXISTS idx_reminders_survey_student ON email_reminders(survey_id, student_id);
  `;

  db.exec(schemaSql);

  // Migration idempotent cho các DB đã tạo trước đó
  ensureColumn('survey_responses', 'is_anonymous', 'INTEGER DEFAULT 0');
  ensureColumn('users', 'enrollment_status', "TEXT DEFAULT 'STUDYING'");
  ensureColumn('users', 'imported_at', 'DATETIME');
  ensureColumn('users', 'profile_source', "TEXT DEFAULT 'MANUAL'");
  ensureColumn('surveys', 'reminder_enabled', 'INTEGER DEFAULT 1');
  ensureColumn('surveys', 'reminder_offsets', "TEXT DEFAULT '72,24,3'");
  ensureColumn('email_reminders', 'offset_hours', 'INTEGER');
  ensureColumn('email_reminders', 'attempt', 'INTEGER DEFAULT 1');
  ensureColumn('email_reminders', 'sent_by', 'INTEGER REFERENCES users(id) ON DELETE SET NULL');

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_users_enrollment_status ON users(enrollment_status);
    CREATE INDEX IF NOT EXISTS idx_users_class_name ON users(class_name);
    CREATE INDEX IF NOT EXISTS idx_reminders_survey_student_offset ON email_reminders(survey_id, student_id, offset_hours);
  `);

  console.log('[db] khởi tạo lược đồ thành công.');
}

module.exports = { initSchema, ensureColumn };
