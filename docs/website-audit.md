# MZAZI TECH INC — Website Audit & Redesign Plan

**Repository:** `mzazi89/web` (public) · cloned to `web/` · `main` @ `7568bc7` ("fix(type): remove the second :root that was overriding the font")
**Live site:** https://mzazi.shop → 200 (served at `https://www.mzazi.shop/`)
**Audit date:** 2026-12-17
**Status:** Phase 1 (audit) + Phase 2 (design plan) complete. **No files in the repository have been modified yet.** Branch `main` is untouched and the working tree is clean.

---

## 0. Baseline verification

| Check | Result |
|---|---|
| Clone & install | 414 tracked files, `npm install` → 248 packages, exit 0 |
| Production build (baseline) | `npm run build` → **exit 0**, Next.js 14.2.35, 57 static pages generated, 173 route entries compiled, no warnings |
| Live site | `/`, `/products`, `/vps`, `/api`, `/robots.txt`, `/sitemap.xml` all 200 |
| Live health | `GET /api/health` → `{status:true, service:"MZAZI API"}` |
| Live legacy endpoint | `GET /api/payment/verify` (no ref) → 400 (route is live) |
| Tests | **None** (no test runner, no test files) |
| Scripts | only `dev`, `build`, `start` — no `lint`, no `typecheck`, no `test` |
| Middleware | none (auth is enforced per page/route) |
| Security headers (live) | HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy present; **no CSP** |

**Stack (actual):** Next.js 14.2 App Router (`app/`, mostly `.js`, one `.ts`) · React 18.3.1 · Tailwind CSS 3.4.17 + a 5,248-line `app/globals.css` · Neon Postgres over HTTP (`@neondatabase/serverless`) · `jsonwebtoken` + `bcryptjs` · `web-push` · `yt-search` / `@distube/ytdl-core` · PWA manifest + service worker · Android WebView shell via Capacitor-style native project in `android/`.

**Scale:** 47 page routes · 118 API route files (plus a catch-all registry dispatcher) · 44 components · ~60 lib modules · 173 routes total.

---

## 1. What the platform is

MZAZI TECH INC is a Kenyan technology company (founder & CEO Dominic Mokua Kerubo, Nairobi) running a full product website with a shared Neon database across three codebases:

```
web (this repo)   → public site + customer dashboard @ mzazi.shop
admin (separate)  → admin panel @ admin.mzazi.shop
quartz/baileys    → WhatsApp bots (QUARTZ XD / MZAZI XMD) + Telegram front
                      └── all share the same Neon Postgres schema
```

It is simultaneously:

1. **A hosting company** — Pterodactyl panel hosting (wallet-paid, provisioned via Pterodactyl Application API) and VPS sales (`vps_packages` / `vps_instances`, paid via Paystack or wallet).
2. **A WhatsApp automation service** — pair a number from the site, the running bot (QUARTZ XD or MZAZI XMD) picks up a `bot_control` row and returns a pairing code; manage devices and buy plans (KES 100/150/200/250 per 30 days).
3. **An API marketplace** — 118 routes + DB-driven endpoint registry (`endpoints` table, 500+ listed) behind hashed API keys, daily quotas, request logs, explorer, docs and status pages.
4. **A wallet/ledger product** — KES balance funded by Paystack (card, M-PESA, Airtel, Till), direct Safaricom Daraja STK push, IntaSend checkout, vouchers, withdrawals via Daraja B2C, receipts and statements; used to buy panels, VPS, bot plans, bot files.
5. **A community & extras suite** — `/community` messenger (DMs/groups over `com_*` tables), support chat widget, inquiries, testimonials with reactions/comments, referrals, notifications/Web Push, cron notification job, plus side products: `/cars` (FOTON showroom), `/ludo`, `/data` (Safaricom Dynamic Offers), `/temp-number`, `/temp-mail`, `/download-center` (music), `/devices`, `/account`, Android APK distribution + in-app update check.

Each of these is a real, working feature — **none should be removed by the redesign**.

---

## 2. Route inventory (47 pages)

### Marketing / public
| Route | Notes |
|---|---|
| `/` | Home — hero, ownership strip, services, products, pricing, testimonials, CTA |
| `/about` | Founder story, values, timeline, **unsupported stats** (see §8) |
| `/company` | Company & ownership, FAQ JSON-LD (good for SEO/AEO) |
| `/contact` | WhatsApp/email channels + inquiry form (client component, no metadata) |
| `/help` | FAQ + support form (`/api/inquiries`) — client component |
| `/testimonials` | Public reviews with reactions/comments — client component |
| `/terms`, `/privacy` | Legal |
| `/download`, `/download-center` | Android install page / music download centre |
| `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest`, `/opengraph-image`, `/twitter-image` | SEO/PWA |

