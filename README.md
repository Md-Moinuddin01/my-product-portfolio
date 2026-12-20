# MD Moinuddin — Product & AI/ML Portfolio

Personal portfolio of **MD Moinuddin** — AI/ML Developer, Web3 Builder, 3× Hackathon Mentor, 1× Judge, and Tech Content Creator.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:8080/` in your browser. On Windows, you can also double-click `start.bat`.

## Supabase Contact Form Setup (`agbwralvlvrufhebtkzj`)

This project is pre-wired to `https://agbwralvlvrufhebtkzj.supabase.co`.

1. Open your [Supabase SQL Editor](https://supabase.com/dashboard/project/agbwralvlvrufhebtkzj/sql/new) and run [`supabase/migrations/001_contact_messages.sql`](./supabase/migrations/001_contact_messages.sql) and [`supabase/migrations/002_community_feedback.sql`](./supabase/migrations/002_community_feedback.sql) to create the `public.contact_messages` and `public.community_feedback` tables.
2. _(Optional on SSR hosts)_ Add `SUPABASE_SECRET_KEY` in your hosting platform's environment variables. Even without it, submissions work via the publishable key (`sb_publishable_kvixLhUbRj0A6z28dAXWRw__jDN-qKp`) on both SSR and static hosts.

## Host on Any Domain (Vercel, Netlify, Cloudflare, Render, Railway, VPS)

`vite.config.ts` automatically selects the right Nitro server adapter:

- **Vercel** (`VERCEL=1`, auto-set on Vercel): Import the GitHub repository in Vercel and attach any custom domain (`vercel.json` is included).
- **Netlify** (`NETLIFY=1`, auto-set on Netlify): Import the GitHub repository in Netlify (`netlify.toml` sets `publish = "dist"` and Nitro automatically outputs `.netlify/functions-internal` + `dist/`).
- **Cloudflare Workers / Pages** (default): Run `npm run build` and deploy `.output/`.
- **Render / Railway / Fly.io / Node VPS**: Build with `NITRO_PRESET=node-server npm run build` and start with `npm start` (`node .output/server/index.mjs`).
