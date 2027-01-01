// Creates the Supabase Storage bucket and moves project covers from public/ into it.
// Safe to run again: only projects still pointing at a local /file are touched.
//   npm run migrate:images
import fs from 'node:fs/promises';
import path from 'node:path';
import { disconnectDB } from './config/db.js';
import { Project } from './models/index.js';
import { createBucket, imageType, storageReady, storeImage } from './utils/storage.js';

const publicDir = path.resolve(import.meta.dirname, '../../public');

try {
  if (!storageReady()) throw new Error('SUPABASE_SECRET_KEY is not set');
  await createBucket();
  for (const project of await Project.list()) {
    if (!project.image.startsWith('/')) continue;
    const file = path.join(publicDir, project.image);
    if (!file.startsWith(publicDir + path.sep)) throw new Error(`Bad path ${project.image}`);
    const buf = await fs.readFile(file);
    const type = imageType(buf);
    if (!type) throw new Error(`${project.image} is not a supported image`);
    const image = await storeImage(buf, type);
    await Project.update(project.id, { image });
    console.log(`${project.slug}: ${project.image} -> ${image}`);
  }
  console.log('Done');
} catch (err) {
  console.error('Stopped:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
