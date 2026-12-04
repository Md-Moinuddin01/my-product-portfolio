# MD Moinuddin — Product & AI/ML Portfolio

Personal portfolio of **MD Moinuddin** — AI/ML Developer, Web3 Builder, 3× Hackathon Mentor, 1× Judge, and Tech Content Creator.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:8080/` in your browser. On Windows, you can also double-click `start.bat`.

## Host on Any Domain (Vercel, Netlify, Cloudflare, Node)

`vite.config.ts` automatically selects the right Nitro server adapter based on environment variables:

- **Vercel** (`VERCEL=1`, auto-set on Vercel): Import the GitHub repository in Vercel and attach any custom domain (`vercel.json` is included).
- **Netlify** (`NETLIFY=1`, auto-set on Netlify): Import the GitHub repository in Netlify (`netlify.toml` is included).
- **Cloudflare Workers / Pages** (default): Run `npm run build` and deploy `.output/`.
- **Node.js / VPS / Custom Docker**: Build with `NITRO_PRESET=node-server npm run build` and run `node .output/server/index.mjs`.

## Environment Variables (Optional for Contact Form)

Copy `.env.example` to `.env` if configuring your own Supabase instance:

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
