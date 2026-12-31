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
  Honest limit: users/licence keys/config edits inside are saved in
  that browser only (local storage + export/import JSON) until the
  Supabase backend phase; they do not yet control live access.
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
- Binance public API only, no API key (a key does not speed the public
  feed, and a secret in a website would be stolen): one cached
  `/api/bootstrap` request (Vercel CDN, 25s + stale-while-revalidate)
  returns all tickers, heatmap RSI for all coins, and candles for deep-scan coins (top 180 by volume + all halal); then Binance SPOT
  public WebSockets (no key; futures/private streams are not used):
  connection 1 = `!miniTicker@arr` + 15m/1h klines (565 streams),
  connection 2 = 30m/4h klines + `aggTrade` real last-trade prices
  (846 streams) — each under Binance's 1024-stream limit, client
  sends queued at most 5/second, 1d price-patched every tick.
  Endpoint failover `stream.binance.com:9443` -> `:443` ->
  `data-stream.binance.vision` (same public data when the first is
  geo-blocked, HTTP 451), working endpoint remembered per session,
  exponential backoff with jitter, proactive reconnect at 23.5h
  (Binance kills connections at 24h), stale watchdog, and instant
  resume when the tab/network returns. aggTrade moves forming
  candles sub-second between the ~1s miniTicker pushes (bursts
  coalesced per coin); the open coin also streams `depth20@100ms`
  for a small bid/ask/spread readout. The status pill is honest:
  Live tick / Live 1s / Backup / Reconnecting. The coin chart (1M/15M/30M/1H/4H/1D) is visibly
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
  bootstrap data never overwrites a live forming candle, and a fresher
  aggTrade price wins over the ~1s miniTicker price. No millisecond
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

- Owner (sales/subscription): Saad Khan — WhatsApp buttons across the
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

## Built with Blood

The site files are generated by Blood source in `blood/` (in the project
workspace): `blood run` writes `index.html`, `admin.html` (local only,
never pushed), `assets/styles.css`, `assets/app.js`, `assets/admin.js`
(local only, never pushed — the owner portal function embeds it),
`assets/config.js`, `api/bootstrap.js`, `api/owner-portal.js`,
`vercel.json` and this README. Browsers only display HTML/CSS/JS —
Blood itself does not run in the browser.

## Storage policy

Source code and docs in GitHub. Heavy files (datasets, media, large outputs)
stay in Google Drive and are referenced by link, never committed.

## Run locally

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Deploy

Static site (`vercel.json`, output directory `.`). Deploy only when the
owner approves.
