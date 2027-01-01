/* Alpha-X-trader-s — secure Binance SPOT API bridge (Blood-generated stack).
   Reads BINANCE_API_KEY / BINANCE_API_SECRET only from server environment
   variables (never from the browser, never from the repository).
   Spot only: https://api.binance.com/api/v3/* — futures endpoints are
   unreachable from this handler. Read-only by design (no order placement).
   Protected by the owner portal session cookie OR BINANCE_API_ACCESS_TOKEN.
   No UI changes: available as a secure backend for live spot account data. */
"use strict";
var crypto = require("crypto");
var SPOT_BASE = "https://api.binance.com";
var KEY = String(process.env.BINANCE_API_KEY || "").trim();
var SECRET = String(process.env.BINANCE_API_SECRET || "").trim();
var ACCESS_TOKEN = String(process.env.BINANCE_API_ACCESS_TOKEN || "").trim();
var PASS_HASH = process.env.OWNER_PORTAL_PASS_HASH || "d31720a1b818bf80b159c34c2c3f573d540a6d504d6b28208de30ecc0ffdd883";
var SESSION_KEY = process.env.OWNER_PORTAL_SESSION_SECRET || ("alpha-x-owner-v1:" + PASS_HASH + ":eccd644185aefb89ba19dac5391e140b863017fbd9162359bf5705943e583400");
var COOKIE = "alpha_owner_session";

