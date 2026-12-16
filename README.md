# Portfolio Backend & Routing

Backend, routing, data layer, public API, integrations, SEO, security, and private admin for Shridhar Raikar (Apex). Zero CSS and zero UI libraries — every page route renders bare, semantic HTML with `data-*` attributes and `pf-*` class hooks backed by decoupled data-access modules in `src/lib/data/`.

## Stack

- **Framework**: Next.js 15 App Router (TypeScript strict)
- **Database**: PostgreSQL + Drizzle ORM (`drizzle-orm`, `drizzle-kit`, `pg`)
- **Validation**: Zod on every boundary + boot-time env validation (`src/instrumentation.ts`)
- **Email**: Resend (contact forwarding + link downtime alerts)
- **Spam Protection**: Honeypot + Cloudflare Turnstile + sliding-window rate limiting
- **Testing & CI**: Vitest + GitHub Actions (`.github/workflows/ci.yml`)
- **Package Manager**: `pnpm`

## Quick Start

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy environment template and fill in values:
   ```bash
   cp .env.example .env.local
   ```
3. Run migrations and seed (safe to re-run):
   ```bash
   pnpm db:migrate
   pnpm db:seed
   ```
4. Start dev server:
   ```bash
   pnpm dev
   ```
5. Verify everything (typecheck, lint, test, build — prints `OK` or `BAD`):
   ```bash
   pnpm verify
   ```

## Environment Variables

All required variables are validated with Zod at server boot (`src/lib/env.ts`) and fail loudly if missing or malformed.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `test`, `production`) |
| `NEXT_PUBLIC_SITE_URL` | Yes | — | Canonical base URL for SEO, feeds, OG, OAuth callback, CSRF |
| `DATABASE_URL` | Yes | — | PostgreSQL connection string (`postgres://` or `postgresql://`) |
| `SESSION_SECRET` | Yes | — | HMAC key (>=32 chars) for signing admin session cookies |
| `IP_HASH_SECRET` | Yes | — | HMAC key (>=32 chars) for cookieless IP hashing |
| `CRON_SECRET` | Yes | — | Bearer secret (>=16 chars) protecting `/api/cron/*` |
| `GITHUB_WEBHOOK_SECRET` | Yes | — | HMAC-SHA256 secret (>=16 chars) for `/api/webhooks/github` |
| `GITHUB_OAUTH_CLIENT_ID` | Admin | — | GitHub OAuth app client ID |
| `GITHUB_OAUTH_CLIENT_SECRET` | Admin | — | GitHub OAuth app client secret |
| `ADMIN_GITHUB_LOGIN` | No | `apexxx01` | Single allowlisted GitHub username for `/admin` |
| `GITHUB_READONLY_TOKEN` | No | — | Read-only GitHub PAT for higher API rate limits |
| `DEVTO_USERNAME` | No | `apexdoesstuff` | dev.to handle synced to `writing` table |
| `RESEND_API_KEY` | Email | — | Resend API key for contact form & downtime alerts |
| `RESEND_FROM_EMAIL` | Email | — | Verified sender address in Resend |
| `CONTACT_RECIPIENT_EMAIL` | Email | — | Owner inbox (never exposed in API responses) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Captcha | — | Cloudflare Turnstile site key |
| `TURNSTILE_SECRET_KEY` | Captcha | — | Cloudflare Turnstile secret key |
| `UPSTASH_REDIS_REST_URL` | No | — | Optional Upstash Redis REST URL for distributed rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | No | — | Optional Upstash Redis REST token |
| `ENABLE_WEBMENTIONS` | No | `false` | Enables `POST /api/v1/webmentions` |
| `ENABLE_VIEWS_BEACON` | No | `false` | Enables `POST /api/v1/views` |
| `ENABLE_ETAG_API` | No | `false` | Enables weak `ETag` + `304 Not Modified` on `/api/v1/*` |
| `ENABLE_LLMS_TXT` | No | `false` | Enables `/llms.txt` generated from live DB data |

## Deploy on Vercel

1. Provision a PostgreSQL database (Neon, Supabase, or Vercel Postgres).
2. Import this repo in Vercel (or run `vercel` from the repo root).
3. Add all required environment variables in Vercel Project Settings (Production & Preview).
4. Set GitHub OAuth callback URL to `<NEXT_PUBLIC_SITE_URL>/api/auth/github/callback`.
5. Configure a GitHub push webhook pointing to `<NEXT_PUBLIC_SITE_URL>/api/webhooks/github` with `GITHUB_WEBHOOK_SECRET` and content type `application/json`.
6. Run `pnpm db:migrate && pnpm db:seed` against your production `DATABASE_URL`.
7. Vercel automatically registers the cron jobs defined in `vercel.json` and sends `Authorization: Bearer <CRON_SECRET>`.

