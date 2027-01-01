# Alpha-X-trader-s-

A live **Binance USDT spot BUY scanner with a halal-screened filter** with 8 methods, an RSI heatmap, and
Confirmed / Buy forming / Watching checklists. Spot BUY signals only: in spot
you buy first and exit after profit, so there are no futures-style short
signals. Bearish setups simply show as no-buy/watching. Signals only.

> Educational tool, not financial advice. Crypto trading is risky.

## Pages

- `index.html` — main website. Opens directly, no sign-in screen.
  Views: Overview, Scanners, Method detail, Pulse, Risk, Pricing, Coin chart.
- Owner Admin Portal — public only at the obscure path
  `/saad-owner-portal-8k4m` on the same Vercel project (rewrite to
  `api/owner-portal.js`); `/admin` and `/admin.html` stay 404 and no
  admin/login link exists on the main site. Login is username +
  password only, checked server-side against SHA-256 hashes (no
  plaintext password in the repo), basic rate limiting, signed
  HttpOnly Secure SameSite=Lax session cookie (12h), logout.
  Members and pricing persist in Supabase (alpha_members +
  alpha_settings, RLS enabled, no public access) through the
  authenticated portal API using SUPABASE_URL +
  SUPABASE_SERVICE_ROLE_KEY server env vars; licence keys and
  member passwords are stored hashed, full licence shown once at
  generation. localStorage is the offline fallback only. Site
  config edits remain local + export/import JSON. User login is
  not activated on the public site yet.
  Theme 1 Sidebar Dashboard: sidebar pages Dashboard / Members /
  Add Member / Memberships-Pricing / Settings (mobile bottom nav),
  real local stats (total/active/expiring/expired), members table
  (S.No, member, plan, devices, start, expiry, licence key, status)
  with Edit / Copy / Delete on mobile and desktop. Edit changes
  username, plan, device limit (1, 2, 3 or custom any number),
  start/expiry and a clear Active/Deactivated toggle (saved as
  status_override active/paused in Supabase; quick Activate/
  Deactivate button also in the Members list, badge and dashboard
  active count update), then shows
  an updated copy message; Delete asks for confirmation first.
  Memberships/Pricing editor changes plan names, PKR prices,
  duration months, Popular/Best value labels and payment method
  names; Add plan creates an own membership plan (1-8 plans),
  Delete plan removes one (at least 1 stays), with save/reset
  defaults and plan-card preview (compact cards when 4+ plans);
  saved
  plans feed Add Member, Edit Member and copy messages. Pricing
  edits persist in Supabase; public website pricing reads its
  built-in defaults until user login activation.
  Add-user flow: username + optional member WhatsApp number
  (Pakistan 03xx normalised to 923xx, stored in Supabase
  alpha_members.whatsapp_number) + plan + device limit (1, 2, 3 or a custom
  number 1-100) with dark custom dropdowns matching the site
  background; Generate auto-creates the member password (username with spaces
  removed + 1234, e.g. Ali1234 — simple by owner rule, so the
  unique licence key AX-XXXX-XXXX-XXXX (14 alphanumeric
  characters) is the main secret) + licence
  key, start date today and expiry auto from the plan (override
  allowed), then shows a copy-paste message (public website link,
  username, password, licence key, plan, devices, start + expiry
  dates, payment method names) with a copy icon and, when a WhatsApp
  number was given, a green Send on WhatsApp button opening wa.me
  with the same full message. Members list and Edit also show the
  number and a WhatsApp button (existing members: licence shown
  masked/unchanged, full key only at generation). Copy-paste always
  works when no number is given. The admin link is never in that
  message.
- User sign-in theme + logged-in shell (Pricing replaced by Settings
  with licence time remaining/expiry and owner/developer WhatsApp)
  are built ready hidden in Blood (`blood/site_portal.blood`) and are
  NOT shown or linked on the public main site yet. Public view keeps
  pricing + owner WhatsApp sales CTA.

## Methods (Guide checklists)

V1 Scalping (1D+1H+30M), Order Block (1H+15M+4H), RSI Recovery (4H+1H),
Price Action (4H+1H), Hidden Bullish (1H, BUY only), FVG Strategy (1H),
Binance Top Gainers (24H+1H), ICT Method (4H+1H+15M).

Confirmed BUY = all checklist ticks, fired on the live forming candle
without waiting for candle close. Buy forming (ready) = one tick missing,
with an EARLY alert labelled not-confirmed. Watching = at least half ticked.
No smoothing (no Heikin Ashi): raw Binance candles only.

