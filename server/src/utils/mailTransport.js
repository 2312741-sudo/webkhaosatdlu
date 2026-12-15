/**
 * Kiểm tra nhà cung cấp gửi email đã được cấu hình.
 * Thứ tự ưu tiên: Brevo HTTP API -> Resend HTTP API -> SMTP -> SIMULATED
 */
function getMailProviderConfig() {
  const senderName = (process.env.MAIL_FROM_NAME || 'Hệ thống Khảo sát DLU').trim();
  const senderEmail = (
    process.env.BREVO_SENDER_EMAIL ||
    process.env.MAIL_FROM_EMAIL ||
    process.env.SMTP_USER ||
    ''
  ).trim();

  if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim()) {
    return {
      provider: 'BREVO',
      label: 'Brevo HTTP API (HTTPS)',
      apiKey: process.env.BREVO_API_KEY.trim(),
      senderEmail,
      senderName
    };
  }

  if (process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim()) {
    return {
      provider: 'RESEND',
      label: 'Resend HTTP API (HTTPS)',
      apiKey: process.env.RESEND_API_KEY.trim(),
      fromAddress: (
        process.env.RESEND_FROM ||
        process.env.MAIL_FROM ||
        (senderEmail ? `${senderName} <${senderEmail}>` : 'DLU Survey <onboarding@resend.dev>')
      ).trim(),
      senderEmail,
      senderName
    };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      provider: 'SMTP',
      label: `SMTP (${process.env.SMTP_HOST})`,
      senderEmail: senderEmail || process.env.SMTP_USER.trim(),
      senderName
    };
  }

  return {
    provider: 'SIMULATED',
    label: 'Chế độ mô phỏng (Chưa cấu hình BREVO_API_KEY / RESEND_API_KEY / SMTP)',
    senderEmail,
    senderName
  };
}

async function dispatchEmail({ to, subject, html }) {
  const config = getMailProviderConfig();

  if (config.provider === 'BREVO') {
    if (!config.senderEmail) {
      return {
        status: 'FAILED',
        provider: 'BREVO',
        previewUrl: null,
        errorMessage: 'Thiếu MAIL_FROM_EMAIL (hoặc BREVO_SENDER_EMAIL) đã xác thực trên Brevo.'
      };
    }

    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': config.apiKey,
          'content-type': 'application/json',
          accept: 'application/json'
        },
        body: JSON.stringify({
          sender: { name: config.senderName, email: config.senderEmail },
          to: [{ email: to }],
          subject,
          htmlContent: html
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          status: 'FAILED',
          provider: 'BREVO',
          previewUrl: null,
          errorMessage: payload.message || `Brevo HTTP ${res.status}`
        };
      }

      return {
        status: 'SENT',
        provider: 'BREVO',
        previewUrl: payload.messageId ? `brevo://message/${payload.messageId}` : null,
        errorMessage: null
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: 'BREVO',
        previewUrl: null,
        errorMessage: err.message
      };
    }
  }

  if (config.provider === 'RESEND') {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: config.fromAddress,
          to: [to],
          subject,
          html
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          status: 'FAILED',
          provider: 'RESEND',
          previewUrl: null,
          errorMessage: payload.message || `Resend HTTP ${res.status}`
        };
      }

      return {
        status: 'SENT',
        provider: 'RESEND',
        previewUrl: payload.id ? `resend://message/${payload.id}` : null,
        errorMessage: null
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: 'RESEND',
        previewUrl: null,
        errorMessage: err.message
      };
    }
  }

  if (config.provider === 'SMTP') {
    try {
      // eslint-disable-next-line global-require
      const nodemailer = require('nodemailer');
      const port = Number(process.env.SMTP_PORT) || 587;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || `"${config.senderName}" <${config.senderEmail}>`,
        to,
        subject,
        html
      });
      return {
        status: 'SENT',
        provider: 'SMTP',
        previewUrl: info?.messageId ? `smtp://message/${info.messageId}` : null,
        errorMessage: null
      };
    } catch (err) {
      return {
        status: 'FAILED',
        provider: 'SMTP',
        previewUrl: null,
        errorMessage: err.message
      };
    }
  }

  return {
    status: 'SIMULATED',
    provider: 'SIMULATED',
    previewUrl: `simulated://dlu-mail/${encodeURIComponent(to)}/${Date.now()}`,
    errorMessage: null
  };
}

module.exports = { getMailProviderConfig, dispatchEmail };
