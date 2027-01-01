# Alpha X Traders — adding the Binance spot API keys

Hand this guide to another agent. **Never paste any secret value into chat, code, or the repository.**

## Exact names and target

- **Vercel project:** `alpha-x-trader-s` (production domain `alpha-x-trader-s.vercel.app`)
- **Environment variable names (exact):**
  - `BINANCE_API_KEY`
  - `BINANCE_API_SECRET`
- **Environments:** tick **Production** and **Preview**
- **Binance key permissions:** **"Enable Reading" ONLY**. Do **not** enable Enable Trading, Enable Margin, Enable Futures, or Enable Withdrawals. Spot only.
- **Server region:** `sin1` (Singapore) — already set in `vercel.json`. Reason: Binance blocks Vercel's default US region `iad1` (HTTP 451 on `api.binance.com`), while `sin1` is a free single region on Hobby. Do not change back to `iad1`.
- **GeoIP caveat:** some cloud providers' Singapore outbound IPs are misclassified as US by Binance and still get 451. Always run the `/api/health?probe=binance` check below. If `spotBlocked` is `true`, change `"regions": ["sin1"]` in `vercel.json` to `["bom1"]` (Mumbai) or `["dub1"]` (Dublin), commit, push to this branch, and re-run the probe. This stays free on Hobby.

## Click-by-click in Vercel

1. Sign in to https://vercel.com and open project **`alpha-x-trader-s`**.
2. Click **Settings** in the top menu.
3. Click **Environment Variables** in the left sidebar.
4. Click **Add New** (or **Add Environment Variable**).
5. Set **Key** = `BINANCE_API_KEY`, **Value** = the Binance API key string.
6. Tick both **Production** and **Preview**. Leave **Development** unticked unless needed.
7. Click **Save**.
8. Repeat steps 4–7 for **Key** = `BINANCE_API_SECRET`, **Value** = the Binance API secret string.
9. Click **Deployments** in the top menu.
10. Find the newest deployment for branch `arena/a1b246d4-alpha-x-trader-s` (or redeploy the production deployment) and click **⋯** → **Redeploy**. Do **not** redeploy production until the site owner approves.
11. Wait until the deployment shows **Ready**.

## How to test (no secrets shown)

Only the **logged-in owner** can call the Binance bridge; it uses the same `alpha_owner_session` cookie as the owner portal (`/saad-owner-portal-8k4m`).

1. Open the preview deployment URL given by the owner and sign in at `/saad-owner-portal-8k4m` with the owner credentials.
2. Call `/api/health?probe=binance` while logged in. Expected:
   - `checks.region`: `"sin1"`
   - `checks.binanceKeysConfigured`: `true`
   - `binanceProbe.spotApi.ok`: `true` (HTTP 200 from `api.binance.com/api/v3/ping`)
   - `binanceProbe.publicDataApi.ok`: `true`
   - If `binanceProbe.spotBlocked` is `true`, Binance is blocking the function region — do not proceed; report it.
3. Call `/api/binance-spot?action=account` while logged in. Expected: HTTP `200`, JSON with `"ok": true`, `"spot": true`, `"readOnly": true`, and `data.balances`.
4. Call `/api/binance-spot?action=myTrades&symbol=BTCUSDT&limit=5` — expected `200` with trade list.
5. Call `/api/binance-spot?action=exchangeInfo&symbol=BTCUSDT` — expected `200`.
6. Negative checks:
   - Same URL in an incognito window (no owner cookie) → HTTP `401` `{"ok":false,"error":"Owner login required"}`.
   - `POST /api/binance-spot?action=listenKey` → HTTP `405` (read-only GET only).
   - `/api/binance-spot?action=orderNew&symbol=BTCUSDT` → HTTP `400` (no trading actions exist).
7. Check Vercel → **Functions** → select `api/binance-spot` → **Logs**: entries like `binance_ok` with `action` and `region`, never keys or signatures.

## Notes

- Never modify `api/binance-spot.js` to add POST, order placement, or withdrawals.
- Public market data and trading signals on the website use Binance's public REST/WebSocket feed and do **not** require these keys.
- The keys are used only by the server-side function `/api/binance-spot`; they are never sent to the browser.
