/**
 * Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng Express
 */
function errorHandler(err, req, res, next) {
  console.error('[error] lỗi hệ thống:', err.message || err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Đã xảy ra lỗi máy chủ nội bộ. Vui lòng thử lại sau.';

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
