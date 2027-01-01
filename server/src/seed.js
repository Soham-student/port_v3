import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { env } from './config/env.js';
import { connectDB, disconnectDB, exclusively } from './config/db.js';
import { Admin, Experience, Project, SkillGroup } from './models/index.js';
import * as seedData from '../../src/data/seedData.js';

/**
 * Inserts starter content into any EMPTY table (or all of them with reset: true)
 * and makes sure the admin account from the environment exists.
 * With syncAdmin: true the admin password is overwritten from ADMIN_PASSWORD.
 */
export async function ensureSeed({ reset = false, syncAdmin = false } = {}) {
  const sets = [
    [Project, seedData.projects],
    [SkillGroup, seedData.skills],
    [Experience, seedData.experience],
  ];

  await exclusively(async (client) => {
    for (const [Model, rows] of sets) {
      if (reset) await Model.clear(client);
      if ((await Model.count(client)) === 0) {
        for (const row of rows) await Model.insert(row, client);
        console.log(`Seeded ${rows.length} rows into ${Model.name}`);
      }
    }

    if (!env.adminEmail || !env.adminPassword) {
      console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account was created.');
      return;
    }
    if (env.adminPassword.length < 10) {
      console.warn('ADMIN_PASSWORD is shorter than 10 characters: admin account not created.');
      return;
    }

    const existing = await Admin.findBy('email', env.adminEmail, client);
    if (existing && !syncAdmin) return;
    const passwordHash = await bcrypt.hash(env.adminPassword, 12);
    if (existing) {
      await Admin.update(existing.id, { passwordHash }, client);
      console.log(`Updated admin password for ${env.adminEmail}`);
    } else {
      await Admin.insert({ email: env.adminEmail, passwordHash }, client);
      console.log(`Created admin account ${env.adminEmail}`);
    }
  });
}

// CLI: `npm run seed` or `npm run seed:reset`
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reset = process.argv.includes('--reset');
  try {
    await connectDB();
    await ensureSeed({ reset, syncAdmin: true });
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}
