import { db } from '../config/db.js';

/**
 * express-rate-limit store. Counts live in the database, so every serverless instance shares
 * one limit. Each limiter needs its own prefix.
 */
export function dbStore(prefix) {
  let windowMs;
  const id = (key) => `${prefix}:${key}`;
  return {
    init(options) {
      windowMs = options.windowMs;
    },
    async increment(key) {
      // Expired rows hold visitors' IP addresses, so don't keep them around.
      await db.query('delete from rate_hits where reset_time <= now()');
      // one atomic statement: count up inside the window, otherwise start a new one
      const { rows } = await db.query(
        `insert into rate_hits as r (key, hits, reset_time)
         values ($1, 1, now() + $2 * interval '1 millisecond')
         on conflict (key) do update set
           hits = case when r.reset_time > now() then r.hits + 1 else 1 end,
           reset_time = case when r.reset_time > now() then r.reset_time else excluded.reset_time end
         returning hits, reset_time`,
        [id(key), windowMs],
      );
      return { totalHits: rows[0].hits, resetTime: rows[0].reset_time };
    },
    async decrement(key) {
      await db.query('update rate_hits set hits = hits - 1 where key = $1 and hits > 0', [id(key)]);
    },
    async resetKey(key) {
      await db.query('delete from rate_hits where key = $1', [id(key)]);
    },
  };
}
