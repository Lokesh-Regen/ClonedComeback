# Handoff for collaborators

## Get the project

**Zip (latest `main`):**  
https://github.com/Lokesh-Regen/ClonedComeback/archive/refs/heads/main.zip

**Git clone:**

```bash
git clone https://github.com/Lokesh-Regen/ClonedComeback.git
cd ClonedComeback
npm install
```

## Local env (not in the repo)

Copy your own Supabase (and optional Cloudflare) secrets into `.env`. See existing keys in Lovable/Cursor project settings or ask the owner. Minimum for local dev without cloud multiplayer DB:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

For server multiplayer auction on Workers, also set `SUPABASE_SERVICE_ROLE_KEY` in the deploy environment (never commit it).

Without `SUPABASE_SERVICE_ROLE_KEY`, the app uses the **local multiplayer store** (good for Auction XI on one machine).

## Run & deploy

```bash
npm run dev          # http://localhost:8080
npm run build
npm run deploy:cloudflare   # needs Wrangler login + secrets on Cloudflare
```

Live deploy (owner): https://cloned-comeback.pymngkkh76.workers.dev

## Send changes back

1. Zip your folder (exclude `node_modules`) or push a branch to GitHub and share the branch/PR link.
2. Or run `npm run deploy:cloudflare` on your Cloudflare account for a preview URL.