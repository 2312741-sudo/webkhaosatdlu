const crypto = require('crypto');
const db = require('../config/db');
const { logAction } = require('../utils/auditLogger');

class SurveyService {
  /**
   * Lấy danh sách khảo sát dành cho Cán bộ / Quản trị viên
   */
  async getSurveysForManagement(user, query = {}) {
    let sql = `
      SELECT s.*, 
             u.full_name as creator_name,
             f.name as faculty_name,
             (SELECT COUNT(*) FROM questions q WHERE q.survey_id = s.id) as question_count,
             (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id = s.id) as response_count
      FROM surveys s
      JOIN users u ON s.created_by = u.id
      LEFT JOIN faculties f ON s.faculty_id = f.id
      WHERE 1=1
    `;
    const params = [];

    // Nếu là Cán bộ (STAFF), có thể cấu hình xem khảo sát do mình tạo hoặc cùng khoa
    if (user.role === 'STAFF') {
      if (user.facultyId) {
        sql += ` AND (s.created_by = ? OR s.faculty_id = ? OR s.faculty_id IS NULL)`;
        params.push(user.id, user.facultyId);
      } else {
        sql += ` AND s.created_by = ?`;
        params.push(user.id);
      }
    }

    if (query.status) {
      sql += ` AND s.status = ?`;
      params.push(query.status);
    }

    if (query.search) {
      sql += ` AND (s.title LIKE ? OR s.description LIKE ?)`;
      params.push(`%${query.search}%`, `%${query.search}%`);
    }

    sql += ` ORDER BY s.created_at DESC`;

    const surveys = db.query(sql, params);

    // Gắn thêm thông tin targets cho từng khảo sát
    for (const survey of surveys) {
      survey.targets = db.query('SELECT * FROM survey_targets WHERE survey_id = ?', [survey.id]);
    }

    return surveys;
  }

  /**
   * Lấy chi tiết một khảo sát theo ID (kèm câu hỏi và đối tượng áp dụng)
   */
  async getSurveyDetail(surveyId, user) {
    const survey = db.get(`
      SELECT s.*, 
             u.full_name as creator_name,
             f.name as faculty_name,
             (SELECT COUNT(*) FROM survey_responses r WHERE r.survey_id = s.id) as response_count
      FROM surveys s
      JOIN users u ON s.created_by = u.id
      LEFT JOIN faculties f ON s.faculty_id = f.id
      WHERE s.id = ?
    `, [surveyId]);

    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy phiếu khảo sát.' };
    }

    // Lấy danh sách đối tượng áp dụng
    survey.targets = db.query('SELECT * FROM survey_targets WHERE survey_id = ?', [surveyId]);

