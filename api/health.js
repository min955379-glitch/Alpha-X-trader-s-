/* Alpha-X-trader-s — health and readiness endpoint.
   Public: { ok, ts } only. Owner session unlocks config booleans and an
   optional Binance region probe (?probe=binance). No secret values ever
   leave the server. */
"use strict";
var crypto = require("crypto");
var SESSION_KEY = String(process.env.OWNER_PORTAL_SESSION_SECRET || "");
var COOKIE = "alpha_owner_session";
function safeEq(a, b) {
  var ba = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function validOwnerSession(req) {
  if (!SESSION_KEY) return false;
  var raw = String((req.headers && req.headers.cookie) || "").split(";");
  var val = "";
  for (var i = 0; i < raw.length; i++) {
    var p = raw[i].trim();
    if (p.indexOf(COOKIE + "=") === 0) { val = decodeURIComponent(p.slice(COOKIE.length + 1)); break; }
  }
  var dot = val.lastIndexOf(".");
  if (dot < 1) return false;
  var exp = Number(val.slice(0, dot));
  if (!isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  return safeEq(val.slice(dot + 1), crypto.createHmac("sha256", SESSION_KEY).update("owner:" + exp).digest("hex"));
}
async function ping(url) {
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 5000);
  try {
    var r = await fetch(url, { method: "GET", signal: ctrl.signal, headers: { Accept: "application/json" } });
    return { http: r.status, ok: r.ok };
  } catch (e) {
    return { ok: false, error: String(e && e.message ? e.message : "unreachable").slice(0, 120) };
  } finally { clearTimeout(timer); }
}
module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  var out = { ok: true, ts: Date.now() };
  if (validOwnerSession(req)) {
    out.checks = {
      region: process.env.VERCEL_REGION || "local",
      ownerEnvConfigured: !!(SESSION_KEY && process.env.OWNER_PORTAL_USER_HASH && process.env.OWNER_PORTAL_PASS_HASH),
      binanceKeysConfigured: !!(process.env.BINANCE_API_KEY && process.env.BINANCE_API_SECRET)
    };
    if (String((req.query || {}).probe || "") === "binance") {
      var spot = await ping("https://api.binance.com/api/v3/ping");
      var pub = await ping("https://data-api.binance.vision/api/v3/ping");
      out.binanceProbe = { spotApi: spot, publicDataApi: pub, spotBlocked: !spot.ok };
    }
  }
  res.statusCode = 200;
  res.end(JSON.stringify(out));
};