### Products & services
| Route | Notes |
|---|---|
| `/products` | Catalogue from `/api/catalog` (panels, VPS, bot plans, bot files, API, custom) + cart/checkout publishing panels from wallet. Client component; metadata in `products/layout.js` |
| `/vps` | VPS packages + Paystack/wallet order + credential reveal. Client component, no metadata |
| `/subscription` | WhatsApp bot plan purchase from wallet |
| `/whatsapp-bot` | Bot documentation + links to pairing routes |
| `/pair`, `/pair/quartz`, `/pair/mzazi` | Bot choice + pairing wizard (`PairingPanel.js`, 699 lines) |
| `/devices` | Connected devices + plan |
| `/api`, `/api/docs`, `/api/explorer`, `/api/status`, `/api/dashboard/*` (3 pages) | API platform, docs, explorer, status, key/usage dashboards |
| `/cars`, `/cars/[slug]` | Vehicle showroom (dynamic) |
| `/ludo` | In-browser Ludo game |
| `/data` | Safaricom data bundles (Dynamic Offers) |
| `/temp-number`, `/temp-mail` | Temporary number / disposable email tools |
| `/community` | Messenger (1,194-line page + 7 components) |

### Account
| Route | Notes |
|---|---|
| `/login`, `/signup`, `/forgot-password` | Manual auth screens |
| `/account` | Profile, avatar, security question, plan, devices summary |
| `/wallet` | 872-line client page — Paystack + Daraja + IntaSend deposit UI, receipts, statement |
| `/payments` | Payment history |
| `/payment/callback` | Legacy Paystack callback → calls `/api/payment/verify` |
| `/dashboard` | Overview (server component; KPIs, transactions, quick actions, services) |
| `/dashboard/layout.js` | Session gate + sidebar + BottomNav |
| `/dashboard/services` | Panels, VPS, devices, keys inventory |
| `/dashboard/marketplace` | Redirects/links into buying flows |
| `/dashboard/wallet` | Ledger view + receipt links (duplicates some `/wallet` UI) |
| `/dashboard/api` | API key management + usage |
| `/dashboard/referral` | Referral link + commissions |
| `/dashboard/notifications` | Notification list |
| `/dashboard/settings` | Profile/password form |

`error.js`, `not-found.js`, `layout.js` exist. Static assets in `public/` are all present — **no broken internal links or missing images found** by an automated scan of `href`s and `/images|/icons|/brand` references.

---

## 3. Data model (Neon Postgres — one database shared by 3 apps)

Three naming "universes" coexist; all must be preserved:

- **Site tables (lowercase):** `users`, `wallet`, `wallet_transactions`, `packages`, `panels`, `orders`, `payments`, `subscriptions`, `vps_packages`, `vps_instances`, `vps_orders`, `api_keys`, `api_usage`, `api_requests`, `api_settings`, `endpoints`, `endpoint_usage`, `providers`, `provider_health`, `settings`, `inquiries`, `testimonials` (+ `testimonial_reactions`, `testimonial_comments`, `comment_reactions`), `voucher_codes`, `referral_commissions`, `push_subscriptions`, `push_log`, `ludo_games`, `bot_files`, `cars*`, `withdraw_auth`.
- **Bot/Prisma tables (quoted camelCase):** `"User"` (keyed by `telegramId` = site user id), `"Subscription"`, `"WhatsAppSession"`, `"Payment"`, `"Transaction"`, `"Coupon"`, `"Log"`; plus `bot_control`, `bot_status`, `bot_config`, `bot_commands`.
- **Community tables:** `com_chats`, `com_members`, `com_messages`, `com_typing`, `com_presence`.

Schema is created via several idempotent bootstrap paths (`lib/database.js::initializeDatabase`, per-module `ensure*Schema()`, `db/migrations/001_centralize.sql`, `db-update.sql`). `initializeDatabase` is additive only — verify: **no `DROP TABLE`, `TRUNCATE` or `DELETE FROM` anywhere in `lib/database.js`**. `full-sync.sql` (1.5 MB, 1,011 statements) seeds bot commands only and is not run by the website.

**Key relationships & money invariants**
- Wallet ledger `wallet_transactions` is the source of truth; deposits are credited **only** by `creditWalletOnce()` — one atomic CTE guarded by `status IN ('pending','processing')`, computing any stamped bonus, updating balance, then triggering referral qualification and push notification.
- Pterodactyl panels are bound to a user via `panels.user_id`; credentials (`ptero_username`, `ptero_password`, `ptero_email`) are stored server-side and revealed only after password re-verification (`/api/panel/credentials`).
- VPS instances (`vps_instances`) are pre-stocked stock claimed atomically on payment; fulfillment re-verifies the Paystack amount server-side.
- Bot plans live in `"Subscription"` and are what the Telegram/WhatsApp bots read for device limits.
- API keys are stored hashed with pepper; raw key shown once.

---

## 4. Authentication & authorization

