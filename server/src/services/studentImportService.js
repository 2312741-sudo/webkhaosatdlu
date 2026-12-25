const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const ExcelJS = require('exceljs');
const db = require('../config/db');
const { logAction } = require('../utils/auditLogger');

const PREVIEW_TTL_MS = 15 * 60 * 1000;
const ENROLLMENT_VALUES = new Set(['STUDYING', 'DEFERRED', 'DROPPED']);
const SAMPLE_STUDENT_CODES = [
  '2111234', '2111235', '2111240',
  '2211236', '2211237', '2211250',
  '2311238', '2311239', '2311260',
  '2411270', '2411271',
  '2211290', '2211291'
];

class StudentImportService {
  constructor() {
    this.previewCache = new Map();
  }

  cleanupExpiredPreviews() {
    const now = Date.now();
    for (const [id, entry] of this.previewCache.entries()) {
      if (entry.expiresAt <= now) {
        this.previewCache.delete(id);
      }
    }
  }

  stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }

  normalizeText(str) {
    return String(str || '').trim().replace(/\s+/g, ' ');
  }

  normalizeNoAccent(str) {
    return this.stripDiacritics(this.normalizeText(str)).toLowerCase();
  }

  cellToString(cellValue) {
    if (cellValue === null || cellValue === undefined) return '';
    if (typeof cellValue === 'object') {
      if (cellValue.text !== undefined) return String(cellValue.text);
      if (Array.isArray(cellValue.richText)) {
        return cellValue.richText.map((part) => part.text || '').join('');
      }
      if (cellValue.result !== undefined) return String(cellValue.result);
    }
    return String(cellValue);
  }

  /**
   * Ánh xạ tiêu đề cột (chấp nhận viết hoa/thường, thừa khoảng trắng, có/không dấu)
   * Xử lý riêng cặp "Khóa" và "Khoa" khi người dùng viết không dấu
   */
  resolveColumnMap(headerRowValues) {
    const map = {};
    const ambiguousKhoaCols = [];

    headerRowValues.forEach((rawHeader, colIdx) => {
      const cleanAccented = this.normalizeText(rawHeader).toLowerCase();
      const cleanNoAccent = this.normalizeNoAccent(rawHeader);
      if (!cleanNoAccent) return;

      if (['mssv', 'ma sv', 'ma sinh vien', 'ma so sinh vien', 'student_code'].includes(cleanNoAccent)) {
        map.student_code = colIdx;
      } else if (['ho ten', 'ho va ten', 'ten', 'full_name'].includes(cleanNoAccent)) {
        map.full_name = colIdx;
      } else if (['email', 'mail', 'email dlu'].includes(cleanNoAccent)) {
        map.email = colIdx;
      } else if (['lop', 'lop sinh hoat', 'class_name'].includes(cleanNoAccent)) {
        map.class_name = colIdx;
      } else if (
        cleanAccented.includes('khóa') ||
        ['khoa dao tao', 'nien khoa', 'khoa hoc', 'academic_year'].includes(cleanNoAccent)
      ) {
        map.academic_year = colIdx;
      } else if (
        cleanAccented === 'khoa' ||
        cleanAccented.startsWith('khoa ') ||
        ['don vi', 'ma khoa', 'faculty', 'faculty_id'].includes(cleanNoAccent)
      ) {
        if (cleanNoAccent === 'khoa' && cleanAccented === 'khoa') {
          ambiguousKhoaCols.push(colIdx);
        } else {
          map.faculty = colIdx;
        }
      } else if (['trang thai', 'trang thai hoc tap', 'enrollment_status', 'tinh trang'].includes(cleanNoAccent)) {
        map.enrollment_status = colIdx;
      }
    });

    // Phân giải khi file viết không dấu có 1 hoặc 2 cột đều ghi "khoa"
    if (ambiguousKhoaCols.length >= 2) {
      if (map.academic_year === undefined) map.academic_year = ambiguousKhoaCols[0];
      if (map.faculty === undefined) map.faculty = ambiguousKhoaCols[1];
    } else if (ambiguousKhoaCols.length === 1) {
      if (map.faculty === undefined) {
        map.faculty = ambiguousKhoaCols[0];
      } else if (map.academic_year === undefined) {
        map.academic_year = ambiguousKhoaCols[0];
      }
    }

    return map;
  }

  normalizeAcademicYear(raw) {
    const val = this.normalizeText(raw).toUpperCase();
    if (!val) return '';
    if (/^\d{1,3}$/.test(val)) return `K${val}`;
    if (/^K\d{1,3}$/.test(val)) return val;
    return val;
  }

  parseEnrollmentStatus(raw) {
    const val = this.normalizeNoAccent(raw);
    if (!val) return { valid: true, value: 'STUDYING' };
    if (['dang hoc', 'studying'].includes(val)) return { valid: true, value: 'STUDYING' };
    if (['bao luu', 'deferred'].includes(val)) return { valid: true, value: 'DEFERRED' };
    if (['thoi hoc', 'dropped'].includes(val)) return { valid: true, value: 'DROPPED' };
    return { valid: false, value: raw };
  }

  resolveFaculty(raw, faculties) {
    const cleaned = this.normalizeText(raw);
    if (!cleaned) return { valid: true, faculty: null };
    const lower = cleaned.toLowerCase();
    const noAccent = this.normalizeNoAccent(cleaned);

    const matched = faculties.find(
      (f) =>
        f.code.toLowerCase() === lower ||
        f.name.toLowerCase() === lower ||
        this.normalizeNoAccent(f.name) === noAccent
    );
    if (!matched) {
      return { valid: false, faculty: null };
    }
    return { valid: true, faculty: matched };
  }

  /**
   * Tạo file Excel mẫu danh sách sinh viên gồm 2 sheet: "Danh sách" và "Hướng dẫn"
   */
  async generateTemplateWorkbook() {
    const faculties = db.query('SELECT code, name FROM faculties ORDER BY id ASC');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Hệ thống Khảo sát DLU';

    const listSheet = workbook.addWorksheet('Danh sách');
    const headers = ['MSSV', 'Họ tên', 'Email', 'Lớp', 'Khóa', 'Khoa', 'Trạng thái'];
    const headerRow = listSheet.addRow(headers);
    headerRow.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1B4D3E' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });

    listSheet.addRow(['2312001', 'Nguyễn Văn An', '2312001@dlu.edu.vn', 'CTK47', 'K47', 'CNTT', 'Đang học']);
    listSheet.addRow(['2211291', 'Phạm Thị Ngọc Hân', '2211291@dlu.edu.vn', 'CTK47', 'K47', 'CNTT', 'Bảo lưu']);

    listSheet.columns = [
      { width: 14 },
      { width: 26 },
      { width: 26 },
      { width: 12 },
      { width: 10 },
      { width: 14 },
      { width: 14 }
    ];

    const guideSheet = workbook.addWorksheet('Hướng dẫn');
    guideSheet.addRow(['Cột', 'Bắt buộc', 'Định dạng / Giá trị hợp lệ']);
    guideSheet.getRow(1).font = { bold: true };
    guideSheet.addRow(['MSSV', 'Có', 'Mã số sinh viên (vd: 2312001), dùng làm khóa cập nhật']);
    guideSheet.addRow(['Họ tên', 'Có', 'Họ và tên đầy đủ của sinh viên']);
    guideSheet.addRow(['Email', 'Có', 'Email trường kết thúc bằng @dlu.edu.vn']);
    guideSheet.addRow(['Lớp', 'Không', 'Tên lớp sinh hoạt (vd: CTK47)']);
    guideSheet.addRow(['Khóa', 'Không', 'Khóa đào tạo (vd: K47 hoặc 47)']);
    guideSheet.addRow(['Khoa', 'Không', `Mã khoa (${faculties.map((f) => f.code).join(', ')}) hoặc đúng tên khoa`]);
    guideSheet.addRow(['Trạng thái', 'Không', 'Đang học | Bảo lưu | Thôi học (để trống = Đang học)']);
    guideSheet.columns = [{ width: 16 }, { width: 12 }, { width: 65 }];

    return workbook;
  }

  /**
   * Đọc file Excel và kiểm tra dữ liệu (không ghi CSDL)
   */
  async previewImport(buffer) {
    this.cleanupExpiredPreviews();

    if (!buffer || buffer.length === 0) {
      throw { statusCode: 400, message: 'File tải lên bị rỗng. Vui lòng chọn lại file .xlsx.' };
    }

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer);
    } catch (_) {
      throw { statusCode: 400, message: 'Không thể đọc file Excel. Hãy đảm bảo file có định dạng .xlsx hợp lệ.' };
    }

    const sheet = workbook.worksheets[0];
    if (!sheet) {
      throw { statusCode: 400, message: 'File Excel không có trang tính (sheet) nào.' };
    }

    const headerRow = sheet.getRow(1);
    const headerValues = [];
    const maxCol = Math.max(headerRow.cellCount || 0, 10);
    for (let c = 1; c <= maxCol; c++) {
      headerValues[c] = this.cellToString(headerRow.getCell(c).value);
    }

    const colMap = this.resolveColumnMap(headerValues);
    const missingRequired = [];
    if (!colMap.student_code) missingRequired.push('MSSV');
    if (!colMap.full_name) missingRequired.push('Họ tên');
    if (!colMap.email) missingRequired.push('Email');
    if (missingRequired.length > 0) {
      throw {
        statusCode: 400,
        message: `File thiếu cột bắt buộc: ${missingRequired.join(', ')}. Tải file mẫu và điền lại.`
      };
    }

    const faculties = db.query('SELECT id, code, name FROM faculties');
    const existingUsers = db.query(`
      SELECT id, student_code, email, full_name, role, faculty_id, class_name, academic_year, enrollment_status
      FROM users
    `);

    const byStudentCode = new Map();
    const byEmail = new Map();
    for (const u of existingUsers) {
      if (u.student_code) byStudentCode.set(String(u.student_code).trim().toUpperCase(), u);
      if (u.email) byEmail.set(String(u.email).trim().toLowerCase(), u);
    }

    // Đếm tần suất MSSV & Email trong file để gắn lỗi trùng lặp cho mọi dòng trùng
    const rawRows = [];
    const codeCounts = new Map();
    const emailCounts = new Map();

    for (let r = 2; r <= sheet.rowCount; r++) {
      const row = sheet.getRow(r);
      const getVal = (colIdx) => (colIdx ? this.cellToString(row.getCell(colIdx).value) : '');

      const studentCode = this.normalizeText(getVal(colMap.student_code));
      const fullName = this.normalizeText(getVal(colMap.full_name));
      const email = this.normalizeText(getVal(colMap.email)).toLowerCase();
      const className = this.normalizeText(getVal(colMap.class_name)).toUpperCase();
      const academicYear = this.normalizeAcademicYear(getVal(colMap.academic_year));
      const facultyRaw = this.normalizeText(getVal(colMap.faculty));
      const statusRaw = this.normalizeText(getVal(colMap.enrollment_status));

      if (!studentCode && !fullName && !email && !className && !academicYear && !facultyRaw && !statusRaw) {
        continue;
      }

      if (studentCode) {
        const key = studentCode.toUpperCase();
        codeCounts.set(key, (codeCounts.get(key) || 0) + 1);
      }
      if (email) {
        emailCounts.set(email, (emailCounts.get(email) || 0) + 1);
      }

      rawRows.push({
        rowNumber: r,
        studentCode,
        fullName,
        email,
        className,
        academicYear,
        facultyRaw,
        statusRaw
      });
    }

    if (rawRows.length === 0) {
      throw { statusCode: 400, message: 'File Excel không có dòng dữ liệu sinh viên nào.' };
    }

    const analyzedRows = [];
    const summary = { total: 0, create: 0, update: 0, unchanged: 0, error: 0, valid: 0 };

    for (const raw of rawRows) {
      const errors = [];
      const warnings = [];

      if (!raw.studentCode) errors.push('Thiếu MSSV');
      if (!raw.fullName) errors.push('Thiếu Họ tên');
      if (!raw.email) {
        errors.push('Thiếu Email');
      } else if (!raw.email.endsWith('@dlu.edu.vn')) {
        errors.push('Email phải có đuôi @dlu.edu.vn');
      }

      const facultyRes = this.resolveFaculty(raw.facultyRaw, faculties);
      if (!facultyRes.valid) {
        errors.push(`Khoa không tồn tại: ${raw.facultyRaw}`);
      }

      const statusRes = this.parseEnrollmentStatus(raw.statusRaw);
      if (!statusRes.valid) {
        errors.push(`Trạng thái không hợp lệ: ${raw.statusRaw}`);
      }

      const codeKey = raw.studentCode.toUpperCase();
      if (raw.studentCode && (codeCounts.get(codeKey) || 0) > 1) {
        errors.push(`Trùng MSSV ${raw.studentCode} trong file`);
      }
      if (raw.email && (emailCounts.get(raw.email) || 0) > 1) {
        errors.push(`Trùng Email ${raw.email} trong file`);
      }

      const dbByCode = raw.studentCode ? byStudentCode.get(codeKey) : null;
      const dbByEmail = raw.email ? byEmail.get(raw.email) : null;

      if ((dbByCode && dbByCode.role !== 'STUDENT') || (dbByEmail && dbByEmail.role !== 'STUDENT')) {
        errors.push('Email hoặc MSSV đang thuộc tài khoản Cán bộ / Quản trị viên');
      }

      if (dbByEmail && raw.studentCode && String(dbByEmail.student_code || '').toUpperCase() !== codeKey) {
        errors.push(`Email ${raw.email} đang thuộc MSSV khác (${dbByEmail.student_code || 'N/A'}) trong hệ thống`);
      }

      // Cảnh báo không chặn ghi
      if (raw.email && raw.email.includes('@') && raw.studentCode) {
        const localPart = raw.email.split('@')[0];
        if (localPart.toLowerCase() !== raw.studentCode.toLowerCase()) {
          warnings.push('Phần trước @ của email khác MSSV');
        }
      }

      if (raw.studentCode && raw.academicYear && /^\d{2}/.test(raw.studentCode)) {
        const inferredYear = `K${parseInt(raw.studentCode.substring(0, 2), 10) + 24}`;
        if (inferredYear !== raw.academicYear) {
          warnings.push(`Khóa ${raw.academicYear} khác khóa suy ra từ MSSV (${inferredYear})`);
        }
      }

      if (dbByCode && dbByCode.enrollment_status === 'DROPPED' && statusRes.valid && statusRes.value === 'STUDYING') {
        warnings.push('Sinh viên đang Thôi học sẽ được chuyển lại thành Đang học');
      }

      const normalized = {
        student_code: raw.studentCode,
        full_name: raw.fullName,
        email: raw.email,
        class_name: raw.className || null,
        academic_year: raw.academicYear || null,
        faculty_id: facultyRes.faculty ? facultyRes.faculty.id : null,
        faculty_code: facultyRes.faculty ? facultyRes.faculty.code : (raw.facultyRaw || ''),
        faculty_name: facultyRes.faculty ? facultyRes.faculty.name : '',
        enrollment_status: statusRes.valid ? statusRes.value : raw.statusRaw
      };

      let action = 'ERROR';
      let existingUserId = null;

      if (errors.length === 0) {
        if (!dbByCode) {
          action = 'CREATE';
          summary.create++;
        } else {
          existingUserId = dbByCode.id;
          const same =
            (dbByCode.email || '').toLowerCase() === normalized.email &&
            (dbByCode.full_name || '') === normalized.full_name &&
            (dbByCode.class_name || null) === normalized.class_name &&
            (dbByCode.academic_year || null) === normalized.academic_year &&
            (dbByCode.faculty_id || null) === normalized.faculty_id &&
            (dbByCode.enrollment_status || 'STUDYING') === normalized.enrollment_status;
          if (same) {
            action = 'UNCHANGED';
            summary.unchanged++;
          } else {
            action = 'UPDATE';
            summary.update++;
          }
        }
        summary.valid++;
      } else {
        summary.error++;
      }

      summary.total++;
      analyzedRows.push({
        rowNumber: raw.rowNumber,
        existingUserId,
        action,
        data: normalized,
        errors,
        warnings
      });
    }

    const previewId = crypto.randomUUID();
    const expiresAt = Date.now() + PREVIEW_TTL_MS;
    this.previewCache.set(previewId, {
      rows: analyzedRows,
      summary,
      expiresAt
    });

    return {
      previewId,
      expiresAt: new Date(expiresAt).toISOString(),
      summary,
      rows: analyzedRows
    };
  }

  /**
   * Ghi các dòng hợp lệ từ kết quả preview vào CSDL trong 1 transaction
   */
  async commitImport(previewId, adminUser) {
    this.cleanupExpiredPreviews();

    if (!previewId) {
      throw { statusCode: 400, message: 'Thiếu mã xác nhận bản xem trước (previewId).' };
    }

    const cached = this.previewCache.get(previewId);
    if (!cached || cached.expiresAt <= Date.now()) {
      throw { statusCode: 400, message: 'Phiên xem trước đã hết hạn (quá 15 phút) hoặc không tồn tại. Vui lòng tải lại file.' };
    }

    const validRows = cached.rows.filter((r) => r.errors.length === 0);
    const errorCount = cached.rows.filter((r) => r.errors.length > 0).length;

    let created = 0;
    let updated = 0;
    let unchanged = 0;
    const nowIso = new Date().toISOString();
    const randomHash = validRows.some((item) => item.action === 'CREATE')
      ? bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10)
      : null;

    db.transaction((tx) => {
      const insertStmt = tx.db.prepare(`
        INSERT INTO users (
          student_code, email, password_hash, full_name, role, faculty_id,
          class_name, academic_year, is_active, enrollment_status, profile_source, imported_at
        )
        VALUES (?, ?, ?, ?, 'STUDENT', ?, ?, ?, 1, ?, 'IMPORT', ?)
      `);

      const updateStmt = tx.db.prepare(`
        UPDATE users
        SET email = ?, full_name = ?, faculty_id = ?, class_name = ?, academic_year = ?,
            enrollment_status = ?, profile_source = 'IMPORT', imported_at = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND role = 'STUDENT'
      `);

      for (const item of validRows) {
        const d = item.data;
        if (item.action === 'CREATE') {
          insertStmt.run(
            d.student_code,
            d.email,
            randomHash,
            d.full_name,
            d.faculty_id,
            d.class_name,
            d.academic_year,
            ENROLLMENT_VALUES.has(d.enrollment_status) ? d.enrollment_status : 'STUDYING',
            nowIso
          );
          created++;
        } else if (item.action === 'UPDATE' && item.existingUserId) {
          updateStmt.run(
            d.email,
            d.full_name,
            d.faculty_id,
            d.class_name,
            d.academic_year,
            ENROLLMENT_VALUES.has(d.enrollment_status) ? d.enrollment_status : 'STUDYING',
            nowIso,
            item.existingUserId
          );
          updated++;
        } else {
          unchanged++;
        }
      }
    });

    this.previewCache.delete(previewId);

    logAction(
      adminUser?.id || null,
      'IMPORT_STUDENTS',
      'USER',
      null,
      `Nhập danh sách sinh viên: ${created} thêm mới, ${updated} cập nhật, ${unchanged} không đổi, ${errorCount} lỗi bỏ qua`
    );

    return {
      created,
      updated,
      unchanged,
      skipped_errors: errorCount,
      total_processed: validRows.length
    };
  }

  /**
   * Danh sách sinh viên có lọc & phân trang
   */
  async listStudents(query = {}) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const offset = (page - 1) * limit;

    let whereSql = ` WHERE u.role = 'STUDENT' `;
    const params = [];

    if (query.q && String(query.q).trim()) {
      const term = `%${String(query.q).trim()}%`;
      whereSql += ` AND (u.student_code LIKE ? OR u.full_name LIKE ? OR u.email LIKE ? OR u.class_name LIKE ?) `;
      params.push(term, term, term, term);
    }
    if (query.class_name && String(query.class_name).trim()) {
      whereSql += ` AND UPPER(u.class_name) = ? `;
      params.push(String(query.class_name).trim().toUpperCase());
    }
    if (query.academic_year && String(query.academic_year).trim()) {
      whereSql += ` AND UPPER(u.academic_year) = ? `;
      params.push(String(query.academic_year).trim().toUpperCase());
    }
    if (query.faculty_id) {
      whereSql += ` AND u.faculty_id = ? `;
      params.push(Number(query.faculty_id));
    }
    if (query.enrollment_status && ENROLLMENT_VALUES.has(String(query.enrollment_status).toUpperCase())) {
      whereSql += ` AND COALESCE(u.enrollment_status, 'STUDYING') = ? `;
      params.push(String(query.enrollment_status).toUpperCase());
    }

    const totalRow = db.get(`SELECT COUNT(*) as total FROM users u ${whereSql}`, params);
    const total = totalRow ? Number(totalRow.total) : 0;

    const items = db.query(`
      SELECT u.id, u.student_code, u.email, u.full_name, u.role, u.faculty_id,
             u.class_name, u.academic_year, u.is_active,
             COALESCE(u.enrollment_status, 'STUDYING') as enrollment_status,
             COALESCE(u.profile_source, 'MANUAL') as profile_source,
             u.imported_at, u.updated_at, u.created_at,
             f.name as faculty_name, f.code as faculty_code
      FROM users u
      LEFT JOIN faculties f ON u.faculty_id = f.id
      ${whereSql}
      ORDER BY u.student_code ASC, u.id DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    const classes = db.query(
      `SELECT DISTINCT class_name FROM users WHERE role = 'STUDENT' AND class_name IS NOT NULL AND TRIM(class_name) != '' ORDER BY class_name ASC`
    ).map((r) => r.class_name);

    const academicYears = db.query(
      `SELECT DISTINCT academic_year FROM users WHERE role = 'STUDENT' AND academic_year IS NOT NULL AND TRIM(academic_year) != '' ORDER BY academic_year ASC`
    ).map((r) => r.academic_year);

    const samplePlaceholders = SAMPLE_STUDENT_CODES.map(() => '?').join(',');
    const sampleCountRow = db.get(
      `SELECT COUNT(*) as total FROM users WHERE role = 'STUDENT' AND student_code IN (${samplePlaceholders})`,
      SAMPLE_STUDENT_CODES
    );

    return {
      items,
      sample_count: sampleCountRow ? Number(sampleCountRow.total) : 0,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      },
      filters: {
        classes,
        academicYears
      }
    };
  }

  /**
   * Xóa toàn bộ danh sách sinh viên mẫu (theo mã MSSV seedData.js) và phản hồi của họ
   */
  deleteSampleStudents(adminUser = null) {
    const placeholders = SAMPLE_STUDENT_CODES.map(() => '?').join(',');
    const matching = db.query(
      `SELECT id FROM users WHERE role = 'STUDENT' AND student_code IN (${placeholders})`,
      SAMPLE_STUDENT_CODES
    );

    if (matching.length === 0) {
      return { deleted_students: 0, deleted_responses: 0 };
    }

    const ids = matching.map((r) => r.id);
    const idPlaceholders = ids.map(() => '?').join(',');
    let deletedResponses = 0;
    let deletedStudents = 0;

    db.transaction((tx) => {
      const respRes = tx.run(
        `DELETE FROM survey_responses WHERE student_id IN (${idPlaceholders})`,
        ids
      );
      deletedResponses = Number(respRes.changes || 0);

      const userRes = tx.run(
        `DELETE FROM users WHERE id IN (${idPlaceholders}) AND role = 'STUDENT'`,
        ids
      );
      deletedStudents = Number(userRes.changes || 0);
    });

    logAction(
      adminUser?.id || null,
      'DELETE_SAMPLE_STUDENTS',
      'USER',
      null,
      `Xóa ${deletedStudents} sinh viên mẫu và ${deletedResponses} lượt phản hồi kèm theo`
    );

    return {
      deleted_students: deletedStudents,
      deleted_responses: deletedResponses
    };
  }

  /**
   * Xóa một sinh viên cụ thể theo ID (kèm phản hồi của sinh viên đó)
   */
  deleteStudent(studentId, adminUser = null) {
    const id = Number(studentId);
    if (!Number.isInteger(id) || id <= 0) {
      throw { statusCode: 400, message: 'ID sinh viên không hợp lệ.' };
    }

    const student = db.get('SELECT id, student_code, full_name, role FROM users WHERE id = ?', [id]);
    if (!student) {
      throw { statusCode: 404, message: 'Không tìm thấy sinh viên.' };
    }
    if (student.role !== 'STUDENT') {
      throw { statusCode: 400, message: 'Chỉ được xóa tài khoản có vai trò Sinh viên tại đây.' };
    }

    let deletedResponses = 0;
    db.transaction((tx) => {
      const respRes = tx.run('DELETE FROM survey_responses WHERE student_id = ?', [id]);
      deletedResponses = Number(respRes.changes || 0);
      tx.run("DELETE FROM users WHERE id = ? AND role = 'STUDENT'", [id]);
    });

    logAction(
      adminUser?.id || null,
      'DELETE_STUDENT',
      'USER',
      String(id),
      `Xóa sinh viên ${student.student_code || ''} - ${student.full_name} (kèm ${deletedResponses} lượt phản hồi)`
    );

    return {
      id,
      student_code: student.student_code,
      full_name: student.full_name,
      deleted_responses: deletedResponses
    };
  }
}

module.exports = new StudentImportService();
