/**
 * Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng Express
 */
function errorHandler(err, req, res, next) {
  console.error('[error] lỗi hệ thống:', err.message || err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Đã xảy ra lỗi máy chủ nội bộ. Vui lòng thử lại sau.';

  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    message = 'File vượt quá dung lượng tối đa 5 MB.';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
  }

  const body = {
    success: false,
    message
  };

  if (err.code) {
    body.code = err.code;
  }
  if (err.contactEmail) {
    body.contactEmail = err.contactEmail;
  }
  if (process.env.NODE_ENV === 'development') {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { errorHandler };