Where the original formula is not public (for example V1 colour), a
documented research rule is used (EMA50/long-EMA + RSI state) — see the
Guide. It is not claimed to be the reference site's secret formula.

## Data and honesty about timing

- All coins + All halal coins: full Binance USDT universe (stablecoins and
  leveraged tokens excluded) with a halal-screened filter of 167 coins
  (82 confirmed by multiple screening sources, 85 single-source/disputed,
  labelled in the site). Screening research, not a fatwa. 500-700 halal
  Binance coins do not exist on defensible evidence; see halal research.
- Public market feed uses Binance public APIs with no browser key (a key
  does not speed the public feed, and a secret in a website would be
  stolen); the owner's spot API key is optional and server-side only
  (see "Live Binance SPOT API bridge" below). One cached
  `/api/bootstrap` request (Vercel CDN, 15s + short stale window,
  ETag/304) returns all tickers, heatmap RSI for all coins, and candles for deep-scan coins (top 180 by volume + all halal + top 50 absolute movers).
  The big payload refetches only every 30 minutes while streams are
  healthy (5 minutes if streams die, never in a hidden tab); then
  one Binance SPOT public WebSocket (no key; futures/private
  streams are not used): `!miniTicker@arr` + 15m klines for deep
  coins. 30m/1h/4h candles are aggregated exactly from 15m
  (same OHLCV), aggTrade duplicate price stream removed, client
  sends queued at most 5/second, 1d price-patched every tick.
  Data use cut from about 500MB/hour to under about 90MB/hour.
  Endpoint failover `stream.binance.com:9443` -> `:443` ->
  `data-stream.binance.vision` (same public data when the first is
  geo-blocked, HTTP 451), working endpoint remembered per session,
  exponential backoff with jitter, proactive reconnect at 23.5h
  (Binance kills connections at 24h), stale watchdog, and instant
  resume when the tab/network returns. The open coin also streams
  `depth20@100ms` for a small bid/ask/spread readout. The status
  pill is honest: Live 1s only when fresh, otherwise Backup or
  Delayed with the real data age. Bell list is ranked best first
  (confirmed, checklist, method, volume, RSI, recency); the popup
  still shows the latest signal. The coin chart (1M/15M/30M/1H/4H/1D) is visibly
  live: the open coin subscribes to its selected-timeframe kline stream
  (1M fetched on demand, not in the bootstrap payload) and every tick
  redraws the forming candle, last-price line and header price.
  Chart history: opening a coin loads 1000 public candles for the
  selected timeframe; panning left lazy-loads older 1000-candle
  pages (endTime, merged/deduped, cached per coin+timeframe, view
  anchored with no jump), zoom out far with date axis, Reset
  returns to the live edge. No API key is needed for history.
- Scanner re-checks affected coins within about 75ms of a stream update,
  on the live forming candle, with a 5-second safety recheck. Cached
  bootstrap data never overwrites a live forming candle. No millisecond
  guarantee is claimed: the earliest possible signal is the first
  trade/tick that completes the checklist, then about 75ms to recheck.
  Backup sources: REST mirrors data-api.binance.vision ->
  api.binance.com -> api1..api4.binance.com and WebSocket
  stream.binance.com:9443 -> :443 -> data-stream.binance.vision,
  working endpoint remembered, automatic switch. KuCoin/Bybit
  public spot were checked and send no CORS allow-origin, so a
  browser cannot use them as backup; emergency fallback is the
  Binance mirrors plus the cached snapshot labelled stale.
- If the bootstrap API fails, the site falls back to direct Binance
  fetching. The site shows real counts and a stale-data
  warning instead of pretending.
- In-app new-signal popup. No Telegram alerts. No trade placing, no TP/SL.

## Pricing

Monthly PKR 1,499 · 3 months PKR 3,999 (Popular) · 6 months PKR 7,999.

## Contact

- Owner (sales/subscription): Ch.Saad — WhatsApp buttons across the
  site (floating button, hero, pricing plans, sidebar, topbar, footer)
  open `https://wa.me/923420300393` with a prefilled subscription
  message; plan buttons include the plan name and price.
- Developer: Muhammad Ibrahim — footer credit links to
  `https://wa.me/923485581969` with a prefilled website question.
- Payment methods: Easypaisa · JazzCash · Bank Transfer — you can pay
  through these methods, contact owner on WhatsApp for payment
  details. No payment account numbers are shown on the site; contact
  numbers appear only in the WhatsApp links.
