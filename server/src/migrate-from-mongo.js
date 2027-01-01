// One-off: copies the old MongoDB data into the database at DATABASE_URL. MongoDB is only read.
//
//   npm i --no-save mongodb
//   npm run migrate:mongo             fills empty tables, adds messages and admins not yet copied
//   npm run migrate:mongo -- --replace   also replaces projects, experience and skills
//
// Content comes from MONGO_CONTENT_URI (default: the local MongoDB). Messages and admins come
// from there and from MONGODB_URI (Atlas). Once you've switched over, delete this file.
import { env } from './config/env.js';
import { connectDB, disconnectDB, exclusively } from './config/db.js';
import { Admin, Experience, Message, Project, SkillGroup } from './models/index.js';
import { slugify } from './utils/slug.js';

const { MongoClient } = await import('mongodb').catch(() => {
  console.error('Run `npm i --no-save mongodb` first.');
  process.exit(1);
});

const DB_NAME = process.env.MONGO_DB_NAME || 'portfolio';
const contentUri = process.env.MONGO_CONTENT_URI || 'mongodb://127.0.0.1:27017/portfolio';
const uris = [...new Set([contentUri, process.env.MONGODB_URI].filter(Boolean))];

// The same ObjectId always gives the same uuid, so running this twice adds nothing twice.
const toUuid = (oid) =>
  `00000000${oid}`.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');

const toRow = ({ _id, ...doc }) => ({
  ...doc,
  id: toUuid(_id),
  // Older documents have no createdAt; the ObjectId records when it was made.
  createdAt: doc.createdAt ?? _id.getTimestamp(),
  updatedAt: doc.updatedAt ?? doc.createdAt ?? _id.getTimestamp(),
});

async function readMongo(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    const mongo = client.db(DB_NAME);
    const rows = async (name) => (await mongo.collection(name).find().toArray()).map(toRow);
    return {
      projects: await rows('projects'),
      experience: await rows('experiences'),
      skills: await rows('skillgroups'),
      messages: await rows('messages'),
      admins: await rows('admins'),
    };
  } finally {
    await client.close();
  }
}

try {
  if (!env.databaseUrl) throw new Error('DATABASE_URL is not set');
  const sources = await Promise.all(uris.map(readMongo));
  const [content] = sources;
  if (!content.projects.length) throw new Error('The content source has no projects; stopping.');
  await connectDB();

  // All or nothing.
  await exclusively(async (client) => {
    for (const [Model, rows] of [
      [Project, content.projects.map((p) => ({ ...p, slug: p.slug || slugify(p.title) }))],
      [Experience, content.experience],
      [SkillGroup, content.skills],
    ]) {
      if (process.argv.includes('--replace')) await Model.clear(client);
      if (await Model.count(client)) {
        console.log(`${Model.name}: already has rows, left alone (use --replace)`);
        continue;
      }
      for (const row of rows) await Model.insert(row, client);
      console.log(`${Model.name}: copied ${rows.length}`);
    }

    for (const [Model, key, column] of [
      [Message, 'messages', 'id'],
      [Admin, 'admins', 'email'],
    ]) {
      let copied = 0;
      for (const row of sources.flatMap((s) => s[key])) {
        if (await Model.findBy(column, row[column], client)) continue;
        await Model.insert(row, client);
        copied++;
      }
      console.log(`${Model.name}: copied ${copied}`);
    }
  });
} catch (err) {
  console.error('Migration failed, nothing was copied:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
