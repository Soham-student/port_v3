# Soham Dengale — Portfolio

A portfolio site built to match your design, as a full-stack app:

- **React (Vite)** front end — hero, work, stack, experience, about, contact, footer, a **case-study page for every project** (`/work/:slug`), smooth scrolling and page/scroll animations, plus a mobile layout.
- **Express + Supabase (Postgres)** API — projects, experience and skills are stored in the database; the contact form saves messages.
- **Admin panel at `/admin`** — sign in to read messages and add, edit and delete projects, experience and skills. No code changes needed to update the site.

```
├─ src/               React app (Vite)
│  ├─ components/     page sections
│  ├─ pages/          portfolio, case study, admin
│  ├─ content.js      hero / about / footer copy and social links
│  └─ data/seedData.js  starter projects, skills, experience
├─ public/            images, served from /
├─ server/src/        Express API (config, models, routes, middleware, utils)
└─ api/index.js       Vercel serverless entry
```

## Run it

You need Node 20+ and a free [Supabase](https://supabase.com) project. Copy its connection string (dashboard → **Connect** → **Transaction pooler**) into `DATABASE_URL`. To work offline, use a local Postgres with `docker compose up -d` instead.

```bash
npm install
cp .env.example .env   # then fill it in
npm run dev            # site + API on http://localhost:3000
```

Without a database, the site shows the sample content from `src/data/seedData.js`; the contact form and admin panel need the database. On first start the server creates the tables (`server/src/config/schema.sql`) and your admin account, and fills empty tables with the sample content. Sign in at <http://localhost:3000/admin>.

`npm run format` tidies the code, `npm run build` creates `dist/`.

## Things to personalise

| What | Where |
| --- | --- |
| GitHub / LinkedIn links, availability line | `src/content.js` (`site`) |
| Hero text, about text, contact copy | `src/content.js` |
| Projects and their case studies (summary, role, tags, year, cover image, Overview / Challenge / Approach, links) | Admin → Projects |
| Overall UI size (fonts, buttons, spacing) | `src/styles.css` → `html { font-size: clamp(13px, 0.8vw, 15.4px) }` (desktop). Lower the numbers to shrink everything, raise them to enlarge. |
| Skills columns | Admin → Skills |
| Experience entries | Admin → Experience |

- Clicking a project in the Work list opens its case study at `/work/<slug>`. The slug is made from the title unless you set one. The cover is generated artwork unless you add a **Cover image**: upload one (up to 4 MB, kept in Supabase Storage) or paste a link. **Live site** and **Source code** links appear on the case-study page when set.
- **Sample content:** the six projects (apart from Orbit's text, which comes from your screenshot) and the experience entries are placeholders. Replace them in the admin panel with your real work.
- Smooth scrolling uses Lenis. It switches off automatically for visitors who prefer reduced motion and on the admin pages.
- Reset the content to the starter data with `npm run seed:reset`. Any run of the seed script (`npm run seed`) also sets the admin password to the current `ADMIN_PASSWORD`, which is how you change it.

## Deploy

**Vercel:** push to GitHub; `vercel.json` handles the build and API. **Any Node host:** `npm run build`, then `npm start`.

Set `NODE_ENV=production`, `DATABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and the `SMTP_*` / `CONTACT_TO` values from `.env.example`.

### Image storage

Set `SUPABASE_SECRET_KEY`, then run `npm run migrate:images` once. It creates the public `images` bucket and moves project covers from `public/` into it.

### Moving from MongoDB

With the old `MONGODB_URI` still in `.env` and `DATABASE_URL` set:

```bash
npm i --no-save mongodb
npm run migrate:mongo
```

It only reads from MongoDB. The options are described at the top of `server/src/migrate-from-mongo.js`.

## API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/projects`, `/api/experience`, `/api/skills` | – | Public content |
| GET | `/api/projects/:slug` | – | One project (case study) |
| GET | `/api/activity` | – | GitHub and LeetCode heatmap data |
| POST | `/api/contact` | – | Contact form (rate-limited: 5 per hour per IP) |
| POST | `/api/auth/login` | – | Returns a 12-hour JWT |
| GET | `/api/auth/me` | token | Check session |
| POST / PUT / DELETE | `/api/admin/{projects,experience,skills}[/:id]` | token | Manage content |
| POST | `/api/admin/images` | token | Upload an image, returns its URL |
| GET / PATCH / DELETE | `/api/admin/messages[/:id]` | token | Inbox |

## Security notes

- Passwords are hashed with bcrypt; login is rate-limited (10 failed attempts per 15 minutes) and doesn't reveal whether an email exists.
- Every table has row level security on with no policies, so Supabase's public Data API can't read or change anything; only this server can. Keep `DATABASE_URL` secret.
- All input is validated server-side (zod). Project links must be `http(s)://`, so a `javascript:` link can't be saved.
- The contact form has a hidden honeypot field plus rate limiting. Message text is rendered as plain text in the admin, never as HTML.
- Helmet sets security headers including a strict Content-Security-Policy.
- The admin token is kept in `localStorage`. That's fine for a personal admin panel, but it means any XSS on the site could read it, so avoid adding third-party scripts to the page.
