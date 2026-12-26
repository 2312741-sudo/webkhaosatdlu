const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/db');
const responseService = require('./responseService');
const { logAction } = require('../utils/auditLogger');
const mailTransport = require('../utils/mailTransport');
const alertService = require('./alertService');

const DEFAULT_SCAN_INTERVAL_MS = 15 * 60 * 1000;

class EmailReminderService {
  constructor() {
    this.schedulerTimer = null;
    this.schedulerIntervalMs = DEFAULT_SCAN_INTERVAL_MS;
    this.nextRunAt = null;
  }

  parseDate(value) {
    if (!value) return null;
    const str = String(value).trim();
    let normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(str) ? str.replace(' ', 'T') : str;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(normalized)) {
      normalized += '+07:00';
    }
    const d = new Date(normalized);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  formatRemainingTimeVi(endTime, nowMs = Date.now()) {
    const parsedEnd = this.parseDate(endTime);
    if (!parsedEnd) return null;
    const diffMs = parsedEnd.getTime() - nowMs;
    if (diffMs <= 0) return null;

    const totalMinutes = Math.max(1, Math.round(diffMs / 60000));
    if (totalMinutes < 60) {
      return `${totalMinutes} phút`;
    }

    const totalHours = Math.max(1, Math.round(diffMs / 3600000));
    if (totalHours < 24) {
      return `${totalHours} giờ`;
    }

    const days = Math.floor(totalHours / 24);
    const remHours = totalHours % 24;
    return remHours === 0 ? `${days} ngày` : `${days} ngày ${remHours} giờ`;
  }

  getMailProviderConfig() {
    return mailTransport.getMailProviderConfig();
  }

  async dispatchEmail(payload) {
    return mailTransport.dispatchEmail(payload);
  }

