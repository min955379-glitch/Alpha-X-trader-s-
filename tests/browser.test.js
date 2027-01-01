const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const config = fs.readFileSync(path.join(ROOT, "assets/config.js"), "utf8");
const app = fs.readFileSync(path.join(ROOT, "assets/app.js"), "utf8");

const bases = ["BTC","ETH","ADA","ALGO","APT","ARB","ATOM","AVAX","BAT","BCH","BNB","CELO","CKB","DASH","DOT","EGLD","ETC","FIL","FLOW","GRT","HBAR","ICP","LINK","LTC","NEAR","OP","SOL","SUI","TRX","UNI","XLM","XRP"];
const now = Date.now();
const tickers = bases.map((b, i) => [b + "USDT", 100 + i, (i % 2 ? 1 : -1) * (0.5 + i * 0.1), 100, 105, 95, 5e7 - i * 1e6]);
const heat = bases.map((b, i) => [b + "USDT", 20 + i * 1.7, 19 + i * 1.7]);
const bootstrap = { v: 2, ts: now, count: tickers.length, halalCount: tickers.length, halalTotal: 167, deepCount: 0, tickers, heat, candles: {}, missing: 0 };

const errors = [];
const dom = new JSDOM(html, { url: "https://alpha-x-trader-s.vercel.app/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
w.HTMLCanvasElement.prototype.getContext = () => null;
w.fetch = async (url) => {
  if (String(url).includes("/api/bootstrap")) return { ok: true, status: 200, headers: { get: () => null }, json: async () => bootstrap };
  return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
};
w.WebSocket = class { constructor() { this.readyState = 0; } addEventListener() {} close() {} send() {} };
w.addEventListener("error", e => errors.push("window.error: " + (e.message || e.error)));
w.addEventListener("unhandledrejection", e => errors.push("unhandledrejection: " + e.reason));
const origErr = w.console.error;
w.console.error = (...a) => { errors.push("console.error: " + a.map(String).join(" ")); origErr.apply(w.console, a); };
w.eval(config);
w.eval(app);

const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await wait(300);
  const tiles = () => w.document.querySelectorAll(".heat .tile").length;
  const btn = w.document.getElementById("heat-show-all");
  const before = tiles();
  const btnText = btn ? btn.textContent : "(missing)";
  console.log("[OVERVIEW] default tiles:", before, "| button:", JSON.stringify(btnText));
  if (before !== 10) throw new Error("Expected 10 tiles by default, got " + before);
  if (!btn || !btnText.startsWith("Show all " + tickers.length + " coins")) throw new Error("Show all button missing or changed");
  btn.click();
  await wait(50);
  const after = tiles();
  console.log("[OVERVIEW] after Show all click:", after, "| button present:", !!w.document.getElementById("heat-show-all"));
  if (after !== tickers.length) throw new Error("Expected " + tickers.length + " tiles after Show all, got " + after);
  if (w.document.getElementById("heat-show-all")) throw new Error("Show all button should disappear when all coins are shown");

  // Zone/scope buttons reset Show all like before
  w.eval(`window.__alphaState.heatShowAll = true;`);
  const zoneBtn = w.document.querySelector("[data-zone]");
  zoneBtn.click(); await wait(50);
  console.log("[OVERVIEW] tiles after zone click (resets Show all):", tiles(), "| zone:", zoneBtn.getAttribute("data-zone"));
  if (tiles() > 10) throw new Error("Zone click should reset to 10 tiles");

  // Restore all zones (zone chips remain unchanged features)
  w.__alphaState.heatZone = "all";
  w.dispatchEvent(new w.Event("hashchange"));
  await wait(50);
  console.log("[OVERVIEW] after restoring all zones:", tiles(), "| show-all:", !!w.document.getElementById("heat-show-all"));
  if (tiles() !== 10) throw new Error("Restoring all zones should show 10 tiles");

  // Mobile viewport
  Object.defineProperty(w, "innerWidth", { value: 390, configurable: true });
  w.dispatchEvent(new w.Event("resize"));
  await wait(50);
  const mobBtn = w.document.getElementById("heat-show-all");
  console.log("[MOBILE] width:", w.innerWidth, "| tiles:", tiles(), "| show-all:", mobBtn ? mobBtn.textContent : "(missing)");
  if (tiles() !== 10 || !mobBtn) throw new Error("Mobile view failed 10-coin + button check");
  mobBtn.click(); await wait(50);
  console.log("[MOBILE] after Show all click:", tiles());
  if (tiles() !== tickers.length) throw new Error("Mobile Show all failed");

  // Signal freshness
  const L = w.__alphaLive;
  const oldTs = now - 24 * 3600 * 1000;
  L.notifySignal("BTCUSDT", "BUY", "V1 Scalping", 100, "confirmed", oldTs, false);
  const staleCount = w.__alphaState.notifications.length;
  console.log("[FRESHNESS] stale notifySignal(fresh=false) -> notifications:", staleCount);
  if (staleCount !== 0) throw new Error("Stale signal was notified");

  const stale = { side: "BUY", fresh: false, setupAt: oldTs, checks: [{ label: "a", ok: true, detail: "" }], summary: "old" };
  L.maybeSignal({ id: "v1", name: "V1 Scalping" }, "ETHUSDT", stale, "confirmed", "", 100, now, true);
  console.log("[FRESHNESS] stale maybeSignal -> signals:", w.__alphaState.signals.length, "notifications:", w.__alphaState.notifications.length);
  if (w.__alphaState.signals.length !== 0 || w.__alphaState.notifications.length !== 0) throw new Error("Stale result entered signals/notifications");

  L.maybeSignal({ id: "v1", name: "V1 Scalping" }, "ADAUSDT", { side: "BUY", fresh: true, setupAt: now, checks: [{ ok: true }] }, "confirmed", "", 100, now, false);
  console.log("[FRESHNESS] first-observation baseline (firstFresh=false) -> notifications:", w.__alphaState.notifications.length);
  if (w.__alphaState.notifications.length !== 0) throw new Error("Old setup first observation was notified");

  L.maybeSignal({ id: "v1", name: "V1 Scalping" }, "ALGOUSDT", { side: "BUY", fresh: true, setupAt: now, checks: [{ ok: true }] }, "confirmed", "", 100, now, true);
  console.log("[FRESHNESS] genuinely new setup (firstFresh=true) -> notifications:", w.__alphaState.notifications.length, "fresh:", w.__alphaState.notifications[0].fresh);
  if (w.__alphaState.notifications.length !== 1 || w.__alphaState.notifications[0].fresh !== true) throw new Error("Genuine fresh setup failed to notify");

  w.localStorage.setItem("alphaNotificationsV1", JSON.stringify([{ id: 999, key: "old", sym: "BTCUSDT", side: "BUY", kind: "confirmed", method: "V1 Scalping", price: 100, time: oldTs, setupAt: oldTs, fresh: true, read: false }]));
  L.loadNotifications();
  const loaded = w.__alphaState.notifications.find(n => n.id === 999);
  console.log("[FRESHNESS] reloaded old notification read flag:", loaded && loaded.read, "| bell unread:", w.document.getElementById("bell-badge").textContent);
  if (!loaded || loaded.read !== true) throw new Error("Old persisted notification resurrected as unread");

  console.log("[ERRORS] browser errors:", errors.length, errors.slice(0, 5));
  if (errors.length) throw new Error("Browser errors detected");
  console.log("ALL_BROWSER_TESTS_PASSED");
  process.exit(0);
})().catch(e => { console.error("TEST FAILED:", e.message); process.exit(1); });