- Contacts live in `assets/config.js` (`ownerName`, `whatsappNumber`,
  `developerName`, `developerWhatsappNumber`), generated from Blood.

## SEO

Canonical host https://alpha-x-trader-s.vercel.app/ with clean crawlable
URLs (/scanners, /methods/<method>, /market-pulse, /risk-watch, /pricing,
/coins/<symbol>) rewritten to the SPA; legacy hash routes still work and
canonicalise to the clean URL. Blood generates robots.txt, sitemap.xml,
manifest.webmanifest, favicon.svg and og-image.svg. The PNG images
(og-image.png 1200x630, icon-192/512.png, rendered from the Blood SVGs)
are base64-embedded in Blood and served as image/png by Blood-generated
functions (api/og-image.js, api/icon-192.js, api/icon-512.js) rewritten
from their /assets/*.png URLs, so the repository stays UTF-8 text only. Head includes
description/keywords, canonical, lang en-PK (no hreflang: single language version), OpenGraph,
Twitter cards and JSON-LD (WebSite, SoftwareApplication with PKR offers,
FAQPage matching the visible pricing FAQ). Admin/portal stays noindex and
is not named in robots.txt or the sitemap.

## Built with Blood

The site files are generated by Blood source in `blood/` (in the project
workspace): `blood run` writes `index.html`, `admin.html` (local only,
never pushed), `assets/styles.css`, `assets/app.js`, `assets/admin.js`
(local only, never pushed — the owner portal function embeds it),
`assets/config.js`, `api/bootstrap.js`, `api/owner-portal.js`,
`vercel.json`, `robots.txt`, `sitemap.xml`,
`manifest.webmanifest`, `assets/favicon.svg`, `assets/og-image.svg`,
`api/og-image.js`, `api/icon-192.js`, `api/icon-512.js` and
this README. Browsers only display HTML/CSS/JS —
Blood itself does not run in the browser.

## Storage policy

Source code and docs in GitHub. Heavy files (datasets, media, large outputs)
stay in Google Drive and are referenced by link, never committed.

## Run locally

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Live Binance SPOT API bridge (optional, server-side only)

`/api/binance-spot` connects the owner's real Binance **spot** account using
environment variables only — never browser code, never the repository:

- `BINANCE_API_KEY` — Binance spot API key, **"Enable Reading" only**
  (no trading, no withdrawal permission needed).
- `BINANCE_API_SECRET` — matching secret.
- `OWNER_PORTAL_SESSION_SECRET` — strong random 256-bit session signing
  secret, required by both the owner portal and this bridge; no backup
  value exists in code.
- `OWNER_PORTAL_USER_HASH` / `OWNER_PORTAL_PASS_HASH` — SHA-256 hashes of
  the existing owner username and password, moved out of code into Vercel
  environment variables without changing the credentials.

Set all five in Vercel → Project Settings → Environment Variables for
Production and Preview. Only the logged-in owner (valid
`alpha_owner_session` cookie) can call `/api/binance-spot`; token headers
are not accepted. The bridge is **read-only GET** to
`https://api.binance.com/api/v3/*` for signed account endpoints and
`https://data-api.binance.vision/api/v3/*` for public market endpoints:
`account`, `openOrders`, `order`, `myTrades`, `exchangeInfo`,
`ticker24hr`, `klines`. No buy, sell, withdraw, or POST actions exist.
HMAC-SHA256 signing happens server-side, paths/parameters are allowlisted,
and responses are `no-store, private`, rate-limited and never expose the
key, secret or signature. Functions run in `sin1` (Singapore) because
Binance blocks Vercel's default `iad1` US region (HTTP 451). See
`BINANCE_API_SETUP.md` for the step-by-step key setup guide.

## Operations, tests and backups

- `/api/health` returns `{ ok, ts }` publicly; with a valid owner session
  cookie it adds config booleans, the function region, and (with
  `?probe=binance`) a live Binance reachability probe. No secret values.
- Owner portal and Binance bridge emit one-line JSON logs with timestamp,
  event, IP, region, action and status only — never credentials or keys.
- `bash scripts/backup-supabase.sh [dir]` makes a read-only `pg_dump`
  backup using `SUPABASE_DB_URL` from the environment (never committed).
  No database changes or paid add-ons.
- CI (`.github/workflows/test.yml`) runs syntax checks, browser/signal
  freshness tests (`tests/browser.test.js`) and owner/Binance security
  tests (`tests/auth.test.js`) on every push.

## Deploy

Static site + serverless functions (`vercel.json`, output directory `.`).
Deploy only when the owner approves.
