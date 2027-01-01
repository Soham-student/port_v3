import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { ensureSeed } from './seed.js';

try {
  await connectDB().catch((err) =>
    console.warn('Database connection note (using fallback):', err.message),
  );
  await ensureSeed().catch((err) => console.warn('Seed note:', err.message));
  const app = await createApp();
  app.listen(env.port, env.host, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });
} catch (err) {
  console.error('Failed to start:', err.message);
  process.exit(1);
}
