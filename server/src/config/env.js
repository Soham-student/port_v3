import crypto from 'node:crypto';
import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

// The pooler user is "postgres.<project ref>", which also gives the project's API address.
const projectRef = process.env.DATABASE_URL?.match(/\/\/postgres\.([a-z0-9]+):/)?.[1];

export const env = {
  isProd,
  port: Number(process.env.PORT) || 3000,
  // Outside production only this computer can reach the dev server, unless HOST says otherwise.
  host: process.env.HOST || (isProd ? '0.0.0.0' : '127.0.0.1'),
  databaseUrl: process.env.DATABASE_URL,
  supabaseUrl:
    process.env.SUPABASE_URL?.replace(/\/+$/, '') ||
    (projectRef && `https://${projectRef}.supabase.co`),
  supabaseKey: process.env.SUPABASE_SECRET_KEY,
  // No built-in secret: without one, a random secret is used and sessions end on restart.
  jwtSecret: process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex'),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD,
  smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  contactTo: process.env.CONTACT_TO || 'soham4196@gmail.com',
};

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not set: using a random one, so admin sessions will not persist.');
}
