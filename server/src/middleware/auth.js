import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin, isId } from '../models/index.js';

// Changes whenever the password does, which signs out every older session.
const passwordVersion = (admin) =>
  crypto.createHash('sha256').update(admin.passwordHash).digest('hex').slice(0, 16);

export function signToken(admin) {
  return jwt.sign({ sub: admin.id, pv: passwordVersion(admin) }, env.jwtSecret, {
    expiresIn: '12h',
  });
}

export async function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  let claims;
  try {
    claims = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // The account must still exist with the same password.
  const admin = isId(claims.sub) ? await Admin.findBy('id', claims.sub) : null;
  if (!admin || claims.pv !== passwordVersion(admin)) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  req.admin = { email: admin.email };
  next();
}
