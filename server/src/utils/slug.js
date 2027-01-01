import { db } from '../config/db.js';

export const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project';

/** Returns `base`, or base-2, base-3... so it never collides with another project. */
export async function uniqueSlug(base, excludeId = null) {
  let slug = base;
  let n = 2;
  const clash = async () =>
    (
      await db.query('select 1 from projects where slug = $1 and id is distinct from $2::uuid', [
        slug,
        excludeId,
      ])
    ).rowCount > 0;
  while (await clash()) slug = `${base.slice(0, 55)}-${n++}`;
  return slug;
}