- **Customer session:** JWT (HS256, `JWT_SECRET`, 7 days) in httpOnly `Secure` `SameSite=Lax` cookie `token`. Minted by `/api/auth/login` (bcrypt compare, 10 attempts/min per IP in-memory limiter). Logout clears the cookie only (no server-side revocation).
- **Signup:** `/api/auth/signup` — bcrypt cost 12, requires firstname/lastname/email/password (≥6) + security question/answer; creates wallet + referral code; **runs DDL (`CREATE/ALTER TABLE`) inline on every call**; **no rate limit**; **does not issue a session** (user must log in).
- **Password recovery:** security question (`/api/auth/forgot` returns the question for a given email → account enumeration) and answer (`/api/auth/recover`, bcrypt compare). **No rate limit on either** — the main auth weakness.
- **Dashboard RBAC:** `app/dashboard/layout.js` calls `getViewer()`; every dashboard page re-queries using `viewer.id`, and every query is scoped by it (strong pattern). `getViewer()` rejects users whose `status` is suspended/banned/disabled/deleted.
- **API authorization:** routes either use `requireUser()` (`lib/api/web-auth.js`, verifies cookie + loads user row) or decode JWT manually; ownership is enforced in SQL with `AND user_id = ${viewer.id}`. This is generally consistent and well done.
- **API marketplace auth:** `lib/api/auth.js` — API key from `?apikey=`, `Authorization: Bearer`, or `x-api-key`; hashed lookup; checks key status, user status, expiry; then atomic daily quota upsert (`lib/api/rate-limit.js`).
- **Admin:** admin panel is a separate repo. `lib/api/web-auth.js::requireAdmin` exists here but is unused; `lib/authSecret.js` holds hardened admin-secret handling for code shared with admin.

---

## 5. Payments & integrations — current state

| Integration | Files | Assessment |
|---|---|---|
| **Paystack — wallet deposits** | `lib/paystack.js`, `lib/wallet.js`, `app/api/wallet/deposit`, `verify`, `status`, `app/api/webhooks/paystack` | **Solid.** Webhook HMAC-SHA512 over raw body with timing-safe compare; single idempotent credit pipeline; verifies reference, currency, amount against the DB row; card flow = hosted checkout redirect; mobile money via Charge API (`mpesa`, `atl`, `mptill`). |
| **Safaricom Daraja — STK deposits** | `lib/mpesa.js`, `lib/mpesaSettle.js`, `app/api/wallet/deposit/mpesa`, `app/api/mpesa/callback` | **Solid.** Row created before STK push; callback looks up by `CheckoutRequestID`, compares amount, idempotent credit; optional callback secret; status reconciliation via query. |
| **Daraja B2C withdrawals** | `lib/withdrawals.js`, `lib/mpesa.js`, `app/api/wallet/withdraw`, `app/api/mpesa/b2c/*` | **Solid.** Atomic conditional debit, one-pending-withdrawal unique index, password confirmation with lockout, refund paths, callback idempotency. |
| **IntaSend** | `lib/intasend.js`, `app/api/wallet/deposit/intasend`, `app/api/webhooks/intasend` | **Solid.** Challenge compared with `timingSafeEqual`, fails closed if unset, then re-queries IntaSend API for invoice state + amount before crediting. |
| **Paystack — VPS orders** | `lib/vps.js`, `app/api/vps/order`, `status`, `verify`, webhook | **Solid.** Server-side price from DB, stock lock, amount re-check on fulfillment, wallet path debits atomically and refunds on stock failure. |
| **Paystack — legacy panel purchase** | `app/api/payment/initialize`, `app/api/payment/verify`, `app/payment/callback` | **Broken / insecure legacy path — see §7 (High).** Not referenced by any current UI except the callback page; superseded by `/api/panel/create`. |
| **Pterodactyl** | `lib/ptero.js`, `app/api/panel/create`, `add`, `list`, `credentials`, `nests`, `eggs`, `app/api/packages` | Real Application API integration (`ptla_` key) with credential precedence admin Panels → settings/api_settings → env; finds a free allocation; fetches egg variables; cleans up created user on server failure. **Wallet deduction is not atomic** (`UPDATE wallet SET balance = balance - x` without `WHERE balance >= x`) and occurs *after* server creation. |
| **WhatsApp pairing / bots** | `lib/bots.js`, `lib/pairApi.js`, `app/api/pair/*`, `app/pair/**`, `components/PairingPanel.js`, `app/api/bot-command` | Real queue protocol: POST writes `bot_control` row; bot polls, calls WhatsApp, writes pairing code; site polls status. Bot selection reads live `settings.bot_profiles` / `xmd_bot_profiles` + heartbeat `bot_status` (5-min window). Plan purchase debits wallet atomically with refund on failure. |
| **API marketplace** | `lib/api/*`, `lib/providers/*`, `app/api/[...slug]` | Registry-driven dispatcher: registry lookup → param validation → key auth → rate limit → cache → provider call with fallback chain → normalise → log → usage. Providers: DavidCyril, DrexApp, keyless, MyAPI, Pollinations, social, ytdl. |
| **Community / chat** | `lib/community.js`, `app/community/page.js`, `components/community/*`, `app/api/community/**` | Polling messenger with membership-scoped queries, read receipts as high-water marks, typing TTL, presence, invites, reports, reactions, soft deletes. All routes derive the caller from the cookie. |
| **Support chat widget** | `components/ChatWidget.js`, `app/api/chat/messages` | Optimistic thread to admin inbox, polled at 2.5 s while open. |
| **Notifications / Web Push** | `lib/push.js`, `app/api/notifications/*`, `public/sw.js`, `app/api/cron/notifications`, `components/EnableNotifications.js` | VAPID keys in DB/env, subscriptions in `push_subscriptions`, idempotent `push_log` for the daily cron (plan/panel expiry, announcements). |
| **Android WebView shell** | `android/`, `.github/workflows/android-debug.yml`, `app/mzazitech.apk/route.js`, `public/app-version.json` | Workflow builds a debug APK, updates version JSON; site serves APK and the app checks for updates. Keep intact. |
| **PWA / SEO** | `app/manifest.js`, `public/sw.js`, `app/sitemap.js`, `app/robots.js`, JSON-LD in `layout.js` and `company/page.js` | PWA manifest + SW; sitemap lists 21 routes; Organization/Person/AboutPage JSON-LD with founder ownership (valuable — preserve). |

