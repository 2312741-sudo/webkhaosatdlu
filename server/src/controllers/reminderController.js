const emailReminderService = require('../services/emailReminderService');

class ReminderController {
  async getMyReminders(req, res, next) {
    try {
      const data = await emailReminderService.getStudentReminders(req.user.id);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async getSurveyReminderStatus(req, res, next) {
    try {
      const surveyId = Number(req.params.surveyId);
      const data = await emailReminderService.getSurveyReminderStatus(surveyId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async previewSurveyReminderEmail(req, res, next) {
    try {
      const surveyId = Number(req.params.surveyId);
      const data = await emailReminderService.buildReminderPreview(surveyId);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }

  async sendSurveyReminders(req, res, next) {
    try {
      const surveyId = Number(req.params.surveyId);
      const force = Boolean(req.body && req.body.force);
      const result = await emailReminderService.sendSurveyReminders(surveyId, {
        triggerType: 'MANUAL_STAFF',
        force,
        actorUserId: req.user.id
      });
      let message = 'Tất cả sinh viên chưa làm bài đã nhận email nhắc nhở trong 24 giờ qua hoặc đã hoàn thành.';
      if (result.actual_sent_count > 0) {
        message = `Đã gửi ${result.actual_sent_count} email qua ${result.delivery_mode}${result.failed_count > 0 ? ` (${result.failed_count} lỗi)` : ''}.`;
      } else if (result.failed_count > 0) {
        const firstErr = result.reminders.find(r => r.status === 'FAILED')?.error_message;
        message = `Gửi email thất bại cho ${result.failed_count} sinh viên${firstErr ? `: ${firstErr}` : '.'}`;
      } else if (result.simulated_count > 0) {
        message = `Đã ghi nhận ${result.simulated_count} lượt nhắc nhở ở chế độ mô phỏng (chưa cấu hình BREVO_API_KEY / RESEND_API_KEY / SMTP).`;
      }

      res.status(200).json({
        success: result.failed_count === 0 || result.actual_sent_count > 0,
        message,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async sendTestReminder(req, res, next) {
    try {
      const surveyId = Number(req.params.surveyId);
      const result = await emailReminderService.sendTestReminder(surveyId, req.body?.email, req.user);
      if (result.status === 'FAILED') {
        return res.status(502).json({
          success: false,
          message: `Gửi email thử thất bại (${result.provider}): ${result.error_message || 'Lỗi không xác định'}.`,
          data: result
        });
      }
      res.status(200).json({
        success: true,
        message: result.status === 'SENT'
          ? `Đã gửi email thử tới ${result.recipient_email} qua ${result.provider}.`
          : `Đã mô phỏng gửi thử tới ${result.recipient_email} (chưa cấu hình BREVO_API_KEY / RESEND_API_KEY / SMTP).`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async scanAutoReminders(req, res, next) {
    try {
      const result = await emailReminderService.scanAndSendAutoReminders();
      res.status(200).json({
        success: true,
        message: `Đã quét ${result.scanned_surveys} khảo sát (${result.expiring_surveys} khảo sát tới mốc nhắc), gửi ${result.total_emails_sent} email.`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReminderController();
