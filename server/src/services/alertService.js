const db = require('../config/db');
const mailTransport = require('../utils/mailTransport');

const THROTTLE_WINDOW_MS = 30 * 60 * 1000;
const MAX_DETAIL_CHARS = 4000;

class AlertService {
  constructor() {
    this.lastSentByKey = new Map();
  }

  resetThrottle() {
    this.lastSentByKey.clear();
  }

  getClientBaseUrl() {
    return (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
  }

  getAlertEmails() {
    const raw = (process.env.ALERT_EMAILS || '').trim() || (process.env.ADMIN_EMAILS || '').trim() || '2312741@dlu.edu.vn';
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  pruneMonitoringTables(limit = 500) {
    try {
      db.run(`
        DELETE FROM job_runs
        WHERE id NOT IN (
          SELECT id FROM job_runs ORDER BY id DESC LIMIT ?
        )
      `, [limit]);

      db.run(`
        DELETE FROM system_errors
        WHERE id NOT IN (
          SELECT id FROM system_errors ORDER BY id DESC LIMIT ?
        )
      `, [limit]);
    } catch (err) {
      console.error('[monitor] lỗi dọn bảng giám sát:', err.message);
    }
  }

  recordSystemError(source, message, detail = null) {
    try {
      const cleanSource = String(source || 'API').trim().toUpperCase();
      const cleanMessage = String(message || 'Lỗi không xác định').slice(0, 1000);
      const cleanDetail = detail !== null && detail !== undefined
        ? String(detail).slice(0, MAX_DETAIL_CHARS)
        : null;

      db.run(`
        INSERT INTO system_errors (source, message, detail, created_at)
        VALUES (?, ?, ?, ?)
      `, [cleanSource, cleanMessage, cleanDetail, new Date().toISOString()]);

      this.pruneMonitoringTables(500);
    } catch (err) {
      console.error('[monitor] không ghi được system_errors:', err.message);
    }
  }

  formatAlertMessage(subject, text) {
    const nowVn = new Date().toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour12: false
    });
    const env = process.env.NODE_ENV || 'development';
    const systemUrl = `${this.getClientBaseUrl()}/admin/system`;

    return [
      `[${subject}]`,
      `Thời điểm: ${nowVn} (UTC+7)`,
      `Môi trường: ${env}`,
      `Chi tiết: ${text}`,
      `Trang kiểm tra: ${systemUrl}`
    ].join('\n');
  }

  /**
   * Gửi cảnh báo lỗi tới email (ALERT_EMAILS) và webhook (ALERT_WEBHOOK_URL),
   * chống gửi lặp cùng một key trong vòng 30 phút.
   */
  async notify(key, subject, text, { bypassThrottle = false } = {}) {
    const throttleKey = String(key || subject || 'DEFAULT');
    const now = Date.now();

    if (!bypassThrottle) {
      const lastSentAt = this.lastSentByKey.get(throttleKey);
      if (lastSentAt && (now - lastSentAt) < THROTTLE_WINDOW_MS) {
        return { sent: false, throttled: true, emailCount: 0, webhookSent: false };
      }
    }

    this.lastSentByKey.set(throttleKey, now);

    const formattedText = this.formatAlertMessage(subject, text);
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #d1d5db;border-radius:8px;padding:20px;background:#ffffff;">
        <h3 style="margin-top:0;color:#991b1b;">${subject}</h3>
        <pre style="white-space:pre-wrap;font-family:Arial,sans-serif;font-size:13px;line-height:1.6;color:#1f2937;">${formattedText}</pre>
      </div>
    `.trim();

    let emailCount = 0;
    let emailFailedCount = 0;
    let firstError = null;
    let webhookSent = false;

    const alertEmails = this.getAlertEmails();
    for (const to of alertEmails) {
      try {
        const res = await mailTransport.dispatchEmail({ to, subject, html });
        if (res && res.status === 'FAILED') {
          emailFailedCount++;
          if (!firstError) firstError = res.errorMessage || 'Lỗi gửi email cảnh báo';
        } else {
          emailCount++;
        }
      } catch (err) {
        emailFailedCount++;
        if (!firstError) firstError = err.message;
        console.error('[alert] lỗi gửi email cảnh báo:', err.message);
      }
    }

    const webhookUrl = (process.env.ALERT_WEBHOOK_URL || '').trim();
    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: formattedText })
        });
        webhookSent = Boolean(res && res.ok);
      } catch (err) {
        console.error('[alert] lỗi gửi webhook cảnh báo:', err.message);
      }
    }

    return {
      sent: true,
      throttled: false,
      emailCount,
      emailFailedCount,
      firstError,
      webhookSent
    };
  }
}

module.exports = new AlertService();
