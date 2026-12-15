const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const { initSchema } = require('./models/schema');
const { errorHandler } = require('./middlewares/errorMiddleware');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const surveyRoutes = require('./routes/surveyRoutes');
const responseRoutes = require('./routes/responseRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const studentRoutes = require('./routes/studentRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const systemRoutes = require('./routes/systemRoutes');
const emailReminderService = require('./services/emailReminderService');
const alertService = require('./services/alertService');

const SERVER_BOOT_TIME = Date.now();

// Kiểm tra cấu hình JWT_SECRET ngay khi khởi động (dừng server ở production nếu thiếu)
require('./config/jwt');

const app = express();
const PORT = process.env.PORT || 5001;

// Chạy sau reverse proxy (Nginx / Render) thì đặt TRUST_PROXY=1 để req.ip lấy đúng IP người dùng
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
}

// Cấu hình CORS linh hoạt và an toàn:
// 1. Cho phép các origin được khai báo trong CLIENT_URL (phân tách dấu phẩy hoặc '*')
// 2. Tự động cho phép localhost/127.0.0.1 (bất kỳ port nào)
// 3. Tự động cho phép tất cả các domain deploy Vercel (*.vercel.app bao gồm preview deployments)
// 4. Cho phép domain Render (*.onrender.com)
// 5. Cho phép request không có origin (curl, mobile app, server-to-server)
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const clean = origin.trim().replace(/\/$/, '');

  // Khai báo trong CLIENT_URL hoặc cấu hình wildcard '*'
  if (configuredOrigins.includes('*') || configuredOrigins.includes(clean)) {
    return true;
  }

  // Chạy cục bộ: localhost hoặc 127.0.0.1 ở bất kỳ port nào
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean)) {
    return true;
  }

  // Toàn bộ các domain deploy trên Vercel (*.vercel.app bao gồm cả preview branches)
  if (/^https:\/\/[a-zA-Z0-9_\.-]+\.vercel\.app$/i.test(clean)) {
    return true;
  }

  // Toàn bộ domain Render (*.onrender.com)
  if (/^https:\/\/[a-zA-Z0-9_\.-]+\.onrender\.com$/i.test(clean)) {
    return true;
  }

  return false;
};

const corsOptions = {
  origin(origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    console.warn(`[CORS Blocked] Origin không được phép: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400 // Cache preflight 24h
};

// Middlewares
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health Check công khai (không trả thông tin nhạy cảm)
app.get('/api/health', (req, res) => {
  let dbOk = true;
  try {
    db.get('SELECT 1 as ok');
  } catch (_) {
    dbOk = false;
  }

  const mailProvider = emailReminderService.getMailProviderConfig().provider;
  let lastScan = null;
  let schedulerLate = false;

  if (dbOk) {
    try {
      const latest = db.get(
        `SELECT finished_at, status FROM job_runs WHERE job_name = 'REMINDER_SCAN' ORDER BY id DESC LIMIT 1`
      );
      if (latest) {
        lastScan = { finished_at: latest.finished_at, status: latest.status };
      }

      const latestSuccess = db.get(
        `SELECT finished_at FROM job_runs WHERE job_name = 'REMINDER_SCAN' AND status = 'SUCCESS' ORDER BY id DESC LIMIT 1`
      );
      const fortyFiveMinMs = 45 * 60 * 1000;
      if (latestSuccess && latestSuccess.finished_at) {
        const diffMs = Date.now() - new Date(latestSuccess.finished_at).getTime();
        schedulerLate = diffMs > fortyFiveMinMs;
      } else {
        schedulerLate = (Date.now() - SERVER_BOOT_TIME) > fortyFiveMinMs;
      }
    } catch (_) {
      dbOk = false;
    }
  }

  const isHealthy = dbOk && !schedulerLate;
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    db: dbOk ? 'ok' : 'error',
    mail_provider: mailProvider,
    last_reminder_scan: lastScan,
    scheduler_late: schedulerLate
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/surveys', surveyRoutes);
app.use('/api/responses', responseRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/system', systemRoutes);

// Central Error Handler
app.use(errorHandler);

// Khởi tạo CSDL và khởi động Server
initSchema();

if (require.main === module) {
  process.on('unhandledRejection', (reason) => {
    const msg = reason instanceof Error ? reason.message : String(reason || 'Unhandled rejection');
    const detail = reason instanceof Error ? reason.stack : String(reason);
    alertService.recordSystemError('PROCESS', msg, detail);
    alertService.notify('PROCESS_UNHANDLED_REJECTION', 'Lỗi unhandledRejection trên máy chủ DLU', msg).catch(() => {});
  });

  process.on('uncaughtException', (err) => {
    const msg = err?.message || 'Uncaught exception';
    alertService.recordSystemError('PROCESS', msg, err?.stack || msg);
    alertService.notify('PROCESS_UNCAUGHT_EXCEPTION', 'Lỗi uncaughtException trên máy chủ DLU', msg).catch(() => {});
  });

  app.listen(PORT, () => {
    console.log(`[server] đang chạy tại http://localhost:${PORT}`);
    emailReminderService.startScheduler();

    if (process.env.NODE_ENV === 'production' && emailReminderService.getMailProviderConfig().provider === 'SIMULATED') {
      alertService.notify(
        'PROD_SIMULATED_MAIL',
        'Cảnh báo cấu hình email ở môi trường production',
        'Máy chủ production đang chạy ở chế độ gửi email mô phỏng (SIMULATED). Cần kiểm tra BREVO_API_KEY / RESEND_API_KEY / SMTP.'
      ).catch(() => {});
    }
  });
}

module.exports = app;