---

## 6. Current design & UI audit

### What exists
- A single global stylesheet `app/globals.css` (5,248 lines) written as "Design System v3 (Midnight Blue)" — **tokens + components + v1/v2/v3 overrides + homepage styles + dashboard + marketplace + community + Christmas season layer** all in one file. It declares `--brand` **9 times** across `:root`, `[data-theme='dark']`, `@media (prefers-color-scheme: dark)`, a second "v3" block at line 2460 (which redefines the palette again), light override and Christmas palettes. 97 `@media` queries, 52 `@keyframes`, 10 `!important`.
- Light and dark themes driven by `data-theme` on `<html>`; dark background `#04060D`, surfaces are translucent with `--glass-blur: 18px`.
- `components/ui/*` barrel (Button, Card, Badge, Modal, Inputs, Icons, Feedback, Skeleton, Toast, ThemeToggle…) — good primitives used by newer pages.
- Fonts: Roboto + IBM Plex Mono self-hosted via `next/font`.

### Problems observed
1. **The site reads as several different products.** 18 of 47 pages use the `AppBackground` wrapper + `components/ui`; older pages (`about`, `api`, `contact`, `testimonials`, `cars`, `ludo`, `temp-*`, `data`, `download-center`) use raw Tailwind/inline styles and legacy classes (`gradient-text`, `anim-fade-up`, `eyebrow`, `headline`). Spacing, type scale and card styles visibly differ.
2. **Visual noise conflicts with the "premium corporate dark" brief:** drifting background orbs, stars, aurora gradients, 18 px glassmorphism on every surface, animated hero tagline ("live colour"), animated founder card with typed colour-cycling name, intro splash animation, and — live right now in December — **falling snow, string lights and a "Merry Christmas" ribbon over every page** (`ChristmasLayer`, `lib/season.js`, active 15 Nov–6 Jan). This directly fights "avoid excessive gradients/glow, unnecessary animations, overused glassmorphism, AI-looking".
3. **Navigation does not match the business.** Desktop primary nav is `Home · Dashboard · Devices · Community · Cars · About` + a mega "More" menu; core revenue pages (`Products`, `VPS`, `API`, `Contact`) are buried. The mobile bottom dock has **19 chips** in a horizontally scrolling rail. Requested structure: `Home · Products · Services · API · VPS/Hosting · About · Contact · Login/Dashboard`.
4. **Homepage claims are partly unverifiable:** "Uptime target 99.9%", "24/7 support", "1,269 bot commands", "525 endpoints", a fake-looking "control panel" mock with made-up rows (`5 of 10 devices`, `KES 1,250`, sparkline) and a rotating hero. The `/about` page states `500+ Active panels`, `1000+ Happy clients`, `99.9% Uptime SLA`, `24/7 Support hours` — unsupported claims the brief explicitly forbids. Real numbers that *are* backed by data: prices from DB/catalog, plan prices from `lib/pairApi.js`, API endpoint count from the `endpoints` table (`/api` page already queries it).
5. **Dashboard is already the best part** (server components, `dashboard/Parts`, scoped SQL, clear KPI grid) — keep its structure and data layer, refine visual language and navigation labels.
6. **Mobile risk areas:** 19-chip bottom rail; 872-line `/wallet` and 742-line `/products` use portals/sheets with inline styles; heavy global fixed layers (TechBackground + AppBackground + orbs + Christmas layer + BottomNav + ChatWidget) stack on small screens; multiple pages use fixed-width inline styles.
7. **SEO gaps:** 26 of 47 pages export no metadata (several are client components with no sibling `layout.js`): `/contact`, `/vps`, `/wallet`, `/devices`, `/community`, `/login`, `/signup`, `/account`, `/subscription`, `/payments`, `/help`, `/ludo`, `/data`, `/temp-*`, `/download-center`, `/whatsapp-bot`, `/forgot-password`. The sitemap lists 21 routes but omits public ones including `/vps`, `/subscription`, `/help`, `/community`, `/data`, `/cars`, `/devices`, `/download-center`. No per-page OpenGraph on most.
8. **No CSP.** No `Content-Security-Policy` header; inline styles/scripts are used widely (including `dangerouslySetInnerHTML` boot scripts and JSON-LD), so a nonce or a careful policy is needed.
9. **Root clutter:** `full-sync.sql` (1.5 MB), `db-update.sql`, `.cars-run.mjs`, `.cars-test.mjs`, `.load-price-list.mjs`, `.seed.mjs` committed at repo root.
10. **Documentation drift:** README still says "Next.js 14" with a feature table that omits VPS, community, push, withdrawal, test flows; still fine as an overview but will be refreshed lightly.

