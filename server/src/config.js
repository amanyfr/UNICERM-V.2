import 'dotenv/config';
export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  geminiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  resendKey: process.env.RESEND_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || 'UNICeRM <noreply@unicerm.local>',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  isProd: process.env.NODE_ENV === 'production',
  disableCron: process.env.DISABLE_CRON === '1',
};
