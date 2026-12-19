# Deploy Alongside from GitHub — macOS

This guide uses the included Wrangler 4 and Node 24. One repository is sufficient; the UI and API share pricing and validation.

## 1. Prepare the project

Extract the ZIP into Downloads. Open Terminal:

```bash
cd ~/Downloads/Alongside
node -v
npm -v
git --version
npm ci
npm run typecheck
npm test
npm run build
npm run db:local
npm start
```

Open http://127.0.0.1:8787. Stop with Control+C. Node 24 is required. If missing, install Node 24 from https://nodejs.org or use a trusted version manager.

## 2. Create your public GitHub repository

Go to https://github.com/new.

- Repository name: `alongside`
- Description: `Full-stack local assistance marketplace with companion matching, booking workflows, and operations analytics.`
- Visibility: Public (so recruiters can open the source).
- Do NOT initialize a README, .gitignore or license; those are local files or decisions you can make later.

Then, in Terminal inside the extracted folder:

```bash
git init
git add .
git commit -m "Initial release of Alongside"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/alongside.git
git push -u origin main
```

Use your actual GitHub username. If Git asks for credentials, authenticate using GitHub's supported sign-in tools (e.g. `gh auth login` after installing GitHub CLI from https://cli.github.com). Do not put personal access tokens in a command URL or chat. Review the committed files for secrets before pushing. The included workflow builds and tests the code on every push or pull request.

## 3. Create database and deploy the Worker

Create/sign in to your Cloudflare account at https://dash.cloudflare.com and finish any required Workers setup. In the project folder:

```bash
npx wrangler login
npx wrangler d1 create alongside
```

Cloudflare returns your database ID. In `wrangler.jsonc`, replace ONLY the all-zero `database_id` with the returned ID. Keep the binding named DB, database name alongside and the migrations directory drizzle.

Then:

```bash
npm run db:remote
npm run deploy
```

Confirm the migration prompt after inspecting the database name. Copy the actual public HTTPS URL printed by Wrangler (normally a workers.dev hostname). Open that URL and browse the site. The first deployment will be public but sign-in remains unavailable until step 4.

## 4. Enable GitHub sign-in

Go to https://github.com/settings/developers → OAuth Apps → New OAuth App.

| Field | Value |
| --- | --- |
| Application name | Alongside |
| Homepage URL | Your exact deployed HTTPS URL |
| Authorization callback URL | Your exact deployed HTTPS URL followed by /auth/callback |

For example, if your actual Worker URL is `https://alongside.example.workers.dev`, set callback to `https://alongside.example.workers.dev/auth/callback`. Use the real URL, not this example. Keep any available callback wildcard disabled. Click Register application and create a client secret.

In Terminal:

```bash
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
openssl rand -hex 32 | npx wrangler secret put SESSION_SECRET
npx wrangler secret put ALONGSIDE_ADMIN_EMAIL
```

Enter each corresponding value when prompted. The admin email must be the verified primary email on YOUR GitHub account. Never commit OAuth credentials, API tokens or session secrets, and never share them in chat. The session secret must be at least 32 characters. Keep it stable across deployments; rotating it signs everyone out.

Open the deployed site, sign in with GitHub, navigate to My requests → Operations, and verify admin access. Use separate test accounts to submit a companion application and customer request; screen the test provider, approve it and test dispatch. Clear test records before real operations. No real user records from the original hosted site have been included.

## 5. Push production configuration

The D1 database ID is an identifier rather than a password, and the Worker still needs authorized access to the account. Commit just the configuration:

```bash
git add wrangler.jsonc
git commit -m "Configure Cloudflare D1 database"
git push
```

## 6. Optional: deploy from GitHub Actions

A manual production workflow is included so you do not have to deploy after every code change.

1. Create a narrowly scoped Cloudflare **account API token** for your account with Workers Scripts: Edit and D1: Edit (plus any permissions Cloudflare's Workers deploy template requires); use the Edit Cloudflare Workers template as a starting point. Do not use the global API key. See https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/.
2. Find your Cloudflare account ID in the account dashboard.
3. Go to your repository → Settings → Secrets and variables → Actions → New repository secret. Set:
   - `CLOUDFLARE_API_TOKEN` — your scoped token
   - `CLOUDFLARE_ACCOUNT_ID` — the Cloudflare account ID
4. Go to Actions → Deploy Alongside → Run workflow → main → Run workflow.
5. Inspect the workflow logs and verify the same public URL. The workflow runs checks, applies unapplied migrations and uploads the build. App secrets remain in Cloudflare and are not stored in the repo.

Protection: configure access and approval rules for the GitHub production environment if collaborating. Do not expose deployment tokens on pull-request workflows.

## 7. Routine updates

```bash
npm run typecheck
npm test
npm run build
git add .
git commit -m "Improve marketplace"
git push
```

Then run the Deploy Alongside workflow, or run `npm run db:remote && npm run deploy` locally if you changed the database.

## Troubleshooting

- **Cannot find Node or unsupported engine:** install/use Node 24 and run `npm ci`.
- **D1 unavailable or no such table:** confirm DB binding and database ID, then run the migrations for the correct local or remote database.
- **OAuth 503:** all three auth secrets must be configured. Check the client ID and secret privately.
- **Callback mismatch:** use the exact origin and /auth/callback registered in the GitHub OAuth app. For local development, register a separate OAuth app and use .dev.vars.
- **Operations menu missing:** set the admin secret to your primary verified GitHub email and sign out/in.
- **Not eligible for a match:** approve a matching companion and make sure service tier, area, language, gender preference and availability agree.

## Resume links

Once your repository and new deployment are live, use both:

- GitHub: https://github.com/YOUR_USERNAME/alongside
- Live demo: the exact Worker URL from Wrangler

Example resume project title: **Alongside — Companion Booking & Operations Marketplace**

Describe only implemented and tested capabilities: React/TypeScript interface, D1 persistence, secure OAuth identity, deterministic matching, booking state transitions, and CI/CD. Do not claim payment processing, a production user base or ML accuracy.
