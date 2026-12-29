const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  timezone: process.env.TIMEZONE || 'Asia/Kolkata',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_change_me_koorakottai_jwt_secret_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  paymentMode: (process.env.PAYMENT_MODE || 'DEMO').toUpperCase(),
  slotHoldMinutes: parseInt(process.env.SLOT_HOLD_MINUTES || '15', 10),
  uploadDir: path.resolve(__dirname, '../../../', process.env.UPLOAD_DIR || 'uploads'),
  maxUploadMb: parseInt(process.env.MAX_UPLOAD_MB || '5', 10),
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Koorakottai Resort <no-reply@koorakottai.com>',
  },
};

module.exports = config;