## Routes & API Map

### Proof-of-Routes Pages (Unstyled Semantic HTML)
- `/` — Home (profile, featured projects, recent writing, link health summary)
- `/projects` — Full project index (supports Next.js `draftMode` preview)
- `/projects/[slug]` — Project detail (301 via `project_slug_history`, 410 Gone, 404 Not Found)
- `/writing` — Synced dev.to posts
- `/writing/[slug]` — Post detail with sanitized markdown
- `/about` — Profile, social links, active vanity redirects
- `/contact` — Bare semantic HTML contact form wired to `POST /api/contact`
- `/admin` — Private GitHub OAuth admin dashboard (`apexxx01` only)

### Redirects, Feeds & Discovery
- `/go/[slug]` — Tracked cookieless redirect to project `liveUrl` (HMAC-hashed IP, rate limited)
- `/github`, `/hf`, `/kaggle`, `/devto`, `/resume`, `/r/[slug]` — DB-backed vanity redirects (`redirects` table)
- `/sitemap.xml`, `/robots.txt`, `/feed.xml` (RSS 2.0), `/feed.json` (JSON Feed 1.1)
- `/api/og` — Minimal placeholder dynamic OG image generator (`?title=&subtitle=&type=`)
- `/api/gone` — True HTTP `410 Gone` semantic HTML responder

### Public API (`/api/v1/*`)
- `GET /api/v1/projects` — Filter (`tag`, `status`, `featured`, `hackathon`), sort (`sortOrder`, `title`, `startedAt`, `shippedAt`, `stars`), order (`asc`, `desc`), paginate (`page`, `limit`)
- `GET /api/v1/projects/[slug]` — Single project (with 301 / 410 / 404)
- `GET /api/v1/profile` — Profile record
- `GET /api/v1/writing` — Synced writing (`tag`, `page`, `limit`)
- `GET /api/v1/status` — Aggregated link health summary
- `GET /api/v1/openapi.json` — OpenAPI 3.1.0 specification
- `GET /api/health` — Live DB health probe
- `POST /api/contact` — Contact submission (Zod, honeypot, Turnstile, rate limit, Resend)

### Admin & Auth API (`/api/auth/*`, `/api/admin/*`)
- `GET /api/auth/github`, `GET /api/auth/github/callback`, `POST /api/auth/logout`, `GET /api/auth/session`
- `GET/POST /api/admin/projects`, `GET/PATCH/DELETE /api/admin/projects/[id]`, `POST /api/admin/projects/reorder`
- `GET/PATCH /api/admin/profile`
- `GET/POST /api/admin/redirects`, `PATCH/DELETE /api/admin/redirects/[id]`
- `GET /api/admin/messages`, `PATCH/DELETE /api/admin/messages/[id]`
- `GET /api/admin/audit`
- `GET /api/admin/export`, `POST /api/admin/import`
- `POST /api/admin/preview` — Toggle Next.js `draftMode()`
- `POST /api/admin/revalidate` — Targeted tag/path revalidation

### Cron Jobs & Webhooks
- `GET/POST /api/cron/link-check` (`*/30 * * * *`) — Checks every `liveUrl` (90s cold start timeout for `*.onrender.com`, retries before marking down, emails on 2 consecutive failures)
- `GET/POST /api/cron/sync-github` (`0 */6 * * *`) — Syncs stars, last push, languages, topics with ETag caching and rate-limit degradation
- `GET/POST /api/cron/sync-devto` (`0 */6 * * *`) — Syncs posts from dev.to for `apexdoesstuff`
- `POST /api/webhooks/github` — HMAC-SHA256 verified push webhook for targeted project revalidation

### Feature-Flagged Extras (Off by Default)
- `ENABLE_LLMS_TXT=true` → `GET /llms.txt` generated dynamically from DB profile, projects, writing, and API links
- `ENABLE_VIEWS_BEACON=true` → `POST /api/v1/views` cookieless, hashed-IP, rate-limited page-view beacon
- `ENABLE_WEBMENTIONS=true` → `POST /api/v1/webmentions` IndieWeb webmention receiver
- `ENABLE_ETAG_API=true` → Weak `ETag` + `304 Not Modified` on `/api/v1/*` JSON responses