function safeEq(a, b) {
  var ba = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function signSession(exp) {
  return crypto.createHmac("sha256", SESSION_KEY).update("owner:" + exp).digest("hex");
}
function validOwnerSession(req) {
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
  return safeEq(val.slice(dot + 1), signSession(exp));
}
function authorized(req) {
  if (ACCESS_TOKEN && safeEq((req.headers && req.headers["x-binance-token"]) || "", ACCESS_TOKEN)) return true;
  return validOwnerSession(req);
}
function clientIp(req) {
  var fwd = (req.headers && req.headers["x-forwarded-for"]) || "";
  return String(fwd).split(",")[0].trim() || (req.socket && req.socket.remoteAddress) || "unknown";
}
var hits = new Map();
function rateOk(ip) {
  var now = Date.now(), rec = hits.get(ip);
  if (!rec || now - rec.first > 60000) { rec = { first: now, n: 0 }; hits.set(ip, rec); }
  if (hits.size > 5000) hits.clear();
  rec.n += 1;
  return rec.n <= 60;
}
function headers(res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
}
function send(res, status, obj) {
  headers(res);
  res.statusCode = status;
  res.end(JSON.stringify(obj));
}
/* Strict allowlists: never pass a user-supplied path to Binance. */
var GET_ACTIONS = {
  account:      { path: "/api/v3/account",       signed: true,  params: ["recvWindow"] },
  openOrders:   { path: "/api/v3/openOrders",    signed: true,  params: ["symbol", "recvWindow"] },
  order:        { path: "/api/v3/order",         signed: true,  params: ["symbol", "orderId", "origClientOrderId", "recvWindow"], required: ["symbol"] },
  myTrades:     { path: "/api/v3/myTrades",      signed: true,  params: ["symbol", "fromId", "limit", "startTime", "endTime", "recvWindow"] },
  exchangeInfo: { path: "/api/v3/exchangeInfo",  signed: false, params: ["symbol"] },
  ticker24hr:   { path: "/api/v3/ticker/24hr",   signed: false, params: ["symbol"] },
  klines:       { path: "/api/v3/klines",        signed: false, params: ["symbol", "interval", "limit", "startTime", "endTime"], required: ["symbol", "interval"] }
};
var POST_ACTIONS = {
  listenKey: { path: "/api/v3/userDataStream", method: "POST", signed: false }
};
var VALIDATOR = {
  symbol: function (v) { return /^[A-Z0-9]{2,20}$/.test(v); },
  interval: function (v) { return /^(1m|3m|5m|15m|30m|1h|2h|4h|6h|8h|12h|1d|3d|1w|1M)$/.test(v); },
  orderId: function (v) { return /^\d{1,20}$/.test(v); },
  origClientOrderId: function (v) { return /^[A-Za-z0-9_.:-]{1,36}$/.test(v); },
  fromId: function (v) { return /^\d{1,20}$/.test(v); },
  limit: function (v) { return /^\d{1,4}$/.test(v) && Number(v) >= 1 && Number(v) <= 1000; },
  startTime: function (v) { return /^\d{1,16}$/.test(v); },
  endTime: function (v) { return /^\d{1,16}$/.test(v); },
  recvWindow: function (v) { return /^\d{1,5}$/.test(v) && Number(v) >= 1000 && Number(v) <= 60000; }
};
function buildQuery(spec, q, signed) {
  var parts = [];
  (spec.params || []).forEach(function (name) {
    if (q[name] === undefined || q[name] === null || q[name] === "") return;
    var val = String(q[name]);
    if (!VALIDATOR[name] || !VALIDATOR[name](val)) throw new Error("invalid " + name);
    parts.push(encodeURIComponent(name) + "=" + encodeURIComponent(val));
  });
  (spec.required || []).forEach(function (name) {
    if (parts.every(function (p) { return p.indexOf(encodeURIComponent(name) + "=") !== 0; })) throw new Error("missing " + name);
  });
  if (signed) {
    parts.push("timestamp=" + Date.now());
    if (!parts.some(function (p) { return p.indexOf("recvWindow=") === 0; })) parts.push("recvWindow=5000");
    var qs = parts.join("&");
    var sig = crypto.createHmac("sha256", SECRET).update(qs).digest("hex");
    return qs + "&signature=" + sig;
  }
  return parts.join("&");
}

async function spotFetch(path, qs, method) {
  var url = SPOT_BASE + path + (qs ? "?" + qs : "");
  var h = { Accept: "application/json" };
  if (KEY) h["X-MBX-APIKEY"] = KEY;
  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 8000);
  try {
    var r = await fetch(url, { method: method || "GET", headers: h, signal: ctrl.signal });
    var text = await r.text();
    var data;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    if (!r.ok) {
      var code = data && data.code !== undefined ? data.code : r.status;
      var msg = data && data.msg ? String(data.msg).replace(/signature=[^&"]+/gi, "signature=[redacted]").slice(0, 200) : "Binance HTTP " + r.status;
      var err = new Error(msg);
      err.binanceCode = code;
      throw err;
    }
    return data;
  } finally { clearTimeout(timer); }
}

module.exports = async function handler(req, res) {
  if (!authorized(req)) return send(res, 401, { ok: false, error: "Unauthorized" });
  if (!rateOk(clientIp(req))) return send(res, 429, { ok: false, error: "Rate limit exceeded" });
  if (!KEY || !SECRET) return send(res, 503, { ok: false, error: "BINANCE_API_KEY and BINANCE_API_SECRET are not configured in server environment variables" });
  var q = req.query || {};
  var action = String(q.action || "");
  var isPost = String(req.method || "GET").toUpperCase() === "POST";
  var spec = isPost ? POST_ACTIONS[action] : GET_ACTIONS[action];
  if (!spec) return send(res, 400, { ok: false, error: "Unknown spot action or method", actions: Object.keys(GET_ACTIONS).concat(Object.keys(POST_ACTIONS)) });
  try {
    var qs = buildQuery(spec, q, !!spec.signed);
    var serverTime = Date.now();
    var data = await spotFetch(spec.path, qs, spec.method || "GET");
    return send(res, 200, { ok: true, spot: true, action: action, serverTime: serverTime, data: data });
  } catch (e) {
    return send(res, e && e.binanceCode === 401 ? 401 : 502, { ok: false, spot: true, action: action, error: (e && e.message ? e.message : "Binance request failed").slice(0, 200) });
  }
};
