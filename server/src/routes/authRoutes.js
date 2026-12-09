const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.post('/login', authController.login);
router.post('/google-dlu', authController.loginWithGoogle);
router.get('/me', authenticateToken, authController.getMe);
router.put('/profile', authenticateToken, authController.updateProfile);
router.post('/switch-role', authenticateToken, authController.switchRole);
router.post('/change-password', authenticateToken, authController.changePassword);

module.exports = router;
