# Working on the customer portal

- Use Node.js 24 and `npm ci` at the repository root. Node runs TypeScript directly.
- Start with `npm run preview` for a read-only tour of the real views with sample data. Keep the preview on loopback and independent of credentials and external services.
- Run `npm run check` and `npm run test:integration`. For UI changes, install Chromium with `npx playwright install chromium` and run `npm run test:browser` with `ACCOUNT_BROWSER_MODE` unset.
- Keep merchant, customer, and checkout credentials on the server. Choose them in `src/flint/auth.ts`. Preserve test-mode checks, CSRF protection, and payment retry handling.
- Keep connected tests separate. Setup changes email links for every buyer in the sandbox. Use a dedicated sandbox, preview the changes, and keep the restore snapshot. Never use live keys.
- Keep .env files, SQLite databases, setup snapshots, session data, and browser captures out of commits and logs.