  parseReminderOffsets(offsetsStr) {
    const raw = (offsetsStr || '72,24,3')
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 720);
    const unique = [...new Set(raw)].sort((a, b) => b - a);
    return unique.length > 0 ? unique : [72, 24, 3];
  }

  formatOffsetLabel(hours) {
    const h = Number(hours);
    if (!Number.isFinite(h)) return '';
    if (h >= 24 && h % 24 === 0) {
      return `${h / 24} ngày`;
    }
    return `${h} giờ`;
  }

  formatDeadlineVi(endTime) {
    const parsedEnd = this.parseDate(endTime);
    if (!parsedEnd) return 'Sắp hết hạn';
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(parsedEnd);
    const get = (type) => parts.find((p) => p.type === type)?.value || '';
    return `${get('hour')}:${get('minute')} ngày ${get('day')}/${get('month')}/${get('year')}`;
  }

  /**
   * Mốc nhắc hạn nhỏ nhất đã tới hạn (tránh gửi dồn nhiều mốc cho phiếu mở muộn)
   */
  getDueMilestone(endTime, offsets, nowMs = Date.now()) {
    const parsedEnd = this.parseDate(endTime);
    if (!parsedEnd || parsedEnd.getTime() <= nowMs) return null;

    const endMs = parsedEnd.getTime();
    const due = (offsets || []).filter((offsetHours) => nowMs >= endMs - Number(offsetHours) * 3600000);
    if (due.length === 0) return null;
    return Math.min(...due);
  }

  buildReminderSubject({ surveyTitle, endTime = null, offsetHours = null, triggerType = 'MANUAL_STAFF', nowMs = Date.now() }) {
    const remainingLabel = endTime ? this.formatRemainingTimeVi(endTime, nowMs) : null;
    if (remainingLabel) {
      return `[Khảo sát DLU] Còn ${remainingLabel} để hoàn thành: ${surveyTitle}`;
    }
    if (triggerType === 'AUTO_CRON' && offsetHours !== null && offsetHours !== undefined) {
      return `[Khảo sát DLU] Còn ${this.formatOffsetLabel(offsetHours)} để hoàn thành: ${surveyTitle}`;
    }
    return `[Khảo sát DLU] Nhắc hoàn thành khảo sát: ${surveyTitle}`;
  }

  buildReminderEmailHtml({ studentName, studentCode, surveyTitle, endTime, surveyLink, nowMs = Date.now() }) {
    const deadlineStr = this.formatDeadlineVi(endTime);
    const remainingLabel = this.formatRemainingTimeVi(endTime, nowMs);

    return `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d1d5db;border-radius:8px;overflow:hidden;background:#ffffff;">
        <div style="background:#1B4D3E;color:#ffffff;padding:18px 24px;">
          <div style="font-size:12px;color:#e5e7eb;">Trường Đại học Đà Lạt – Khoa Công nghệ Thông tin</div>
          <h2 style="margin:6px 0 0;font-size:17px;font-weight:700;">Nhắc hoàn thành phiếu khảo sát sinh viên</h2>
        </div>
        <div style="padding:24px;color:#1f2937;line-height:1.6;font-size:14px;">
          <p style="margin-top:0;">Xin chào <strong>${studentName || 'bạn'}</strong>${studentCode ? ` (MSSV: ${studentCode})` : ''},</p>
          <p>Bạn chưa hoàn thành phiếu khảo sát dưới đây:</p>
          <div style="background:#f8fafc;border-left:4px solid #1B4D3E;padding:14px 16px;border-radius:6px;margin:16px 0;">
            <div style="font-size:15px;font-weight:700;color:#111827;margin-bottom:6px;">${surveyTitle}</div>
            <div style="font-size:13px;color:#374151;">Hạn chót: <strong>${deadlineStr}</strong></div>
            ${remainingLabel ? `<div style="font-size:13px;color:#b45309;margin-top:4px;">Thời gian còn lại: <strong>Còn ${remainingLabel}</strong></div>` : ''}
          </div>
          <p>Khi nộp phiếu, bạn có thể chọn gửi kèm danh tính hoặc gửi ẩn danh.</p>
          <div style="text-align:center;margin:22px 0;">
            <a href="${surveyLink}" style="background:#1B4D3E;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:6px;font-weight:700;display:inline-block;">
              Mở phiếu khảo sát
            </a>
          </div>
          <p style="font-size:13px;color:#4b5563;border-top:1px solid #e5e7eb;padding-top:14px;margin-bottom:0;">
            Khoa Công nghệ Thông tin – Trường Đại học Đà Lạt
          </p>
        </div>
      </div>
    `.trim();
  }

  getClientBaseUrl() {
    return (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
  }

  async buildReminderPreview(surveyId) {
    const survey = db.get(`
      SELECT id, title, end_time, access_token, reminder_offsets
      FROM surveys
      WHERE id = ?
    `, [surveyId]);

    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy phiếu khảo sát.' };
    }

    const offsets = this.parseReminderOffsets(survey.reminder_offsets);
    const sampleOffset = offsets[0] || 24;
    const surveyLink = `${this.getClientBaseUrl()}/survey/${survey.access_token || survey.id}`;

    return {
      subject: this.buildReminderSubject({
        surveyTitle: survey.title,
        endTime: survey.end_time,
        offsetHours: sampleOffset,
        triggerType: 'AUTO_CRON'
      }),
      html: this.buildReminderEmailHtml({
        studentName: 'Nguyễn Văn A',
        studentCode: '2312000',
        surveyTitle: survey.title,
        endTime: survey.end_time,
        surveyLink
      })
    };
  }

  computeHoursRemaining(endTime) {
    const parsed = this.parseDate(endTime);
    if (!parsed) return null;
    return Math.round((parsed.getTime() - Date.now()) / 3600000);
  }

  getEligibleStudentSets(surveyId) {
    const activeStudents = db.query(`
      SELECT id, student_code, full_name, email, class_name, academic_year, faculty_id
      FROM users
      WHERE is_active = 1 AND (role = 'STUDENT' OR student_code IS NOT NULL)
      ORDER BY CASE WHEN student_code = '2312741' THEN 0 ELSE 1 END, student_code ASC, id ASC
    `);

    const submittedRows = db.query(
      'SELECT student_id, submitted_at, is_anonymous FROM survey_responses WHERE survey_id = ? AND student_id IS NOT NULL',
      [surveyId]
    );
    const submittedMap = new Map(submittedRows.map((r) => [Number(r.student_id), r]));

    const eligibleStudents = [];
    const pendingStudents = [];
    let submittedCount = 0;

    for (const student of activeStudents) {
      const profile = responseService.getStudentProfile(student.id);
      if (!responseService.canTakeSurveys(profile) || !responseService.isStudentEligible(surveyId, profile)) {
        continue;
      }
      eligibleStudents.push(student);

      if (submittedMap.has(Number(student.id))) {
        submittedCount++;
      } else {
        pendingStudents.push(student);
      }
    }

    return { eligibleStudents, pendingStudents, submittedCount };
  }

  /**
   * Trạng thái nhắc hạn, lịch theo mốc và danh sách sinh viên chưa làm khảo sát
   */
  async getSurveyReminderStatus(surveyId) {
    const survey = db.get(`
      SELECT id, title, description, status, start_time, end_time, is_anonymous,
             COALESCE(reminder_enabled, 1) as reminder_enabled,
             COALESCE(reminder_offsets, '72,24,3') as reminder_offsets,
             access_token, faculty_id
      FROM surveys
      WHERE id = ?
    `, [surveyId]);

    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy phiếu khảo sát.' };
    }

    const { eligibleStudents, pendingStudents: rawPending, submittedCount } = this.getEligibleStudentSets(surveyId);

    const allReminderRows = db.query(`
      SELECT er.*, u.full_name as sender_name
      FROM email_reminders er
      LEFT JOIN users u ON er.sent_by = u.id
      WHERE er.survey_id = ?
      ORDER BY er.sent_at DESC, er.id DESC
    `, [surveyId]);

    const rowsByStudent = new Map();
    const sentOffsets = new Set();
    const nowMs = Date.now();
    const dayAgoMs = nowMs - 24 * 3600000;
    let recentlyReminded24hCount = 0;

    for (const row of allReminderRows) {
      const sid = Number(row.student_id);
      if (!rowsByStudent.has(sid)) rowsByStudent.set(sid, []);
      rowsByStudent.get(sid).push(row);

      if (row.offset_hours !== null && row.offset_hours !== undefined && (row.status === 'SENT' || row.status === 'SIMULATED')) {
        sentOffsets.add(Number(row.offset_hours));
      }
    }

    const pendingStudents = rawPending.map((student) => {
      const logs = rowsByStudent.get(Number(student.id)) || [];
      const latest = logs[0] || null;
      const receivedOffsets = [
        ...new Set(
          logs
            .filter((l) => l.offset_hours !== null && l.offset_hours !== undefined && (l.status === 'SENT' || l.status === 'SIMULATED'))
            .map((l) => Number(l.offset_hours))
        )
      ];

      const hasRecent24h = logs.some((l) => {
        if (l.status !== 'SENT' && l.status !== 'SIMULATED') return false;
        const sentDate = this.parseDate(l.sent_at);
        return sentDate && sentDate.getTime() >= dayAgoMs;
      });
      if (hasRecent24h) recentlyReminded24hCount++;

      return {
        id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        email: student.email,
        class_name: student.class_name,
        academic_year: student.academic_year,
        reminder_count: logs.length,
        last_reminded_at: latest ? latest.sent_at : null,
        last_status: latest ? latest.status : null,
        last_error: latest && latest.status === 'FAILED' ? (latest.error_message || 'Lỗi gửi thư') : null,
        received_offsets: receivedOffsets
      };
    });

    const offsets = this.parseReminderOffsets(survey.reminder_offsets);
    const parsedEnd = this.parseDate(survey.end_time);
    const dueMilestone = this.getDueMilestone(survey.end_time, offsets, nowMs);

    const schedule = offsets.map((offsetHours) => {
      const scheduledAt = parsedEnd
        ? new Date(parsedEnd.getTime() - offsetHours * 3600000).toISOString()
        : null;

      let status = 'UPCOMING';
      if (sentOffsets.has(offsetHours)) {
        status = 'DONE';
      } else if (!survey.reminder_enabled || !parsedEnd || parsedEnd.getTime() <= nowMs) {
        status = 'SKIPPED';
      } else if (dueMilestone !== null && offsetHours > dueMilestone) {
        status = 'SKIPPED';
      }

      return {
        offset_hours: offsetHours,
        label: this.formatOffsetLabel(offsetHours),
        scheduled_at: scheduledAt,
        status
      };
    });

    const hoursRemaining = this.computeHoursRemaining(survey.end_time);
    const isExpiringSoon = Boolean(
      survey.status === 'PUBLISHED' &&
      hoursRemaining !== null &&
      hoursRemaining > 0 &&
      hoursRemaining <= 72
    );

    const recentReminders = db.query(`
      SELECT er.*, u.student_code, u.class_name, sender.full_name as sender_name
      FROM email_reminders er
      LEFT JOIN users u ON er.student_id = u.id
      LEFT JOIN users sender ON er.sent_by = sender.id
      WHERE er.survey_id = ?
      ORDER BY er.sent_at DESC, er.id DESC
      LIMIT 50
    `, [surveyId]);

    const providerConfig = this.getMailProviderConfig();

    return {
      survey,
      delivery_mode: providerConfig.provider,
      delivery_mode_label: providerConfig.label,
      total_eligible: eligibleStudents.length,
      submitted_count: submittedCount,
      pending_count: pendingStudents.length,
      recently_reminded_24h_count: recentlyReminded24hCount,
      hours_remaining: hoursRemaining,
      is_expiring_soon: isExpiringSoon,
      schedule,
      next_run_at: this.nextRunAt,
      pending_students: pendingStudents,
      recent_reminders: recentReminders
    };
  }

  /**
   * Gửi email nhắc nhở thủ công hoặc cho một mốc cụ thể
   */
  async sendSurveyReminders(
    surveyId,
    { triggerType = 'MANUAL_STAFF', force = false, actorUserId = null, offsetHours = null } = {}
  ) {
    const statusInfo = await this.getSurveyReminderStatus(surveyId);
    const { survey, pending_students: pendingStudents, delivery_mode: deliveryMode } = statusInfo;

    if (survey.status !== 'PUBLISHED') {
      throw { statusCode: 400, message: 'Chỉ gửi được email nhắc nhở cho khảo sát đang mở (PUBLISHED).' };
    }

    const parsedEnd = this.parseDate(survey.end_time);
    if (parsedEnd && parsedEnd.getTime() <= Date.now()) {
      throw { statusCode: 400, message: 'Khảo sát đã quá hạn chót. Cần gia hạn thời gian trước khi gửi nhắc nhở.' };
    }

    const validTrigger = triggerType === 'AUTO_CRON' ? 'AUTO_CRON' : 'MANUAL_STAFF';
    const surveyLink = `${this.getClientBaseUrl()}/survey/${survey.access_token || survey.id}`;

    const sentReminders = [];
    let skippedCount = 0;
    let providerCallCount = 0;

    const insertReminder = db.db.prepare(`
      INSERT INTO email_reminders (
        survey_id, student_id, recipient_email, student_name, subject, status,
        trigger_type, offset_hours, attempt, sent_by, preview_url, error_message, sent_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const student of pendingStudents) {
      let attemptNumber = 1;

      if (validTrigger === 'AUTO_CRON' && offsetHours !== null && offsetHours !== undefined) {
        const existingMilestone = db.query(`
          SELECT status FROM email_reminders
          WHERE survey_id = ? AND student_id = ? AND offset_hours = ?
        `, [survey.id, student.id, offsetHours]);

        const alreadyDelivered = existingMilestone.some((r) => r.status === 'SENT' || r.status === 'SIMULATED');
        if (alreadyDelivered) {
          skippedCount++;
          continue;
        }
        const failedCount = existingMilestone.filter((r) => r.status === 'FAILED').length;
        if (failedCount >= 3) {
          skippedCount++;
          continue;
        }
        attemptNumber = failedCount + 1;
      } else if (!force) {
        const recent = db.get(`
          SELECT id
          FROM email_reminders
          WHERE survey_id = ? AND student_id = ?
            AND status IN ('SENT', 'SIMULATED')
            AND datetime(sent_at) >= datetime('now', '-24 hours')
          LIMIT 1
        `, [survey.id, student.id]);

        if (recent) {
          skippedCount++;
          continue;
        }
      }

      const providerConfig = this.getMailProviderConfig();
      const willHitExternalApi =
        deliveryMode === 'BREVO' ||
        (deliveryMode === 'RESEND' &&
          (!providerConfig.isSandbox ||
            providerConfig.sandboxRecipients.includes(String(student.email || '').trim().toLowerCase())));

      if (willHitExternalApi) {
        if (providerCallCount > 0) {
          await new Promise((resolve) => setTimeout(resolve, 550));
        }
        providerCallCount++;
      }

      const subject = this.buildReminderSubject({
        surveyTitle: survey.title,
        endTime: survey.end_time,
        offsetHours: validTrigger === 'AUTO_CRON' ? offsetHours : null,
        triggerType: validTrigger
      });

      const html = this.buildReminderEmailHtml({
        studentName: student.full_name,
        studentCode: student.student_code,
        surveyTitle: survey.title,
        endTime: survey.end_time,
        surveyLink
      });

      let mailResult;
      try {
        mailResult = await this.dispatchEmail({
          to: student.email,
          subject,
          html
        });
      } catch (dispatchErr) {
        mailResult = {
          status: 'FAILED',
          provider: deliveryMode,
          previewUrl: null,
          errorMessage: dispatchErr.message || 'Lỗi gửi email không xác định'
        };
      }

      const info = insertReminder.run(
        survey.id,
        student.id,
        student.email,
        student.full_name,
        subject,
        mailResult.status,
        validTrigger,
        validTrigger === 'AUTO_CRON' ? offsetHours : null,
        attemptNumber,
        validTrigger === 'MANUAL_STAFF' ? actorUserId : null,
        mailResult.previewUrl,
        mailResult.errorMessage,
        new Date().toISOString()
      );

      const createdRecord = db.get('SELECT * FROM email_reminders WHERE id = ?', [info.lastInsertRowid]);
      sentReminders.push(createdRecord);
    }

    const actualSentCount = sentReminders.filter((r) => r.status === 'SENT').length;
    const simulatedCount = sentReminders.filter((r) => r.status === 'SIMULATED').length;
    const failedCount = sentReminders.filter((r) => r.status === 'FAILED').length;
    const deliveredCount = actualSentCount + simulatedCount;

    if (sentReminders.length > 0) {
      logAction(
        actorUserId,
        'SEND_EMAIL_REMINDERS',
        'SURVEY',
        survey.id,
        `Gửi nhắc nhở (${validTrigger}${offsetHours ? `, mốc ${offsetHours}h` : ''}, ${deliveryMode}) cho khảo sát ID ${survey.id}: ${actualSentCount} gửi thật, ${simulatedCount} mô phỏng, ${failedCount} lỗi`
      );
    }

    return {
      survey_id: survey.id,
      survey_title: survey.title,
      offset_hours: offsetHours,
      delivery_mode: deliveryMode,
      total_eligible: statusInfo.total_eligible,
      submitted_count: statusInfo.submitted_count,
      pending_count: statusInfo.pending_count,
      sent_count: deliveredCount,
      actual_sent_count: actualSentCount,
      simulated_count: simulatedCount,
      failed_count: failedCount,
      skipped_count: skippedCount,
      reminders: sentReminders
    };
  }

  /**
   * Gửi 1 email nhắc hạn kiểm thử tới địa chỉ email chỉ định
   */
  async sendTestReminder(surveyId, recipientEmail, actorUser) {
    const email = String(recipientEmail || actorUser?.email || process.env.DEFAULT_REMINDER_EMAIL || '2312741@dlu.edu.vn').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw { statusCode: 400, message: 'Địa chỉ email nhận thử nghiệm không hợp lệ.' };
    }

    const survey = db.get('SELECT * FROM surveys WHERE id = ?', [surveyId]);
    if (!survey) {
      throw { statusCode: 404, message: 'Không tìm thấy phiếu khảo sát.' };
    }

    const surveyLink = `${this.getClientBaseUrl()}/survey/${survey.access_token || survey.id}`;
    const subject = this.buildReminderSubject({
      surveyTitle: survey.title,
      endTime: survey.end_time,
      triggerType: 'MANUAL_STAFF'
    });
    const html = this.buildReminderEmailHtml({
      studentName: actorUser?.fullName || 'Cán bộ / Sinh viên DLU',
      studentCode: actorUser?.studentCode || '',
      surveyTitle: survey.title,
      endTime: survey.end_time,
      surveyLink
    });

    const mailResult = await this.dispatchEmail({ to: email, subject, html });

    const matchedStudent = db.get('SELECT id, full_name FROM users WHERE LOWER(email) = ?', [email]);
    if (matchedStudent) {
      db.run(`
        INSERT INTO email_reminders (
          survey_id, student_id, recipient_email, student_name, subject, status,
          trigger_type, offset_hours, attempt, sent_by, preview_url, error_message, sent_at
        )
        VALUES (?, ?, ?, ?, ?, ?, 'MANUAL_STAFF', NULL, 1, ?, ?, ?, ?)
      `, [
        survey.id,
        matchedStudent.id,
        email,
        matchedStudent.full_name,
        subject,
        mailResult.status,
        actorUser?.id || null,
        mailResult.previewUrl,
        mailResult.errorMessage,
        new Date().toISOString()
      ]);
    }

    logAction(actorUser?.id, 'SEND_TEST_REMINDER', 'SURVEY', survey.id, `Gửi email nhắc hạn thử tới ${email}: ${mailResult.status}${mailResult.errorMessage ? ` (${mailResult.errorMessage})` : ''}`);

    return {
      recipient_email: email,
      status: mailResult.status,
      provider: mailResult.provider,
      preview_url: mailResult.previewUrl,
      error_message: mailResult.errorMessage
    };
  }

  /**
   * Quét tự động tất cả khảo sát PUBLISHED có reminder_enabled = 1 và gửi đúng mốc đang tới hạn
   */
  async scanAndSendAutoReminders() {
    const startedAt = new Date().toISOString();
    const jobInsert = db.run(`
      INSERT INTO job_runs (job_name, started_at, status, surveys_checked, emails_sent, emails_failed)
      VALUES ('REMINDER_SCAN', ?, 'RUNNING', 0, 0, 0)
    `, [startedAt]);
    const jobRunId = jobInsert.lastInsertRowid;

    let scannedSurveysCount = 0;
    let totalEmailsSent = 0;
    let totalFailed = 0;
    let firstError = null;

    try {
      const publishedSurveys = db.query(`
        SELECT id, title, end_time, status,
               COALESCE(reminder_enabled, 1) as reminder_enabled,
               COALESCE(reminder_offsets, '72,24,3') as reminder_offsets
        FROM surveys
        WHERE status = 'PUBLISHED' AND COALESCE(reminder_enabled, 1) = 1 AND end_time IS NOT NULL
      `);

      scannedSurveysCount = publishedSurveys.length;
      const nowMs = Date.now();
      const details = [];
      let expiringCount = 0;

      for (const survey of publishedSurveys) {
        const offsets = this.parseReminderOffsets(survey.reminder_offsets);
        const dueOffset = this.getDueMilestone(survey.end_time, offsets, nowMs);
        if (dueOffset === null) continue;

        expiringCount++;
        const res = await this.sendSurveyReminders(survey.id, {
          triggerType: 'AUTO_CRON',
          force: false,
          actorUserId: null,
          offsetHours: dueOffset
        });
        totalEmailsSent += res.sent_count;
        totalFailed += res.failed_count;
        if (!firstError && res.failed_count > 0) {
          firstError = res.reminders.find((r) => r.status === 'FAILED')?.error_message || null;
        }
        details.push(res);
      }

      const jobStatus = totalFailed > 0 ? 'PARTIAL' : 'SUCCESS';
      const finishedAt = new Date().toISOString();

      db.run(`
        UPDATE job_runs
        SET finished_at = ?, status = ?, surveys_checked = ?, emails_sent = ?, emails_failed = ?, error_message = ?
        WHERE id = ?
      `, [finishedAt, jobStatus, scannedSurveysCount, totalEmailsSent, totalFailed, firstError, jobRunId]);

      if (totalFailed > 0) {
        const errText = `${totalFailed} email gặp lỗi khi quét nhắc hạn. Lỗi đầu tiên: ${firstError || 'Không rõ'}`;
        alertService.recordSystemError('MAIL', errText, firstError);
        await alertService.notify('REMINDER_SCAN_PARTIAL', 'Cảnh báo lỗi gửi email nhắc hạn DLU', errText);
      }

      alertService.pruneMonitoringTables(500);
      console.log(`[reminder] quét xong: ${scannedSurveysCount} phiếu, ${totalEmailsSent} email, ${totalFailed} lỗi`);

      return {
        job_run_id: jobRunId,
        scanned_surveys: scannedSurveysCount,
        expiring_surveys: expiringCount,
        total_emails_sent: totalEmailsSent,
        failed_count: totalFailed,
        first_error: firstError,
        details
      };
    } catch (err) {
      const finishedAt = new Date().toISOString();
      db.run(`
        UPDATE job_runs
        SET finished_at = ?, status = 'FAILED', surveys_checked = ?, emails_sent = ?, emails_failed = ?, error_message = ?
        WHERE id = ?
      `, [finishedAt, scannedSurveysCount, totalEmailsSent, totalFailed, err.message || 'Lỗi quét nhắc hạn', jobRunId]);

      alertService.recordSystemError('SCHEDULER', err.message || 'Lỗi quét nhắc hạn tự động', err.stack || err.message);
      await alertService.notify('REMINDER_SCAN_FAILED', 'Lỗi tác vụ quét nhắc hạn khảo sát DLU', err.message || 'Lỗi không xác định');
      throw err;
    }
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
    `, [studentId]).map((r) => ({
      ...r,
      has_submitted: Boolean(r.response_id),
      hours_remaining: this.computeHoursRemaining(r.end_time)
    }));

    const studentSurveys = await responseService.getStudentSurveys({ id: studentId, role: 'STUDENT' });
    const expiringSurveys = studentSurveys.filter((s) => s.is_expiring_soon && !s.has_submitted && !s.is_expired);

    return {
      reminders,
      expiring_surveys: expiringSurveys,
      pending_reminder_count: reminders.filter(
        (r) => !r.has_submitted && r.survey_status === 'PUBLISHED' && (r.hours_remaining === null || r.hours_remaining > 0)
      ).length
    };
  }

  /**
   * Đảm bảo tài khoản mặc định 2312741@dlu.edu.vn đã có sẵn trong CSDL đã seed để nhận nhắc hạn
   */
  ensureDefaultRecipientAccount() {
    try {
      const existing = db.get("SELECT id FROM users WHERE LOWER(email) = '2312741@dlu.edu.vn'");
      if (existing) return;
      const cnttFaculty = db.get("SELECT id FROM faculties WHERE id = 1");
      const anyAdmin = db.get("SELECT id FROM users LIMIT 1");
      if (!cnttFaculty || !anyAdmin) return;

      const randomHash = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10);
      db.run(`
        INSERT INTO users (student_code, email, password_hash, full_name, role, faculty_id, class_name, academic_year, is_active)
        VALUES ('2312741', '2312741@dlu.edu.vn', ?, 'Nguyễn Thanh Tâm', 'ADMIN', 1, 'CTK47', 'K47', 1)
      `, [randomHash]);
    } catch (_) {}
  }

  /**
   * Khởi chạy bộ lập lịch quét nhắc hạn tự động (15 phút/lần)
   */
  startScheduler(intervalMs = DEFAULT_SCAN_INTERVAL_MS) {
    this.ensureDefaultRecipientAccount();
    this.schedulerIntervalMs = intervalMs;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
    }

    const runAndScheduleNext = () => {
      this.nextRunAt = new Date(Date.now() + intervalMs).toISOString();
      this.scanAndSendAutoReminders().catch((err) => {
        console.error('[reminder] lỗi quét tự động:', err.message);
      });
    };

    setImmediate(runAndScheduleNext);
    this.schedulerTimer = setInterval(runAndScheduleNext, intervalMs);

    if (this.schedulerTimer && typeof this.schedulerTimer.unref === 'function') {
      this.schedulerTimer.unref();
    }

    return this.schedulerTimer;
  }
}

module.exports = new EmailReminderService();
