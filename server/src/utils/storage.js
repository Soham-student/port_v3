import crypto from 'node:crypto';
import { env } from '../config/env.js';

const BUCKET = 'images';
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // Vercel rejects request bodies over 4.5 MB

/** The image type according to the file's own first bytes, not what the sender claims. */
export function imageType(buf) {
  const ascii = (from, to) => buf.toString('latin1', from, to);
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (ascii(0, 3) === '\xff\xd8\xff') return 'jpeg';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  if (/^GIF8[79]a$/.test(ascii(0, 6))) return 'gif';
  if (/^ftypavi[fs]$/.test(ascii(4, 12))) return 'avif';
  return null;
}

export const storageReady = () => Boolean(env.supabaseUrl && env.supabaseKey);

async function request(path, contentType, body, headers) {
  const res = await fetch(`${env.supabaseUrl}/storage/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: env.supabaseKey,
      // Older service_role keys are JWTs and are also expected here; sb_secret_ keys are not.
      ...(env.supabaseKey.startsWith('eyJ') && { Authorization: `Bearer ${env.supabaseKey}` }),
      'Content-Type': contentType,
      ...headers,
    },
    body,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Supabase Storage answered ${res.status}: ${await res.text()}`);
}

/** Creates the public bucket. Anyone can view its images; only the server can add them. */
export async function createBucket() {
  const settings = {
    id: BUCKET,
    name: BUCKET,
    public: true,
    file_size_limit: MAX_IMAGE_BYTES,
    allowed_mime_types: ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'],
  };
  await request('bucket', 'application/json', JSON.stringify(settings)).catch((err) => {
    if (!/already exists/i.test(err.message)) throw err;
  });
}

/** Uploads an image under a new random name and returns its public URL. */
export async function storeImage(buf, type) {
  const name = `${crypto.randomUUID()}.${type === 'jpeg' ? 'jpg' : type}`;
  // Names are never reused, so browsers can keep the file for a year.
  await request(`object/${BUCKET}/${name}`, `image/${type}`, buf, {
    'Cache-Control': 'max-age=31536000',
  });
  return `${env.supabaseUrl}/storage/v1/object/public/${BUCKET}/${name}`;
}
