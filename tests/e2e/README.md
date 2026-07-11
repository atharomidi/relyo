# Playwright E2E Tests

The e2e suite starts the app with `npm run dev` and runs against `http://localhost:3000`.

Run the public-page checks:

```sh
npm run test:e2e
```

`landing.spec.ts` and `auth-pages.spec.ts` do not require a logged-in user. They should run in CI as long as the app can boot.

Authenticated coverage is optional because it needs a configured Supabase project and a seed user:

```sh
E2E_EMAIL="seed@example.com" E2E_PASSWORD="password" npm run test:e2e
```

Recommended seed user setup:

- Create a Supabase auth user matching `E2E_EMAIL` and `E2E_PASSWORD`.
- Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are available to the dev server.
- Either leave onboarding incomplete to exercise the onboarding screen, or complete onboarding with at least one profile row so the suite can visit dashboard, commitments, review, insights, and experiments.
- Keep seed data small and disposable. The default authenticated test avoids submitting forms so it can run repeatedly.
