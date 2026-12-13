const db = require('../config/db');
const responseService = require('./responseService');
const { logAction } = require('../utils/auditLogger');

class EmailReminderService {
  constructor() {
    this.schedulerTimer = null;
  }

  /**
   * Tạo nội dung HTML Email nhắc nhở khảo sát chuẩn nhận diện Trường Đại học Đà Lạt (DLU)
   */
  buildReminderEmailHtml({ studentName, studentCode, surveyTitle, endTime, hoursRemaining, surveyLink }) {
    const deadlineStr = endTime ? new Date(endTime).toLocaleString('vi-VN') : 'Sắp hết hạn';
    const urgencyBadge = hoursRemaining !== null && hoursRemaining <= 48
      ? `<span style="background:#dc2626;color:#fff;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">KHẨN: Còn khoảng ${Math.max(1, hoursRemaining)} giờ</span>`
      : `<span style="background:#d97706;color:#fff;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;">Sắp đến hạn (${Math.max(1, hoursRemaining || 24)} giờ)</span>`;

    return `
      <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #d1fae5;border-radius:12px;overflow:hidden;background:#ffffff;">
        <div style="background:#005a32;color:#ffffff;padding:20px 24px;">
          <div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#fde68a;font-weight:700;">
            TRƯỜNG ĐẠI HỌC ĐÀ LẠT (DALAT UNIVERSITY)
          </div>
          <h2 style="margin:6px 0 0;font-size:18px;">Thông báo Nhắc nhở Tham gia Khảo sát Sinh viên</h2>
        </div>
        <div style="padding:24px;color:#1f2937;line-height:1.6;">
          <p>Xin chào sinh viên <strong>${studentName || 'Bạn'}</strong> ${studentCode ? `(MSSV: <strong>${studentCode}</strong>)` : ''},</p>
          <p>Hệ thống Khảo sát Trực tuyến Trường Đại học Đà Lạt ghi nhận bạn <strong>chưa hoàn thành</strong> phiếu khảo sát đang mở dưới đây:</p>
          <div style="background:#f0fdf4;border-left:4px solid #005a32;padding:16px;border-radius:8px;margin:16px 0;">
            <div style="margin-bottom:8px;">${urgencyBadge}</div>
            <div style="font-size:16px;font-weight:700;color:#064e3b;margin-bottom:6px;">${surveyTitle}</div>
            <div style="font-size:13px;color:#374151;">⏰ Thời hạn đóng khảo sát: <strong>${deadlineStr}</strong></div>
          </div>
          <p>Ý kiến đánh giá của bạn là cơ sở quan trọng để Nhà trường và Khoa cải tiến chất lượng đào tạo, cơ sở vật chất và dịch vụ hỗ trợ sinh viên. Bạn có thể tùy chọn <strong>Nộp ẩn danh</strong> hoặc <strong>Ghi nhận danh tính</strong> khi gửi phiếu.</p>
          <div style="text-align:center;margin:24px 0;">
            <a href="${surveyLink}" style="background:#005a32;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:700;display:inline-block;">
              Thực hiện Khảo sát ngay
            </a>
          </div>
          <p style="font-size:12px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:12px;margin-top:20px;">
            Email này được gửi tự động từ Hệ thống Khảo sát Mức độ Hài lòng Sinh viên — Trường Đại học Đà Lạt (Số 01 Phù Đổng Thiên Vương, Phường 8, TP. Đà Lạt).
          </p>
        </div>
      </div>
    `.trim();
  }

