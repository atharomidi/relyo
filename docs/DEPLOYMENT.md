# Deployment Checklist

Relyo deploys as a Next.js app on Vercel, backed by Supabase Auth and Postgres. Use Cloudflare for a custom domain if you want a branded URL.

## 1. Push to GitHub

```bash
gh auth login
git add .
git commit -m "Launch Relyo MVP"
gh repo create relyo --public --source=. --remote=origin --push
```

Or create the repo in the GitHub UI, then:

```bash
git remote add origin https://github.com/<your-username>/relyo.git
git push -u origin main
```

Never commit `.env.local` or Supabase service role keys.

## 2. Create Supabase (required for real auth)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/20260322000000_initial_schema.sql`.
3. In **Project Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` `public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (server only)
4. In **Authentication → URL Configuration**:
   - Site URL: your Vercel URL first, then your custom domain later
   - Redirect URLs:
     - `https://<your-vercel-app>.vercel.app/auth/callback`
     - `https://<your-vercel-app>.vercel.app/**`
     - `https://yourdomain.com/auth/callback`
     - `https://yourdomain.com/**`
5. Enable Email provider. Optionally enable Google OAuth.
6. For public launch, turn **off** `NEXT_PUBLIC_DEMO_MODE` (or leave it unset).

Do not run `supabase/seed/seed.sql` in production unless you intentionally want demo rows.

## 3. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the `relyo` GitHub repo.
2. Framework: Next.js (auto-detected).
3. Add environment variables:

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | from Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | from Supabase |
| `NEXT_PUBLIC_SITE_URL` | `https://<project>.vercel.app` first, then your domain |
| `NEXT_PUBLIC_DEMO_MODE` | leave empty / `false` for production |

4. Deploy. You get a public URL like `https://relyo.vercel.app` immediately (free).

CLI alternative after `npm i -g vercel`:

```bash
vercel login
vercel
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add NEXT_PUBLIC_SITE_URL
vercel --prod
```

## 4. Optional: custom domain with Cloudflare

You do **not** need a custom domain to go public. Vercel gives you a free `*.vercel.app` URL.

If you want something like `relyo.app` or `getrelyo.com`:

1. Buy the domain in Cloudflare Registrar (or transfer later).
2. In Vercel → Project → **Settings → Domains** → add `yourdomain.com` and `www.yourdomain.com`.
3. In Cloudflare DNS for that domain, add the records Vercel shows (usually):
   - `A` / `CNAME` for apex and `www` pointing to Vercel
4. Keep Cloudflare proxy as **DNS only** (grey cloud) while verifying, or follow Vercel’s Cloudflare guide if using the orange cloud.
5. Update:
   - Vercel `NEXT_PUBLIC_SITE_URL` → `https://yourdomain.com`
   - Supabase Site URL + redirect URLs to the custom domain
6. Redeploy Vercel so the new site URL is picked up.

## 5. Post-deploy checks

- Landing page loads
- Sign up / login works
- Auth callback returns to the app
- Onboarding creates a commitment
- Dashboard loads real data
- Check-in, review, insights, settings work
- Account export / delete paths are reachable

## Recommended order

1. GitHub push  
2. Supabase project + migration  
3. Vercel deploy with env vars → public `*.vercel.app` URL  
4. Buy Cloudflare domain only after the app works on Vercel  
5. Attach domain + update Supabase/Vercel URLs  
