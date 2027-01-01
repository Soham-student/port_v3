import { db } from '../config/db.js';

const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isId = (id) => typeof id === 'string' && UUID.test(id);

/**
 * Small query helper for one table. Column names come only from the lists below, never from a
 * request; values are always bound parameters. Pass a client as `on` to join a transaction.
 */
function table(name, columns) {
  const all = ['id', ...columns, 'createdAt', 'updatedAt'];
  const fields = all.map((c) => `"${snake(c)}" as "${c}"`).join(', ');
  const given = (data) => all.filter((c) => data[c] !== undefined);
  const first = async (on, sql, params) => (await on.query(sql, params)).rows[0] ?? null;

  return {
    name,
    list: async (orderBy = '"order", created_at', on = db) =>
      (await on.query(`select ${fields} from ${name} order by ${orderBy}`)).rows,
    count: async (on = db) => (await first(on, `select count(*)::int as n from ${name}`)).n,
    findBy: (column, value, on = db) =>
      first(on, `select ${fields} from ${name} where "${snake(column)}" = $1`, [value]),
    insert: (data, on = db) => {
      const cols = given(data);
      return first(
        on,
        `insert into ${name} (${cols.map((c) => `"${snake(c)}"`).join(', ')})
         values (${cols.map((_, i) => `$${i + 1}`).join(', ')}) returning ${fields}`,
        cols.map((c) => data[c]),
      );
    },
    update: (id, data, on = db) => {
      const cols = given(data);
      const set = cols.map((c, i) => `"${snake(c)}" = $${i + 2}`);
      return first(
        on,
        `update ${name} set ${[...set, 'updated_at = now()'].join(', ')}
         where id = $1 returning ${fields}`,
        [id, ...cols.map((c) => data[c])],
      );
    },
    remove: async (id, on = db) =>
      (await on.query(`delete from ${name} where id = $1`, [id])).rowCount > 0,
    clear: (on = db) => on.query(`delete from ${name}`),
  };
}

export const Project = table('projects', [
  'title',
  'slug',
  'description',
  'role',
  'tags',
  'year',
  'featured',
  'image',
  'overview',
  'challenge',
  'approach',
  'url',
  'repo',
  'order',
]);
export const Experience = table('experience', ['period', 'title', 'org', 'description', 'order']);
export const SkillGroup = table('skill_groups', ['title', 'items', 'order']);
export const Message = table('messages', ['name', 'email', 'message', 'read']);
export const Admin = table('admins', ['email', 'passwordHash']);
