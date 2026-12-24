import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import * as seedData from '../../../src/data/seedData.js';
import { Admin, Experience, Message, Project, SkillGroup } from '../models/index.js';
import { requireAdmin, signToken } from '../middleware/auth.js';
import { checkId, listRouter, writeRouter } from './crud.js';
import { getActivity } from '../utils/activity.js';
import { slugify, uniqueSlug } from '../utils/slug.js';
import {
  contactSchema,
  experienceSchema,
  loginSchema,
  projectSchema,
  skillSchema,
} from './schemas.js';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const router = Router();

const limiter = (windowMs, limit, error, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error },
    ...extra,
  });

// Contact: 5 sent messages per hour per IP. Rejected submissions (typos, validation errors)
// don't use up a real person's allowance.
const contactLimiter = limiter(60 * 60 * 1000, 5, 'Too many messages. Please try again later.', {
  skipFailedRequests: true,
});
// Login: only failed attempts count towards the limit.
const loginLimiter = limiter(15 * 60 * 1000, 10, 'Too many login attempts. Try again later.', {
  skipSuccessfulRequests: true,
});

// A hash to compare against when the email is unknown, so response time does not leak
// which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

router.get('/health', (req, res) => res.json({ ok: true }));

/* ---------- Public ---------- */
router.get('/activity', async (req, res) => {
  const data = await getActivity();
  // Let the CDN reuse a full answer for an hour; never cache a partial one.
  if (data.github && data.leetcode) res.set('Cache-Control', 'public, s-maxage=3600');
  res.json(data);
});

const projectsPublic = listRouter(Project);
projectsPublic.get('/:slug', async (req, res) => {
  if (!/^[a-z0-9-]{1,60}$/.test(req.params.slug))
    return res.status(404).json({ error: 'Not found' });
  try {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('DB offline');
    }
    const doc = await Project.findOne({ slug: req.params.slug }).lean();
    if (!doc) {
      const found = seedData.projects.find((p) => p.slug === req.params.slug);
      if (found) return res.json({ _id: 'seed-' + found.slug, ...found });
      return res.status(404).json({ error: 'Not found' });
    }
    res.json(doc);
  } catch {
    const found = seedData.projects.find((p) => p.slug === req.params.slug);
    if (found) return res.json({ _id: 'seed-' + found.slug, ...found });
    res.status(404).json({ error: 'Not found' });
  }
});
router.use('/projects', projectsPublic);
router.use('/experience', listRouter(Experience));
router.use('/skills', listRouter(SkillGroup));

router.post('/contact', contactLimiter, async (req, res) => {
  const data = contactSchema.parse(req.body);
  // Honeypot filled in: pretend success, store nothing.
  if (data.website) return res.status(201).json({ ok: true });

  await Message.create({
    name: data.name,
    email: data.email,
    message: data.message,
  });

  if (env.smtpUser && env.smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      });

      await transporter.sendMail({
        from: `Portfolio Contact <${env.smtpUser}>`,
        to: env.contactTo,
        replyTo: data.email,
        subject: `New portfolio message from ${data.name}`,
        text: `Name: ${data.name}\nEmail: ${data.email}\n\n${data.message}`,
        html: `<p><strong>Name:</strong> ${data.name}</p><p><strong>Email:</strong> ${data.email}</p><p>${data.message.replace(/\n/g, '<br>')}</p>`,
      });
    } catch (err) {
      console.error('Contact email delivery failed:', err.message);
      return res.status(502).json({
        error: 'Your message was saved, but email delivery failed. Please try again later.',
      });
    }
  } else {
    console.warn('Contact email not configured: set SMTP_USER and SMTP_PASS in .env');
  }

  res.status(201).json({ ok: true });
});

/* ---------- Auth ---------- */
router.post('/auth/login', loginLimiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const admin = await Admin.findOne({ email });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) return res.status(401).json({ error: 'Incorrect email or password' });
  res.json({ token: signToken(admin), email: admin.email });
});

router.get('/auth/me', requireAdmin, (req, res) => {
  res.json({ email: req.admin.email });
});

/* ---------- Admin ---------- */
const admin = Router();
admin.use(requireAdmin);

// Every project needs a unique slug: use the one given, or derive it from the title.
const withSlug = async (data, id) => ({
  ...data,
  slug: await uniqueSlug(Project, data.slug || slugify(data.title), id),
});
admin.use('/projects', writeRouter(Project, projectSchema, withSlug));
admin.use('/experience', writeRouter(Experience, experienceSchema));
admin.use('/skills', writeRouter(SkillGroup, skillSchema));

admin.get('/messages', async (req, res) => {
  res.json(await Message.find().sort({ createdAt: -1 }).limit(500).lean());
});

admin.patch('/messages/:id', checkId, async (req, res) => {
  const read = req.body?.read === true;
  const doc = await Message.findByIdAndUpdate(req.params.id, { read }, { new: true });
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.json(doc);
});

admin.delete('/messages/:id', checkId, async (req, res) => {
  const doc = await Message.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

router.use('/admin', admin);

export default router;
