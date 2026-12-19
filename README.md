# Alongside

**A full-stack marketplace for local shopping, errands and in-person assistance in Delhi NCR.**

Alongside connects customers seeking help with screened independent companions through a concierge-led booking workflow. This portable edition retains the original marketplace design and functionality while replacing platform-managed authentication with independent GitHub OAuth.

## What it does

- Customers can select a service, duration, location, language and optional male/female/no-preference companion filter.
- Transparent fixed-package estimates and rules-based companion scoring.
- Companion applications, manual screening/approval, profile preferences and availability.
- Request dispatch → companion acceptance → customer confirmation → check-in → completion.
- Private booking conversations, completion-only reviews and support tickets.
- Administrator dashboard with request management, provider screening and operational summaries.
- Persistent light, dark and system appearance, accessible controls and reduced-motion preference.

## Architecture

| Layer | Technology |
| --- | --- |
| Front end | React, TypeScript, Vite, CSS |
| API | Cloudflare Worker, TypeScript |
| Database | Cloudflare D1 (SQLite), Drizzle schema and SQL migrations |
| Identity | GitHub OAuth, verified primary email, signed HTTP-only cookies |
| Delivery | GitHub Actions CI and manual Cloudflare deployment |

```text
Browser → Cloudflare Worker
          ├─ Static React build (dist/client)
          ├─ /auth/* → GitHub OAuth + signed sessions
          └─ /api/marketplace → D1 → booking/companion/support records
```

## Repository map

```text
app/
  main.tsx                       React bootstrap
  page.tsx                       Product workflow and operations console
  marketplace-home.tsx          Public discovery and booking entry
  appearance.tsx                Appearance settings
  globals.css                   Design system and animations
  api/marketplace/route.ts       Marketplace API and authorizations
worker/
  index.ts                      HTTP router and assets
  oauth.ts                      GitHub OAuth with state and PKCE
lib/
  marketplace.ts                Pricing, validation and matching
  session.ts                    HMAC session validation
db/schema.ts                     Drizzle data definitions
drizzle/                         Four ordered database migrations
tests/                           OAuth and API lifecycle smoke tests
.github/workflows/               CI and deployment workflows
wrangler.jsonc                   Cloudflare Worker + D1 binding
```

## Get started locally

You need Node.js 24 and npm. From this folder:

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run db:local
npm start
```

Open **http://127.0.0.1:8787**. The local database begins empty: there are no seeded fake providers. You can explore the public interface without configuring authentication.

For local sign-in, register a separate GitHub OAuth app with callback `http://127.0.0.1:8787/auth/callback`. Copy `.dev.vars.example` to `.dev.vars`, set the ID, secret, your verified email and a randomly generated session secret (`openssl rand -hex 32`), then restart Wrangler. Never commit `.dev.vars`. Rebuild and restart when changing source.

## Deploy

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for complete instructions for GitHub, Cloudflare and OAuth. GitHub stores source; Cloudflare hosts the API, frontend and durable database. GitHub Pages cannot run this server.

## Verification

`npm test` runs isolated, in-memory database and mocked external OAuth checks. Tests cover invalid sessions, expiry, tampering, redirects, authorization, spoofed identity headers, mismatched gender, request overlap, dispatch, lifecycle, messages, reviews and support. A real OAuth login requires your own OAuth client and hosting configuration.

## Current boundaries

This is an operational marketplace **pilot**, not a fully commercial service. The matching and planning helper use deterministic rules, not an LLM or trained ML model. Estimates are not payments. Real deployment starts with an empty D1 database and new GitHub identities; existing hosted user data is intentionally not exported. Approve genuine providers only after screening. Before commercial launch, establish payment/refund handling, incident-response and support procedures, privacy/legal review, abuse controls, monitoring, broader consumer authentication and provider onboarding. Do not claim actual sales, customers or ML metrics without evidence.
