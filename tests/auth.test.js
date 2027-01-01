const crypto = require("crypto");
const sha = s => crypto.createHash("sha256").update(String(s), "utf8").digest("hex");
process.env.OWNER_PORTAL_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
process.env.OWNER_PORTAL_USER_HASH = sha("testowner_local_only");
process.env.OWNER_PORTAL_PASS_HASH = sha("testpass_local_only");
process.env.BINANCE_API_KEY = "dummy_test_key";
process.env.BINANCE_API_SECRET = "dummy_test_secret";
let lastUrl, lastOpts;
global.fetch = async (u, o) => { lastUrl = u; lastOpts = o; return { ok: true, status: 200, text: async () => JSON.stringify({ balances: [] }) }; };

const path = require("path");
const portal = require(path.join(__dirname, "..", "api", "owner-portal.js"));
const binance = require(path.join(__dirname, "..", "api", "binance-spot.js"));
function call(handler, method, query, headers = {}, bodyObj = null) {
  return new Promise(resolve => {
    const res = {
      _headers: {}, _status: 200,
      setHeader(k, v) { this._headers[k.toLowerCase()] = v; },
      set statusCode(v) { this._status = v; },
      get statusCode() { return this._status; },
      end(d) { let body = d; try { body = JSON.parse(d); } catch (e) {} resolve({ status: this._status, headers: this._headers, body }); }
    };
    let req;
    if (bodyObj) {
      const payload = new URLSearchParams(bodyObj).toString();
      req = { method, query, headers: Object.assign({ "content-length": String(payload.length), "sec-fetch-site": "same-origin", host: "alpha-x-trader-s.vercel.app" }, headers),
        on(ev, fn) { if (ev === "data") setTimeout(() => fn(Buffer.from(payload)), 0); if (ev === "end") setTimeout(fn, 5); } };
    } else req = { method, query, headers: Object.assign({ host: "alpha-x-trader-s.vercel.app" }, headers), socket: {} };
    handler(req, res);
  });
}
(async () => {
  const page = await call(portal, "GET", {}, {});
  console.log("[PORTAL] GET:", page.status, "| login form present:", page.body.includes('name="username"'));
  if (page.status !== 200 || !page.body.includes('name="username"')) throw new Error("Login page failed");

  const bad = await call(portal, "POST", {}, {}, { action: "login", username: "wrong", password: "wrong" });
  console.log("[PORTAL] wrong credentials:", bad.status);
  if (bad.status !== 401) throw new Error("Wrong credentials accepted");

  const login = await call(portal, "POST", {}, {}, { action: "login", username: "testowner_local_only", password: "testpass_local_only" });
  const setCookie = login.headers["set-cookie"] || "";
  const cookie = (setCookie.match(/alpha_owner_session=([^;]+)/) || [])[1] || "";
  console.log("[PORTAL] valid login:", login.status, "| HttpOnly+Secure+SameSite cookie:", /HttpOnly/.test(setCookie) && /Secure/.test(setCookie) && /SameSite=Lax/.test(setCookie));
  if (login.status !== 303 || !cookie) throw new Error("Owner login failed");
  const authedPage = await call(portal, "GET", {}, { cookie: "alpha_owner_session=" + cookie });
  console.log("[PORTAL] admin page with session:", authedPage.status, "| contains admin UI:", authedPage.body.includes("data-admin-nav"));
  if (!authedPage.body.includes("data-admin-nav")) throw new Error("Session did not grant admin page");

  const anon = await call(binance, "GET", { action: "account" });
  console.log("[BINANCE] anonymous:", anon.status, anon.body);
  if (anon.status !== 401) throw new Error("Anonymous Binance access allowed");

  const tok = await call(binance, "GET", { action: "account" }, { "x-binance-token": "anything" });
  console.log("[BINANCE] token header only:", tok.status);
  if (tok.status !== 401) throw new Error("Token-only Binance access allowed");

  const ok = await call(binance, "GET", { action: "account" }, { cookie: "alpha_owner_session=" + cookie });
  console.log("[BINANCE] owner session:", ok.status, "| spot:", ok.body.spot, "| readOnly:", ok.body.readOnly, "| GET:", lastOpts.method, "| spot host:", new URL(lastUrl).host);
  if (ok.status !== 200 || !ok.body.readOnly || lastOpts.method !== "GET" || new URL(lastUrl).host !== "api.binance.com") throw new Error("Owner Binance request failed");

  const hmac = crypto.createHmac("sha256", "dummy_test_secret").update(new URL(lastUrl).searchParams && [...new URL(lastUrl).searchParams].filter(([k]) => k !== "signature").map(([k, v]) => k + "=" + v).join("&")).digest("hex");
  console.log("[BINANCE] HMAC signature valid:", hmac === new URL(lastUrl).searchParams.get("signature"));
  if (hmac !== new URL(lastUrl).searchParams.get("signature")) throw new Error("Bad signature");

  const post = await call(binance, "POST", { action: "listenKey" }, { cookie: "alpha_owner_session=" + cookie });
  console.log("[BINANCE] POST rejected:", post.status, post.body);
  if (post.status !== 405) throw new Error("POST action allowed");

  const writeAction = await call(binance, "GET", { action: "orderNew", symbol: "BTCUSDT" }, { cookie: "alpha_owner_session=" + cookie });
  console.log("[BINANCE] unknown/write action:", writeAction.status, writeAction.body.error);
  if (writeAction.status !== 400) throw new Error("Unknown action allowed");

  const xsite = await call(binance, "GET", { action: "account" }, { cookie: "alpha_owner_session=" + cookie, origin: "https://evil.example" });
  console.log("[BINANCE] cross-origin blocked:", xsite.status);
  if (xsite.status !== 403) throw new Error("Cross-origin allowed");

  const health = require(path.join(__dirname, "..", "api", "health.js"));
  const pubHealth = await call(health, "GET", {});
  const ownHealth = await call(health, "GET", { probe: "binance" }, { cookie: "alpha_owner_session=" + cookie });
  console.log("[HEALTH] public:", JSON.stringify(pubHealth.body), "| owner keys configured:", ownHealth.body.checks && ownHealth.body.checks.binanceKeysConfigured);
  if (pubHealth.status !== 200 || pubHealth.body.checks || !ownHealth.body.checks || ownHealth.body.checks.ownerEnvConfigured !== true) throw new Error("Health endpoint failed");
  if (JSON.stringify(ownHealth.body).includes(process.env.BINANCE_API_SECRET)) throw new Error("Health leaked a secret");

  console.log("ALL_AUTH_TESTS_PASSED");
  process.exit(0);
})().catch(e => { console.error("AUTH TEST FAILED:", e.message); process.exit(1); });