---

## 7. Security findings (prioritized)

### High
1. **Legacy payment route `/api/payment/verify` is insecure and still live.**
   - `app/api/payment/initialize/route.js` accepts `amount` and `packageName` **from the client**, stores an order and initializes Paystack for that amount.
   - `app/api/payment/verify/route.js` is **unauthenticated**; for any reference Paystack reports successful it marks the matching `orders` row completed, **overwrites `pterodactyl_credentials` with freshly random fake credentials**, inserts into `payments`, and credits a referral commission — without checking caller identity, order ownership, or that the amount matches any package price.
   - It also never provisions anything on Pterodactyl, so any buyer who reaches the old `/payment/callback` page receives non-working credentials.
   - Current storefront uses `/api/panel/create` instead; the legacy pair is effectively dead weight. **Recommendation: disable both routes (410) or require session + ownership + server-side price lookup + real provisioning, and redirect `/payment/callback` to the wallet flow.** Do not delete data: existing `orders`/`payments` rows stay untouched.
2. **Password recovery can be brute-forced.** `/api/auth/recover` and `/api/auth/forgot` have no rate limit or lockout, and `/api/auth/forgot` confirms whether an email exists and returns its security question (account enumeration). Answers are bcrypt-hashed but often low-entropy. Also `/api/auth/signup` has no rate limit. → add shared IP/account rate limiting (DB-backed, since Vercel instances don't share memory) on login, signup, forgot, recover, and security-question checks.

### Medium
3. **Wallet races in panel provisioning.** `/api/panel/create` and `/api/panel/add` read the balance, create the Pterodactyl server, then `UPDATE wallet SET balance = balance - charge` with no `WHERE balance >= charge` guard. Concurrent requests can overdraw. VPS and bot-plan routes already do this atomically (`WHERE balance >= amount ... RETURNING`) — bring panel routes to the same pattern (debit must be conditional; refund/compensate on provisioning failure).
4. **Pterodactyl username collision in `/api/panel/create`.** If the requested `ptero_username` already exists on the panel (possibly another customer's), the code reuses that Pterodactyl account (`pteroUserId = match.attributes.id`) and adds the new server to it. Restrict reuse to accounts whose email matches `${username}_${userId}@panel.mzazitech.local`, otherwise reject with a clear message.
5. **Cloudflare-less in-memory rate limiter.** `lib/ip-limiter.js` is per-instance (serverless → not shared) and only applied to login and password change. Also counts by IP only. → move to a Postgres-backed counter (there is already a quota pattern in `api_usage`) for auth routes.
6. **Signup runs DDL on every request** (`ensureSchema` with `CREATE TABLE IF NOT EXISTS` / `ALTER TABLE`). Slow and requires elevated DB privileges at runtime; should be moved behind `/api/init-db` (already guarded by `INIT_DB_KEY`) or a migration script.
7. **Cron auth can be spoofed.** `app/api/cron/notifications` trusts `x-vercel-cron` header or `user-agent` containing `vercel-cron`, which any client can set. It is idempotent, so impact is triggering sends early — still, require `CRON_SECRET` bearer (or check Vercel's signed header) when secret is configured.
8. **No session revocation.** 7-day JWT stays valid after logout/password change; add `token_version`/`password_changed_at` claim check if cheap, or at least shorten lifetime / rotate on password change. (Lower priority than the above.)
9. **Daraja callback secret optional.** If `MPESA_CALLBACK_SECRET` is unset the callback is unauthenticated (guarded only by unguessable `CheckoutRequestID` + amount match). Recommend enforcing the secret when configured and documenting it.
10. **`ADMIN_JWT_SECRET`/`requireAdmin` dead code** in `lib/api/web-auth.js` — no admin routes live in this repo; harmless, but ensure `ADMIN_JWT_SECRET` is not required for web build. Leave untouched.

### Low
11. No `Content-Security-Policy`; add one compatible with Next inline scripts (nonce or hash) and `img-src data: blob:`; HSTS is already served.
12. `/api/contact` (`route.ts`) only logs submissions and always reports success — unfinished; the working contact form is `/api/inquiries`.
13. `payments` insert in the legacy verify route would throw on duplicate reference (non-idempotent) — moot once disabled.
14. No `middleware.ts`; unauthenticated users can load `/dashboard` shell (shows SignInGate — fine) but each page is dynamic. No issue found.

### Verified as sound (do not regress)
- All Paystack/IntaSend/Daraja money-in paths verify server-side with idempotent atomic credit (§5).
- `/api/vps/status` and `/api/wallet/status` enforce ownership; VPS fulfillment verifies paid amount.
- API key auth, hashing and quotas; ownership checks on API keys, panels, receipts, statements, tickets.
- Community/chat routes derive caller from cookie and scope by membership.
- `.env.example` exists in this repo and holds placeholders only; no secrets found in the working tree (grep for live keys came back clean). Live `.env` files are gitignored.

---

## 8. Duplicated / unfinished / technical debt

- **Duplicated UI surfaces:** `/wallet` (872-line client deposit+ledger) vs `/dashboard/wallet` (server ledger) vs `/payments` — three places showing overlapping payment information. Keep all routes; unify styling and cross-link clearly.
- **Two phone-navigation systems:** `BottomNav` (19-item DOCK from `lib/nav.js`) on every page *plus* the dashboard sidebar; `/dashboard` renders `BottomNav` twice (layout imports it again from root layout — it is in both `app/layout.js` and `app/dashboard/layout.js`).
- **Three design-language eras** inside `globals.css`; the later block at line 2460 re-declares the palette on top of v3 tokens.
- **Demo/mock-like content:** fake control-panel mock in hero with invented values; unsupported stats on `/about`; "1,269 commands" and "525 endpoints" hard-coded in several places instead of queried.
- **Dead/unfinished code:** `/api/contact` stub; `/api/payment/initialize` + `/verify` legacy; unused `requireAdmin`; root scratch scripts; `db-update.sql`.
- **No tests / no CI for web** (only Android workflow exists in `.github/workflows/android-debug.yml`).
- **Metadata gaps** listed in §6.7.

---

## 9. Preserve / Improve / Remove

### Preserve (no functional change)
- All 118 API routes and their contracts (except explicitly hardened legacy payment routes), the catch-all API dispatcher, registry and providers.
- All 47 page routes and their capabilities; all existing integrations: Neon, Paystack, Daraja STK + B2C, IntaSend, Pterodactyl, WhatsApp bot queue/pairing/devices/plans, API keys/docs/explorer/status, community messenger + support chat, wallet/ledger/receipts/statements/withdrawals, referrals, notifications/push/cron, Android APK endpoints & `app-version.json`, PWA manifest/SW, robots/sitemap/JSON-LD ownership data.
- Auth mechanism, cookie name (`token`), JWT payload shape (`userId`), env variable names.
- Database schema and data. **No destructive migration is needed for this redesign.**

### Improve (redesign + polish)
- A single, disciplined corporate-dark design system; new token layer overriding the legacy noise without breaking class names used by untouched pages (same "contract" approach v3 used: redefine tokens/classes, keep selectors).
- Navigation: 7-item primary nav (`Home · Products · Services · API · VPS/Hosting · About · Contact`) + auth-aware `Login` / `Dashboard`; grouped "More" for secondary tools (Community, Devices, Bots, Cars, Ludo, Data, Temp tools, Music, Help, Testimonials); mobile = compact header + drawer + slim contextual bottom bar (or a single 5-item dock), not 19 chips.
- Homepage: rebuilt as a serious corporate page — hero (single clear value proposition + 2 CTAs + factual highlights), services overview, real products with live prices, "how it works"/architecture credibility strip, API/VPS highlights, company/ownership block, one CTA band, footer.
- Dedicated `/services` page (new route — additive; map to existing offerings: managed hosting, VPS, WhatsApp automation, API platform, custom engineering) or anchor if a new page is undesired. New route is safe and matches requested nav.
- `/about`, `/company`, `/contact`, `/help`, `/testimonials`, `/vps`, `/products`, `/api` restyled to match; remove unverifiable stats (replace with verifiable facts: Nairobi-based, founder-led, what is actually sold, live price list).
- Customer dashboard: restyle shell (sidebar, header, cards) to the new system, keep server data layer and routes; improve hierarchy, empty/error/loading states, responsive tables, mobile drawer.
- Remove seasonal Christmas layer by default (keep code dormant behind `NEXT_PUBLIC_CHRISTMAS`, do not auto-activate by date; or set off) — matches brief.
- Remove intro splash, orbs, glow animations, glassmorphism as default; reduce motion.
- SEO: metadata for all public routes, complete sitemap, canonical URLs, OG images.
- Accessibility: focus states, contrast, semantic landmarks, reduced-motion, keyboard menu behaviour.
- Cleanup root scratch files (move/ignore, don't delete useful data), update README.

### Remove (only non-functional / unsafe)
- Legacy payment endpoints `/api/payment/initialize`, `/api/payment/verify` (or replace with hardened redirect) — recommend disabling; `/payment/callback` becomes a redirect page to the wallet.
- Fake hero dashboard mock; unsupported stats; auto seasonal overlay.
- `full-sync.sql` from the website repo is a bot seed artifact — leave in place unless owner approves removal (data-safety default: keep, just note it).
- No user data, no tables, no existing feature pages are deleted.

---

## 10. Phase 2 — Design plan

### 10.1 Brand & design system ("MZAZI Corporate Dark")

- **Canvas:** deep black `#070809` page background; elevated surfaces `#0E1013`, `#14171B`; hairlines `rgba(255,255,255,0.08)`; no glassmorphism on cards (solid surfaces, thin borders, restrained shadow). Light mode retained via existing theme tokens (opt-in), but dark is the default identity.
- **Accent:** electric blue `#2F6BFF` primary, hover `#4C82FF`; **cyan `#22D3EE` used only as a small highlight** (labels, live dots, chart ticks, link underline). Semantic good/bad/warn unchanged.
- **Typography:** maintain self-hosted Roboto (already loaded; fast on Kenyan mobile) with a tighter scale: H1 clamp 2.25–3.5rem / 1.08, H2 1.75–2.25, body 15–16 px / 1.65, small caps eyebrows letter-spaced. Mono = IBM Plex Mono for code, prices, keys. No gradient text, no animated headings.
- **Shape:** radii 4/6/8 px (no pill cards, no 32 px blobs); buttons squared-ish 6 px; cards flat with 1 px border, optional top hairline accent. 8-pt spacing scale.
- **Motion:** only opacity/2–4 px translate on entrance, 150–200 ms, disabled under `prefers-reduced-motion`. No drifting orbs, no snow, no splash, no colour-cycling.
- **Background:** solid `#070809` with an extremely subtle 1 px grid or radial vignette at ≤4% opacity; no animated layers.
- **Imagery:** none fabricated; diagrams drawn in CSS/SVG from real architecture (client → API → services). Icons from existing `components/ui/Icons.js` (stroke style).
- **Implementation approach (safe):** add a new `app/corporate.css` (imported after `globals.css`) that re-scopes the tokens and restyles the shared legacy classes (`.btn`, `.card`, `.tag`, `.hero`, `.section`, `.app-header`, `.site-footer`, `.dash-*`, `.mkt-*`) rather than deleting the 5,248-line file. Untouched pages inherit the new look automatically; redesigned pages use new primitives. This avoids breaking any of the 47 routes while keeping risk low. Tailwind config `brand` palette is legacy purple (#7C3AED at 600) — fix to the blue ramp to prevent stray purple.

### 10.2 Navigation
- Desktop header: logo left; `Home · Products · Services · API · VPS / Hosting · About · Contact`; right: theme toggle, `Log in` (ghost), `Dashboard` (primary when signed in it becomes account menu with wallet chip).
- "More" dropdown (or footer/secondary): Community, Devices, WhatsApp bots, Cars, Data, Ludo, Temp number, Temp mail, Music, Help, Testimonials, Legal.
- Mobile: compact header with logo + menu button; slide-over drawer with the same groups and auth actions; replace the 19-chip dock with a slim 5-slot bar on marketing pages (`Home · Products · API · VPS · Dashboard`) or no dock at all on marketing; dashboard keeps its sidebar (collapsible to drawer on mobile).
- A new `/services` page will describe the company's five service lines and link into the existing product routes.

### 10.3 Page-by-page plan
| Page | Change |
|---|---|
| `/` | Full rebuild: hero, factual stats strip (live counts from DB where possible), services grid, product/pricing preview pulled from `/api/catalog` or existing server queries, platform/API teaser, ownership & location block, CTA, footer |
| `/services` | **New** page (additive) — service lines, deliverables, how engagement works, links to products/contact |
| `/products` | Restyle to new tokens; keep `/api/catalog`, cart, checkout, `/api/panel/create` flow |
| `/vps` | Restyle; keep order/status/credential flow untouched |
| `/api` (+docs/explorer/status) | Restyle landing; keep docs/explorer functionality |
| `/whatsapp-bot`, `/pair`, `/pair/*`, `/devices`, `/subscription` | Restyle shell; keep PairingPanel logic |
| `/about`, `/company` | Restyle; replace unsupported stats with facts; keep founder/JSON-LD/ownership |
| `/contact`, `/help`, `/testimonials` | Restyle; keep form endpoints |
| `/login`, `/signup`, `/forgot-password` | Restyle `AuthShell`; keep forms/APIs |
| `/dashboard/**` | New shell + parts styling; keep server queries; improve mobile drawer, tables, status chips, empty states; fix duplicate `BottomNav` |
| `/wallet`, `/payments`, `/account` | Restyle; keep deposit/withdraw/receipt logic |
| `/community`, `/cars`, `/ludo`, `/data`, `/temp-*`, `/download-center`, `/download` | Token-level restyle + nav/footer; no logic rewrite |
| `SiteFooter` | Rebuild: 4-column corporate footer (Company, Products, Developers, Contact) with contact info, legal, ownership line |
| `ChatWidget` | Restyle floating support button; keep logic |
| Global layout | Remove auto Christmas layer & splash & orbs; keep theme boot, fonts, JSON-LD, AdSense (already configured), PWA |

### 10.4 Dashboard improvements
- Consistent page header (`eyebrow`, title, description, actions), 4 KPI cards, two-column layout on desktop, stacked cards on mobile.
- Sidebar: logo + workspace switcher feel, sections (Overview / Services / Billing / Developer / Account), active indicator, mobile off-canvas drawer.
- Tables → responsive rows/cards on mobile; empty/loading/error states via existing `Feedback` primitives.
- Keep routes, labels aligned: Overview, My services, Marketplace, Wallet, API, Referrals, Notifications, Settings.

### 10.5 Security & hygiene tasks included in implementation (non-breaking)
- Disable legacy `/api/payment/initialize` + `/api/payment/verify` (return 410 with message) and turn `/payment/callback` into a redirect to `/dashboard/wallet` (no data touched). *Flagged for explicit sign-off in the final review.*
- Add DB-backed rate limiting to `login`, `signup`, `forgot`, `recover` (reusing the `api_usage` upsert pattern in a small new helper + table created with `CREATE TABLE IF NOT EXISTS`, additive only).
- Make `/api/panel/create` and `/api/panel/add` wallet debits atomic (`WHERE balance >= charge RETURNING balance`) + refund on provisioning failure; validate that a reused Pterodactyl username belongs to the same user.
- Harden cron authorization (require `CRON_SECRET` when configured; keep Vercel header only as fallback when secret absent).
- Add CSP (script-src with hashes/nonces or `'unsafe-inline'` fallback measured during build) and keep existing HSTS/headers.
- No schema drops, no data rewrites, no env variable renames.

### 10.6 Technical execution plan
1. Create branch `redesign/corporate-dark` from `main` (never commit to `main`).
2. Foundation: add `app/corporate.css` imported after `globals.css`; update `tailwind.config.js` brand colours; adjust `layout.js` (drop seasonal/splash/orbs, new metadata, keep JSON-LD/PWA/AdSense).
3. Rebuild `lib/nav.js`, `Navbar`, `BottomNav`, `SiteFooter`, `Logo` presentation.
4. Rebuild `app/page.js` + new `app/services/page.js`.
5. Restyle shared marketing pages & auth screens; add metadata layouts for client pages.
6. Restyle dashboard shell (`Sidebar`, `dashboard/Parts`, layout) and verify every dashboard page.
7. Restyle wallets/products/vps/community pages via token overrides + targeted class updates.
8. Apply security fixes listed in §10.5.
9. Test: `npm run build`, manual route sweep on dev server (47 pages + key APIs), mobile viewport checks (320/375/768/1280), auth flow, payment route contract checks (no live charges), check no horizontal overflow.
10. Commit in logical chunks on the branch; write `mzazi-web-changes.md` review; push branch for your inspection. **No merge, no deploy without approval.**

### 10.7 Testing plan (Phase 5)
- Production build + type check (Next build already runs type check/lint).
- Route smoke test: every page returns 200/expected redirect; API 401/400 responses for unauthenticated probes.
- Auth: signup → login → dashboard → logout; recover flow (unit-level).
- Payments: static review that request/response contracts are unchanged; no live charges triggered.
- Responsive: manual layout audit at 320/375/414/768/1024/1440 — no horizontal scroll, no overlap.
- Accessibility: keyboard nav for header/drawer/dashboard sidebar, focus visible, contrast check of new tokens, reduced-motion check.
- Performance: First Load JS baseline recorded (shared 87.3 kB, homepage 120 kB) — ensure redesign does not increase it.

---

## 11. Decisions taken by default (tell me if you want otherwise)
- Keep **all** existing side-products reachable (Cars, Ludo, Temp tools, Music, Data) but demote them out of primary navigation into "More"/footer.
- Add a new `/services` page to fulfil the requested navigation (additive route; no existing route changed).
- Keep light theme as an opt-in toggle but make **dark the default** on first visit (`THEME_BOOT_SCRIPT` → dark unless explicitly light).
- Remove the automatic Christmas overlay (15 Nov–6 Jan) so the corporate look is consistent year-round.
- Disable the insecure legacy `/api/payment/*` endpoints rather than rewrite them, since the current storefront no longer uses them; existing order/payment rows stay untouched in the database.
- No database migration will be run. Only additive `CREATE TABLE IF NOT EXISTS` for the new rate-limit table, executed lazily like the existing `ensure*` helpers.
