import { site } from '../../../src/content.js';

const username = (url) => url.split('/').filter(Boolean).pop();
const request = (url, options) =>
  fetch(url, { ...options, signal: AbortSignal.timeout(6000) }).then((r) => {
    if (!r.ok) throw new Error(`${url} answered ${r.status}`);
    return r.json();
  });

async function github() {
  const data = await request(
    `https://github-contributions-api.jogruber.de/v4/${username(site.github)}?y=last`,
  );
  return data.contributions.map(({ date, count, level }) => ({ date, count, level }));
}

async function leetcode() {
  const { data } = await request('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({
      query: 'query($u:String!){matchedUser(username:$u){submissionCalendar}}',
      variables: { u: username(site.leetcode) },
    }),
  });
  // { "<unix seconds at 00:00 UTC>": submissions }, active days only
  return JSON.parse(data.matchedUser.submissionCalendar);
}

/** The range GitHub returns: from the Sunday on or before a year ago, up to today. */
function lastYear() {
  const today = Math.floor(Date.now() / 86400000);
  let day = today - 364;
  day -= new Date(day * 86400000).getUTCDay();
  return Array.from({ length: today - day + 1 }, (_, i) =>
    new Date((day + i) * 86400000).toISOString().slice(0, 10),
  );
}

const toDays = (calendar, dates) =>
  dates.map((date) => {
    const count = calendar[Date.parse(date) / 1000] || 0;
    return { date, count, level: Math.min(4, Math.ceil(count / 3)) };
  });

/** Last year of daily activity. A source that fails is null, so the other still shows. */
export async function getActivity() {
  const [gh, lc] = await Promise.allSettled([github(), leetcode()]);
  for (const r of [gh, lc])
    if (r.status === 'rejected') console.warn('Activity:', r.reason.message);
  // Same dates for both, so the two heatmaps start and end in the same columns.
  const dates = gh.value?.map((d) => d.date) ?? lastYear();
  return { github: gh.value ?? null, leetcode: lc.value ? toDays(lc.value, dates) : null };
}
