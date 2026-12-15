const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

// Sinh viên xem thông báo nhắc nhở email của bản thân & khảo sát sắp hết hạn
router.get('/my', authenticateToken, reminderController.getMyReminders);

// Cán bộ / Admin xem trạng thái nhắc nhở & danh sách sinh viên chưa làm bài của một khảo sát
router.get('/survey/:surveyId', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), reminderController.getSurveyReminderStatus);

// Xem trước HTML email nhắc hạn mẫu
router.get('/survey/:surveyId/preview', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), reminderController.previewSurveyReminderEmail);

// Cán bộ / Admin kích hoạt gửi email nhắc nhở cho sinh viên chưa làm bài của một khảo sát
router.post('/survey/:surveyId/send', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), reminderController.sendSurveyReminders);

// Cán bộ / Admin gửi 1 email nhắc hạn thử tới email chỉ định để kiểm tra cấu hình
router.post('/survey/:surveyId/test', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), reminderController.sendTestReminder);

// Cán bộ / Admin kích hoạt quét tự động toàn bộ khảo sát sắp đến hạn
router.post('/scan', authenticateToken, authorizeRoles('STAFF', 'ADMIN'), reminderController.scanAutoReminders);

module.exports = router;
