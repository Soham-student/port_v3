import { connectDB } from '../server/src/config/db.js';
import { ensureSeed } from '../server/src/seed.js';
import { createApp } from '../server/src/app.js';

let appPromise;
let databasePromise;

function initializeDatabase() {
  databasePromise ||= connectDB()
    .then(() => ensureSeed())
    .catch((error) => {
      databasePromise = undefined;
      throw error;
    });
  return databasePromise;
}

export default async function handler(req, res) {
  try {
    appPromise ||= createApp();
    const app = await appPromise;

    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    if (!pathname.startsWith('/api/health')) await initializeDatabase();

    return app(req, res);
  } catch (error) {
    console.error('Serverless API database error:', error);
    return res.status(503).json({
      error: 'Database is unavailable.',
    });
  }
}
