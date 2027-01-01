import express, { Router } from 'express';
import { imageType, MAX_IMAGE_BYTES, storageReady, storeImage } from '../utils/storage.js';

/** Image upload: the request body is the file itself. Mount behind requireAdmin. */
const router = Router();

router.post('/', express.raw({ type: 'image/*', limit: MAX_IMAGE_BYTES }), async (req, res) => {
  if (!storageReady())
    return res.status(503).json({ error: 'Image storage is not set up (SUPABASE_SECRET_KEY)' });

  const type = Buffer.isBuffer(req.body) && imageType(req.body);
  if (!type) return res.status(400).json({ error: 'Use a PNG, JPEG, WebP, GIF or AVIF image' });

  try {
    res.status(201).json({ url: await storeImage(req.body, type) });
  } catch (err) {
    console.error('Image upload failed:', err.message);
    res.status(502).json({ error: 'The image could not be stored. Please try again.' });
  }
});

export default router;
