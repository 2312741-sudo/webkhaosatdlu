const express = require('express');
const multer = require('multer');
const path = require('path');
const studentImportService = require('../services/studentImportService');
const { authenticateToken, authorizeRoles } = require('../middlewares/authMiddleware');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.xlsx') {
      const err = new Error('Chỉ hỗ trợ định dạng file Excel .xlsx.');
      err.statusCode = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

router.get('/import/template', async (req, res, next) => {
  try {
    const workbook = await studentImportService.generateTemplateWorkbook();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=mau_danh_sach_sinh_vien.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
});

router.post('/import/preview', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw { statusCode: 400, message: 'Vui lòng chọn file Excel (.xlsx) để tải lên.' };
    }
    const result = await studentImportService.previewImport(req.file.buffer);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.post('/import/commit', async (req, res, next) => {
  try {
    const result = await studentImportService.commitImport(req.body?.previewId, req.user);
    res.status(200).json({
      success: true,
      message: `Đã nhập ${result.created + result.updated} dòng sinh viên hợp lệ.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/sample', (req, res, next) => {
  try {
    const result = studentImportService.deleteSampleStudents(req.user);
    res.status(200).json({
      success: true,
      message: result.deleted_students > 0
        ? `Đã xóa ${result.deleted_students} sinh viên mẫu (${result.deleted_responses} lượt phản hồi kèm theo).`
        : 'Không còn sinh viên mẫu nào trong danh sách.',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', (req, res, next) => {
  try {
    const result = studentImportService.deleteStudent(Number(req.params.id), req.user);
    res.status(200).json({
      success: true,
      message: `Đã xóa sinh viên ${result.student_code || ''} - ${result.full_name}.`,
      data: result
    });
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const result = await studentImportService.listStudents(req.query);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
