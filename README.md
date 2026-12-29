# Alpha-X Trader

A live **Binance USDT-pair scanner** with an RSI heatmap of the whole market.
Built as original code (no third-party copyrighted assets), branded for
**Alpha-X Trader**, optimised for phone and laptop.

> Educational tool, not financial advice. Crypto trading is risky.

---

## Storage & data policy

This project follows a strict split so that no heavy file ever enters GitHub
(and, by extension, the service that runs spell-checks on commits):

| What | Where | Why |
|------|-------|-----|
| Source code, configs, docs | **GitHub** (this repo) | Lightweight, diffable, version-controlled |
| Datasets, model weights, large outputs, media | **Google Drive** | Too big for Git; kept out of commit/spell-check pipeline |

### Rules
1. Commit **code** to this branch. Keep files small and text-based.
2. Put **heavy files** (> a few MB, or any type listed in `.gitignore`) in
   Google Drive. Reference them in code by their Drive link / file ID, not by a
   local copy.
3. Never `git add` anything `.gitignore` excludes — that list is the boundary.
4. If a script needs a Drive file, download it at runtime rather than vendoring it.

---

## What it does

- **Live prices** — every Binance USDT pair, streaming over WebSocket (~1s).
- **RSI heatmap** — RSI(14) for the top symbols by volume, coloured red→green.
- **Strategy scanner** — filter by Oversold / Overbought / Bullish / Bearish /
  Breakout, with search and sorting.
- **Marketing + pricing** — hero, features, and WhatsApp-driven pricing plans.

> Note: the member **login / sign-in page is intentionally omitted for now** and
> will be added later. All access copy ("we send your username, password and
> license key") is already wired into the pricing section.

## Tech

- Pure static site: HTML + CSS + vanilla JS. **No build step, no backend.**
- **No API key required.** Market data comes from Binance's free public REST +
  WebSocket API (`api.binance.com`). Nothing is sent to any server we control.

## Project layout

```
index.html          # landing + live scanner
assets/
  config.js         # ← EDIT THIS: brand, WhatsApp, pricing, about, contact
  styles.css        # theme (colours live in :root for easy swapping)
  app.js            # Binance integration, RSI, heatmap, scanner
vercel.json         # static deploy config
```

## Run locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

> A local server is recommended so the WebSocket connection behaves like
> production. Some browsers restrict `file://` features.

## Deploy (Vercel)

This repo is already connected to Vercel. Push to the branch and Vercel deploys
it as a static site automatically — no build command, `outputDirectory` is `.`.

## Fill in your details

Owner details live in **`assets/config.js`** and are intentionally empty until
the owner provides them. Blank fields are hidden on the site:

- `ownerName`, `whatsappNumber`, `whatsappName`, `contactName`, `aboutUs`.
  WhatsApp buttons appear automatically once `whatsappNumber` is set.

## Feature switches (parked features)

`features` in `assets/config.js` controls parked sections. Everything is kept
in the code; nothing is deleted:

- `pricing` — pricing / get-access section (off).
- `login` — sign-in, license key and "one key, one user" copy (off; not built yet).
- `whatsappButtons` is not a switch: buttons follow `whatsappNumber`.

Parked items are not visible to visitors until the owner turns them on.
Sign-in, licence keys, purchase flow and an admin portal are planned next.

The colours are defined as CSS variables at the top of `assets/styles.css`.

## Notes / limitations

- RSI is computed client-side from 1h klines for the top `scanner.topN`
  symbols (by 24h volume). Adjust in `config.js`.
- If `api.binance.com` is geo-blocked in your region, the app auto-falls back
  to `data-api.binance.vision`. You can change endpoints in `config.js`.
- This is a scanner/educational tool, not a trading bot and not financial advice.
