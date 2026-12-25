const express = require('express');
const multer = require('multer');
const db = require('../config/db');
const emailReminderService = require('../services/emailReminderService');
const alertService = require('../services/alertService');
const demoSurveyGeneratorService = require('../services/demoSurveyGeneratorService');
const dbBackupService = require('../services/dbBackupService');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();
const uploadBackup = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }
});

router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

router.get('/status', (req, res, next) => {
  try {
    const providerConfig = emailReminderService.getMailProviderConfig();
    const jobRuns = db.query(`
      SELECT id, job_name, started_at, finished_at, status,
             surveys_checked, emails_sent, emails_failed, error_message
      FROM job_runs
      ORDER BY id DESC
      LIMIT 20
    `);

    const systemErrors = db.query(`
      SELECT id, source, message, detail, created_at
      FROM system_errors
      ORDER BY id DESC
      LIMIT 50
    `);

    res.status(200).json({
      success: true,
      data: {
        mail_provider: providerConfig.provider,
        mail_provider_label: providerConfig.label,
        last_scan: jobRuns[0] || null,
        next_run_at: emailReminderService.nextRunAt || null,
        alert_configured: {
          email: alertService.getAlertEmails().length > 0,
          webhook: Boolean((process.env.ALERT_WEBHOOK_URL || '').trim())
        },
        job_runs: jobRuns,
        system_errors: systemErrors
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/test-alert', async (req, res, next) => {
  try {
    const result = await alertService.notify(
      `TEST_ALERT_${Date.now()}`,
      'Cảnh báo thử nghiệm hệ thống khảo sát DLU',
      `Quản trị viên ${req.user?.fullName || 'Admin'} đã gửi cảnh báo thử từ trang Tình trạng hệ thống.`,
      { bypassThrottle: true }
    );

    const hasTarget = alertService.getAlertEmails().length > 0 || Boolean((process.env.ALERT_WEBHOOK_URL || '').trim());
    const message = hasTarget
      ? `Đã gửi cảnh báo thử (${result.emailCount} email, webhook: ${result.webhookSent ? 'đã gửi' : 'chưa cấu hình hoặc lỗi'}).`
      : 'Chưa cấu hình ALERT_EMAILS hoặc ALERT_WEBHOOK_URL trên máy chủ.';

    res.status(200).json({
      success: true,
      message,
      data: {
        ...result,
        has_target: hasTarget
      }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/generate-demo-data', async (req, res, next) => {
  try {
    const result = await demoSurveyGeneratorService.generateDemoSurveysAndResponses(req.user);
    const message =
      result.surveys_created > 0 || result.responses_added > 0
        ? `Đã tạo ${result.surveys_created} khảo sát mới và bổ sung ${result.responses_added} lượt phản hồi (${result.public_responses_added} công khai, ${result.anonymous_responses_added} ẩn danh).`
        : 'Các khảo sát mẫu đã tồn tại và không có phản hồi mới nào cần bổ sung.';

    res.status(200).json({
      success: true,
      message,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.get('/backup-db', (req, res, next) => {
  try {
    const { buffer, filename } = dbBackupService.createBackupBuffer();
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
});

router.post('/restore-db', uploadBackup.single('file'), (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      throw { statusCode: 400, message: 'Vui lòng chọn file sao lưu SQLite (.db) để tải lên.' };
    }
    const stats = dbBackupService.restoreFromBuffer(req.file.buffer, req.user);
    return res.status(200).json({
      success: true,
      message: `Đã khôi phục CSDL thành công (${stats.students} sinh viên, ${stats.surveys} khảo sát, ${stats.responses} phản hồi).`,
      data: stats
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