  /**
   * Gửi email qua SMTP (nếu cấu hình) hoặc giả lập gửi email an toàn (SIMULATED)
   */
  async dispatchEmail({ to, subject, html }) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        // Thử nạp nodemailer nếu môi trường có cài đặt
        // eslint-disable-next-line global-require
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: smtpUser, pass: smtpPass }
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || `"Hệ thống Khảo sát DLU" <${smtpUser}>`,
          to,
          subject,
          html
        });
        return { status: 'SENT', previewUrl: null, errorMessage: null };
      } catch (err) {
        return {
          status: 'SIMULATED',
          previewUrl: `simulated://dlu-mail/${encodeURIComponent(to)}/${Date.now()}`,
          errorMessage: err.message
        };
      }
    }

    return {
      status: 'SIMULATED',
      previewUrl: `simulated://dlu-mail/${encodeURIComponent(to)}/${Date.now()}`,
      errorMessage: null
    };
  }

  /**
   * Tính số giờ còn lại đến hạn đóng khảo sát
   */
  computeHoursRemaining(endTime) {
    if (!endTime) return null;
    const endMs = new Date(endTime).getTime();
    if (Number.isNaN(endMs)) return null;
    return Math.round((endMs - Date.now()) / 3600000);
  }

  /**
   * Lấy trạng thái nhắc nhở và danh sách sinh viên chưa làm khảo sát
   */
  async getSurveyReminderStatus(surveyId) {
    const survey = db.get(`
      SELECT id, title, description, status, start_time, end_time, is_anonymous, access_token, faculty_id
      FROM surveys
      WHERE id = ?
    `, [surveyId]);

    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy phiếu khảo sát.' };
    }

    const activeStudents = db.query(`
      SELECT id, student_code, full_name, email, class_name, academic_year, faculty_id
      FROM users
      WHERE role = 'STUDENT' AND is_active = 1
      ORDER BY student_code ASC, id ASC
    `);

    const submittedRows = db.query(
      'SELECT student_id, submitted_at, is_anonymous FROM survey_responses WHERE survey_id = ? AND student_id IS NOT NULL',
      [surveyId]
    );
    const submittedMap = new Map(submittedRows.map(r => [Number(r.student_id), r]));

    const reminderStatsRows = db.query(`
      SELECT student_id, COUNT(*) as reminder_count, MAX(sent_at) as last_reminded_at
      FROM email_reminders
      WHERE survey_id = ?
      GROUP BY student_id
    `, [surveyId]);
    const reminderStatsMap = new Map(reminderStatsRows.map(r => [Number(r.student_id), r]));

    const eligibleStudents = [];
    const pendingStudents = [];
    let submittedCount = 0;

    for (const student of activeStudents) {
      const profile = responseService.getStudentProfile(student.id);
      if (!responseService.isStudentEligible(survey.id, profile)) {
        continue;
      }
      eligibleStudents.push(student);

      if (submittedMap.has(Number(student.id))) {
        submittedCount++;
      } else {
        const remStat = reminderStatsMap.get(Number(student.id));
        pendingStudents.push({
          id: student.id,
          student_code: student.student_code,
          full_name: student.full_name,
          email: student.email,
          class_name: student.class_name,
          academic_year: student.academic_year,
          reminder_count: remStat ? Number(remStat.reminder_count) : 0,
          last_reminded_at: remStat ? remStat.last_reminded_at : null
        });
      }
    }

    const hoursRemaining = this.computeHoursRemaining(survey.end_time);
    const isExpiringSoon = Boolean(
      survey.status === 'PUBLISHED' &&
      hoursRemaining !== null &&
      hoursRemaining > 0 &&
      hoursRemaining <= 72
    );

    const recentReminders = db.query(`
      SELECT er.*, u.student_code, u.class_name
      FROM email_reminders er
      LEFT JOIN users u ON er.student_id = u.id
      WHERE er.survey_id = ?
      ORDER BY er.sent_at DESC, er.id DESC
      LIMIT 50
    `, [surveyId]);

    return {
      survey,
      total_eligible: eligibleStudents.length,
      submitted_count: submittedCount,
      pending_count: pendingStudents.length,
      hours_remaining: hoursRemaining,
      is_expiring_soon: isExpiringSoon,
      pending_students: pendingStudents,
      recent_reminders: recentReminders
    };
  }

  /**
   * Gửi email nhắc nhở cho toàn bộ sinh viên thuộc đối tượng khảo sát nhưng chưa nộp bài
   */
  async sendSurveyReminders(surveyId, { triggerType = 'MANUAL_STAFF', force = false, actorUserId = null } = {}) {
    const statusInfo = await this.getSurveyReminderStatus(surveyId);
    const { survey, pending_students: pendingStudents, hours_remaining: hoursRemaining } = statusInfo;

    if (survey.status !== 'PUBLISHED') {
      throw { statusCode: 400, message: 'Chỉ có thể gửi email nhắc nhở cho khảo sát đang mở (PUBLISHED).' };
    }

    const validTrigger = triggerType === 'AUTO_CRON' ? 'AUTO_CRON' : 'MANUAL_STAFF';
    const clientBaseUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
    const surveyLink = `${clientBaseUrl}/surveys/take/${survey.access_token || survey.id}`;

    const sentReminders = [];
    let skippedCount = 0;

    const insertReminder = db.db.prepare(`
      INSERT INTO email_reminders (survey_id, student_id, recipient_email, student_name, subject, status, trigger_type, preview_url, error_message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const student of pendingStudents) {
      if (!force) {
        const recent = db.get(`
          SELECT id, sent_at
          FROM email_reminders
          WHERE survey_id = ? AND student_id = ?
            AND sent_at >= datetime('now', '-24 hours')
          LIMIT 1
        `, [survey.id, student.id]);

        if (recent) {
          skippedCount++;
          continue;
        }
      }

      const urgencyPrefix = hoursRemaining !== null && hoursRemaining > 0 && hoursRemaining <= 72
        ? `[Nhắc hạn còn ${hoursRemaining}h]`
        : '[Nhắc nhở Khảo sát DLU]';
      const subject = `${urgencyPrefix} V/v hoàn thành phiếu: ${survey.title}`;

      const html = this.buildReminderEmailHtml({
        studentName: student.full_name,
        studentCode: student.student_code,
        surveyTitle: survey.title,
        endTime: survey.end_time,
        hoursRemaining,
        surveyLink
      });

      const mailResult = await this.dispatchEmail({
        to: student.email,
        subject,
        html
      });

      const info = insertReminder.run(
        survey.id,
        student.id,
        student.email,
        student.full_name,
        subject,
        mailResult.status,
        validTrigger,
        mailResult.previewUrl,
        mailResult.errorMessage
      );

      const createdRecord = db.get('SELECT * FROM email_reminders WHERE id = ?', [info.lastInsertRowid]);
      sentReminders.push(createdRecord);
    }

    if (sentReminders.length > 0) {
      logAction(
        actorUserId,
        'SEND_EMAIL_REMINDERS',
        'SURVEY',
        survey.id,
        `Gửi ${sentReminders.length} email nhắc nhở (${validTrigger}) cho khảo sát ID ${survey.id}`
      );
    }

    return {
      survey_id: survey.id,
      survey_title: survey.title,
      total_eligible: statusInfo.total_eligible,
      submitted_count: statusInfo.submitted_count,
      pending_count: statusInfo.pending_count,
      sent_count: sentReminders.length,
      skipped_count: skippedCount,
      reminders: sentReminders
    };
  }

  /**
   * Quét tự động tất cả khảo sát PUBLISHED sắp hết hạn (trong vòng withinHours giờ)
   * và gửi email nhắc nhở cho các sinh viên chưa hoàn thành.
   */
  async scanAndSendAutoReminders({ withinHours = 72 } = {}) {
    const publishedSurveys = db.query(`
      SELECT id, title, end_time, status
      FROM surveys
      WHERE status = 'PUBLISHED' AND end_time IS NOT NULL
    `);

    const nowMs = Date.now();
    const expiringSurveys = publishedSurveys.filter(s => {
      const endMs = new Date(s.end_time).getTime();
      if (Number.isNaN(endMs)) return false;
      const diffHours = (endMs - nowMs) / 3600000;
      return diffHours > 0 && diffHours <= withinHours;
    });

    const details = [];
    let totalEmailsSent = 0;

    for (const survey of expiringSurveys) {
      const res = await this.sendSurveyReminders(survey.id, {
        triggerType: 'AUTO_CRON',
        force: false,
        actorUserId: null
      });
      totalEmailsSent += res.sent_count;
      details.push(res);
    }

    return {
      scanned_surveys: publishedSurveys.length,
      expiring_surveys: expiringSurveys.length,
      total_emails_sent: totalEmailsSent,
      details
    };
  }

  /**
   * Lấy danh sách thông báo nhắc nhở email của một sinh viên và các khảo sát sắp hết hạn chưa nộp
   */
  async getStudentReminders(studentId) {
    const reminders = db.query(`
      SELECT er.*,
             s.title as survey_title,
             s.end_time,
             s.access_token,
             s.status as survey_status,
             (SELECT id FROM survey_responses sr WHERE sr.survey_id = er.survey_id AND sr.student_id = er.student_id) as response_id
      FROM email_reminders er
      JOIN surveys s ON er.survey_id = s.id
      WHERE er.student_id = ?
      ORDER BY er.sent_at DESC, er.id DESC
    `, [studentId]).map(r => ({
      ...r,
      has_submitted: Boolean(r.response_id),
      hours_remaining: this.computeHoursRemaining(r.end_time)
    }));

    const studentSurveys = await responseService.getStudentSurveys({ id: studentId, role: 'STUDENT' });
    const expiringSurveys = studentSurveys.filter(s => s.is_expiring_soon && !s.has_submitted);

    return {
      reminders,
      expiring_surveys: expiringSurveys,
      pending_reminder_count: reminders.filter(r => !r.has_submitted && r.survey_status === 'PUBLISHED' && (r.hours_remaining === null || r.hours_remaining > 0)).length
    };
  }

  /**
   * Khởi chạy bộ lập lịch quét nhắc hạn tự động (Cron Background Worker)
   */
  startScheduler(intervalMs = 30 * 60 * 1000) {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
    }

    // Quét lần đầu sau khi server khởi động
    setImmediate(() => {
      this.scanAndSendAutoReminders({ withinHours: 72 }).catch(err => {
        console.error('[EmailReminderScheduler] Lỗi quét tự động:', err.message);
      });
    });

    this.schedulerTimer = setInterval(() => {
      this.scanAndSendAutoReminders({ withinHours: 72 }).catch(err => {
        console.error('[EmailReminderScheduler] Lỗi quét định kỳ:', err.message);
      });
    }, intervalMs);

    if (this.schedulerTimer && typeof this.schedulerTimer.unref === 'function') {
      this.schedulerTimer.unref();
    }

    return this.schedulerTimer;
  }
}

module.exports = new EmailReminderService();
