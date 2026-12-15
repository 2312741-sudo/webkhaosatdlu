const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const surveyService = require('../services/surveyService');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

router.get('/', userController.getAllUsers);
router.get('/faculties', async (req, res, next) => {
  try {
    const data = await surveyService.getFaculties();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});
router.get('/audit-logs', userController.getAuditLogs);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.patch('/:id/reset-password', userController.resetPassword);
router.patch('/:id/toggle-status', userController.toggleStatus);
router.delete('/:id', userController.deleteUser);

module.exports = router;
