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

  async sendSurveyReminders(req, res, next) {
    try {
      const surveyId = Number(req.params.surveyId);
      const force = Boolean(req.body && req.body.force);
      const result = await emailReminderService.sendSurveyReminders(surveyId, {
        triggerType: 'MANUAL_STAFF',
        force,
        actorUserId: req.user.id
      });
      res.status(200).json({
        success: true,
        message: result.sent_count > 0
          ? `Đã gửi thành công ${result.sent_count} email nhắc nhở cho sinh viên chưa làm khảo sát.`
          : 'Tất cả sinh viên chưa làm bài đã nhận email nhắc nhở trong 24 giờ qua (hoặc toàn bộ sinh viên đã hoàn thành).',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  async scanAutoReminders(req, res, next) {
    try {
      const withinHours = Number(req.body && req.body.withinHours) || 72;
      const result = await emailReminderService.scanAndSendAutoReminders({ withinHours });
      res.status(200).json({
        success: true,
        message: `Đã quét ${result.scanned_surveys} khảo sát đang mở (${result.expiring_surveys} khảo sát sắp hết hạn trong ${withinHours}h), gửi ${result.total_emails_sent} email nhắc nhở.`,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReminderController();