    // Lấy danh sách câu hỏi kèm các phương án lựa chọn
    const questions = db.query('SELECT * FROM questions WHERE survey_id = ? ORDER BY order_index ASC', [surveyId]);
    for (const q of questions) {
      if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(q.question_type)) {
        q.options = db.query('SELECT * FROM question_options WHERE question_id = ? ORDER BY order_index ASC', [q.id]);
      } else {
        q.options = [];
      }
    }
    survey.questions = questions;

    return survey;
  }

  /**
   * Chuẩn hóa và kiểm tra cặp thời gian mở / đóng khảo sát
   */
  normalizeAndValidateSchedule(startTimeInput, endTimeInput, fallbackStart = null, fallbackEnd = null) {
    const parseField = (val, fallback) => {
      if (val === undefined) return fallback;
      if (val === null || String(val).trim() === '') return null;
      const trimmed = String(val).trim();
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        throw { statusCode: 400, message: 'Định dạng thời gian mở hoặc đóng khảo sát không hợp lệ.' };
      }
      return trimmed;
    };

    const startTime = parseField(startTimeInput, fallbackStart);
    const endTime = parseField(endTimeInput, fallbackEnd);

    if (startTime && endTime && new Date(endTime) <= new Date(startTime)) {
      throw { statusCode: 400, message: 'Thời gian kết thúc (hạn chót) phải sau thời gian mở khảo sát.' };
    }

    return { startTime, endTime };
  }

  /**
   * Kiểm tra và chuẩn hóa cấu hình nhắc hạn tự động theo mốc
   */
  validateReminderConfig(reminderEnabledInput, reminderOffsetsInput, fallbackEnabled = 1, fallbackOffsets = '72,24,3') {
    const reminderEnabled = reminderEnabledInput === undefined
      ? (fallbackEnabled ? 1 : 0)
      : (reminderEnabledInput ? 1 : 0);

    if (reminderOffsetsInput === undefined || reminderOffsetsInput === null) {
      return {
        reminderEnabled,
        reminderOffsets: fallbackOffsets || '72,24,3'
      };
    }

    const rawList = Array.isArray(reminderOffsetsInput)
      ? reminderOffsetsInput
      : String(reminderOffsetsInput).split(',').map((s) => s.trim()).filter(Boolean);

    if (rawList.length === 0) {
      if (reminderEnabled === 1) {
        throw { statusCode: 400, message: 'Vui lòng chọn ít nhất 1 mốc nhắc hạn (giờ).' };
      }
      return { reminderEnabled: 0, reminderOffsets: fallbackOffsets || '72,24,3' };
    }

    if (rawList.length > 5) {
      throw { statusCode: 400, message: 'Chỉ được cấu hình tối đa 5 mốc nhắc hạn.' };
    }

    const parsed = [];
    const seen = new Set();
    for (const item of rawList) {
      const num = Number(item);
      if (!Number.isInteger(num) || num < 1 || num > 720) {
        throw { statusCode: 400, message: 'Mỗi mốc nhắc hạn phải là số nguyên từ 1 đến 720 giờ.' };
      }
      if (seen.has(num)) {
        throw { statusCode: 400, message: `Mốc nhắc hạn ${num} giờ bị trùng lặp.` };
      }
      seen.add(num);
      parsed.push(num);
    }

    parsed.sort((a, b) => b - a);
    return {
      reminderEnabled,
      reminderOffsets: parsed.join(',')
    };
  }

  /**
   * Tạo mới phiếu khảo sát
   */
  async createSurvey(data, user) {
    const {
      title, description, faculty_id, status, start_time, end_time,
      is_anonymous, reminder_enabled, reminder_offsets, targets = []
    } = data;

    if (!title || !title.trim()) {
      throw { statusCode: 400, message: 'Tiêu đề khảo sát không được để trống.' };
    }

    const { startTime, endTime } = this.normalizeAndValidateSchedule(start_time, end_time);
    const { reminderEnabled, reminderOffsets } = this.validateReminderConfig(reminder_enabled, reminder_offsets);
    const accessToken = 'dlu-' + crypto.randomBytes(6).toString('hex');
    const facultyId = faculty_id || user.facultyId || null;
    const initialStatus = status && ['DRAFT', 'PUBLISHED', 'CLOSED'].includes(status) ? status : 'DRAFT';

    const result = db.transaction((tx) => {
      const res = tx.run(`
        INSERT INTO surveys (
          title, description, created_by, faculty_id, status, start_time, end_time,
          is_anonymous, reminder_enabled, reminder_offsets, access_token
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        title.trim(),
        description ? description.trim() : '',
        user.id,
        facultyId,
        initialStatus,
        startTime,
        endTime,
        is_anonymous ? 1 : 0,
        reminderEnabled,
        reminderOffsets,
        accessToken
      ]);

      const surveyId = res.lastInsertRowid;

      // Lưu targets
      if (targets && targets.length > 0) {
        const insertTarget = tx.db.prepare('INSERT INTO survey_targets (survey_id, target_type, target_value) VALUES (?, ?, ?)');
        for (const target of targets) {
          insertTarget.run(surveyId, target.target_type || 'ALL', target.target_value || 'ALL');
        }
      } else {
        tx.run('INSERT INTO survey_targets (survey_id, target_type, target_value) VALUES (?, ?, ?)', [surveyId, 'ALL', 'ALL']);
      }

      return surveyId;
    });

    logAction(user.id, 'CREATE_SURVEY', 'SURVEY', result, `Tạo mới khảo sát: ${title}`);
    return this.getSurveyDetail(result, user);
  }

  /**
   * Cập nhật thông tin phiếu khảo sát
   */
  async updateSurvey(surveyId, data, user) {
    const survey = db.get('SELECT * FROM surveys WHERE id = ?', [surveyId]);
    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy khảo sát.' };
    }

    // Kiểm tra quyền: Admin hoặc người tạo
    if (user.role !== 'ADMIN' && survey.created_by !== user.id) {
      throw { statusCode: 403, message: 'Bạn không có quyền chỉnh sửa khảo sát này.' };
    }

    const {
      title, description, faculty_id, status, start_time, end_time,
      is_anonymous, reminder_enabled, reminder_offsets, targets
    } = data;
    const { startTime, endTime } = this.normalizeAndValidateSchedule(
      start_time,
      end_time,
      survey.start_time,
      survey.end_time
    );
    const { reminderEnabled, reminderOffsets } = this.validateReminderConfig(
      reminder_enabled,
      reminder_offsets,
      survey.reminder_enabled ?? 1,
      survey.reminder_offsets || '72,24,3'
    );

    db.transaction((tx) => {
      tx.run(`
        UPDATE surveys
        SET title = ?, description = ?, faculty_id = ?, status = ?, start_time = ?, end_time = ?,
            is_anonymous = ?, reminder_enabled = ?, reminder_offsets = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [
        title !== undefined ? title.trim() : survey.title,
        description !== undefined ? description.trim() : survey.description,
        faculty_id !== undefined ? (faculty_id || null) : survey.faculty_id,
        status !== undefined && ['DRAFT', 'PUBLISHED', 'CLOSED'].includes(status) ? status : survey.status,
        startTime,
        endTime,
        is_anonymous !== undefined ? (is_anonymous ? 1 : 0) : survey.is_anonymous,
        reminderEnabled,
        reminderOffsets,
        surveyId
      ]);

      if (targets && Array.isArray(targets)) {
        tx.run('DELETE FROM survey_targets WHERE survey_id = ?', [surveyId]);
        const insertTarget = tx.db.prepare('INSERT INTO survey_targets (survey_id, target_type, target_value) VALUES (?, ?, ?)');
        for (const target of targets) {
          insertTarget.run(surveyId, target.target_type, target.target_value);
        }
      }
    });

    logAction(user.id, 'UPDATE_SURVEY', 'SURVEY', surveyId, `Cập nhật khảo sát ID ${surveyId}`);
    return this.getSurveyDetail(surveyId, user);
  }

  /**
   * Thay đổi trạng thái khảo sát (DRAFT -> PUBLISHED -> CLOSED)
   */
  async updateSurveyStatus(surveyId, status, user) {
    if (!['DRAFT', 'PUBLISHED', 'CLOSED'].includes(status)) {
      throw { statusCode: 400, message: 'Trạng thái không hợp lệ. Cho phép: DRAFT, PUBLISHED, CLOSED.' };
    }

    const survey = db.get('SELECT * FROM surveys WHERE id = ?', [surveyId]);
    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy khảo sát.' };
    }

    if (user.role !== 'ADMIN' && survey.created_by !== user.id) {
      throw { statusCode: 403, message: 'Bạn không có quyền thay đổi trạng thái khảo sát này.' };
    }

    // Nếu chuyển sang PUBLISHED, kiểm tra khảo sát phải có ít nhất 1 câu hỏi
    if (status === 'PUBLISHED') {
      const qCount = db.get('SELECT COUNT(*) as count FROM questions WHERE survey_id = ?', [surveyId]);
      if (!qCount || qCount.count === 0) {
        throw { statusCode: 400, message: 'Khảo sát phải có ít nhất một câu hỏi trước khi phát hành!' };
      }
    }

    db.run('UPDATE surveys SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [status, surveyId]);
    logAction(user.id, 'UPDATE_SURVEY_STATUS', 'SURVEY', surveyId, `Chuyển trạng thái khảo sát sang ${status}`);

    return { success: true, message: `Đã chuyển trạng thái khảo sát thành công sang: ${status}` };
  }

  /**
   * Xóa khảo sát
   */
  async deleteSurvey(surveyId, user) {
    const survey = db.get('SELECT * FROM surveys WHERE id = ?', [surveyId]);
    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy khảo sát.' };
    }

    if (user.role !== 'ADMIN' && survey.created_by !== user.id) {
      throw { statusCode: 403, message: 'Bạn không có quyền xóa khảo sát này.' };
    }

    // Không cho phép xóa khảo sát đã có phản hồi trừ khi là Admin
    const responseCount = db.get('SELECT COUNT(*) as count FROM survey_responses WHERE survey_id = ?', [surveyId]);
    if (responseCount.count > 0 && user.role !== 'ADMIN') {
      throw { statusCode: 400, message: 'Khảo sát đã có lượt phản hồi của sinh viên, chỉ Quản trị viên mới có thể xóa.' };
    }

    db.run('DELETE FROM surveys WHERE id = ?', [surveyId]);
    logAction(user.id, 'DELETE_SURVEY', 'SURVEY', surveyId, `Xóa khảo sát: ${survey.title}`);

    return { message: 'Đã xóa khảo sát thành công!' };
  }

  /**
   * Nhân bản khảo sát (Duplicate survey)
   */
  async duplicateSurvey(surveyId, user) {
    const original = await this.getSurveyDetail(surveyId, user);
    const newAccessToken = 'dlu-' + crypto.randomBytes(6).toString('hex');

    const newSurveyId = db.transaction((tx) => {
      // 1. Tạo bản sao survey
      const res = tx.run(`
        INSERT INTO surveys (
          title, description, created_by, faculty_id, status, start_time, end_time,
          is_anonymous, reminder_enabled, reminder_offsets, access_token
        )
        VALUES (?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?, ?, ?)
      `, [
        `[Bản sao] ${original.title}`,
        original.description,
        user.id,
        original.faculty_id,
        original.start_time,
        original.end_time,
        original.is_anonymous,
        original.reminder_enabled ?? 1,
        original.reminder_offsets || '72,24,3',
        newAccessToken
      ]);

      const newId = res.lastInsertRowid;

      // 2. Sao chép targets
      const insertTarget = tx.db.prepare('INSERT INTO survey_targets (survey_id, target_type, target_value) VALUES (?, ?, ?)');
      for (const t of original.targets) {
        insertTarget.run(newId, t.target_type, t.target_value);
      }

      // 3. Sao chép câu hỏi & options
      const insertQ = tx.db.prepare(`
        INSERT INTO questions (survey_id, question_text, question_type, is_required, order_index, category)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      const insertOpt = tx.db.prepare(`
        INSERT INTO question_options (question_id, option_text, score_value, order_index)
        VALUES (?, ?, ?, ?)
      `);

      for (const q of original.questions) {
        const qRes = insertQ.run(newId, q.question_text, q.question_type, q.is_required, q.order_index, q.category);
        const newQId = qRes.lastInsertRowid;

        if (q.options && q.options.length > 0) {
          for (const opt of q.options) {
            insertOpt.run(newQId, opt.option_text, opt.score_value, opt.order_index);
          }
        }
      }

      return newId;
    });

    logAction(user.id, 'DUPLICATE_SURVEY', 'SURVEY', newSurveyId, `Nhân bản từ khảo sát ID ${surveyId}`);
    return this.getSurveyDetail(newSurveyId, user);
  }

  /**
   * Lấy danh sách tất cả các Khoa để hiển thị dropdown lựa chọn
   */
  async getFaculties() {
    return db.query('SELECT * FROM faculties ORDER BY name ASC');
  }
}

module.exports = new SurveyService();
