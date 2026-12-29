/* ============================================================
   Alpha-X Trader — app.js
   Live Binance USDT-pair scanner + RSI heatmap.
   Uses Binance's FREE public market-data API (no key required).
   All branding/contact/pricing is driven by assets/config.js.
   ============================================================ */
(function () {
  "use strict";

  const CFG = window.SITE_CONFIG;
  const $ = (sel) => document.querySelector(sel);

  // ---- runtime state ----
  const state = {
    universe: [],                 // USDT spot symbols from exchangeInfo
    tickers: new Map(),           // symbol -> {price, change, qvol, high, low}
    rsi: new Map(),               // symbol -> number
    lastRefresh: null,
    connected: false,
    filters: { strategy: "all", search: "", sort: "vol" },
    base: CFG.binance.apiBase,
  };

  let ws = null;
  let rsiTimer = null;

  // ---------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------
  function fmtNum(n, d = 2) {
    if (n == null || isNaN(n)) return "—";
    if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
    if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(2) + "K";
    return Number(n).toLocaleString(undefined, { maximumFractionDigits: d });
  }
  function fmtPrice(n) {
    if (n == null || isNaN(n)) return "—";
    const v = Number(n);
    if (v >= 1000) return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    if (v >= 1) return v.toFixed(4);
    return v.toPrecision(4);
  }
  function waLink(msg) {
    const num = CFG.whatsappNumber.replace(/\D/g, "");
    if (!num || num === "92XXXXXXXXXXX") return "#";
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
  }

  // ---------------------------------------------------------
  // Config-driven page content
  // ---------------------------------------------------------
  function paintStatic() {
    const b = CFG.brand;
    const F = CFG.features || {};
    const hasWA = !!(CFG.whatsappNumber || "").replace(/\D/g, "");
    document.title = b + " — Live crypto scanner";
    $("#brand-name").textContent = b;
    $("#footer-brand").textContent = b;
    $("#hero-desc").textContent = CFG.description;
    $("#footer-disclaimer").textContent = CFG.disclaimer;
    $("#footer-copy").textContent = b;
    $("#year").textContent = new Date().getFullYear();

    // Blank owner fields stay hidden (nothing invented on screen).
    setText("#footer-about", CFG.aboutUs);
    setText("#footer-contact", CFG.contactName ? "Contact: " + CFG.contactName : "");

    // WhatsApp buttons only appear once a real number is set.
    const waMsg = "Assalam o Alaikum! I want to know more about " + b + ".";
    const wa = waLink(waMsg);
    ["#hero-wa", "#footer-wa", "#nav-wa"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.href = wa;
      el.hidden = !hasWA;
    });

    // Parked sections: hidden unless the owner switches them on.
    setHidden("[data-park='pricing']", !F.pricing);
    setHidden("[data-park='login']", !F.login);
    setHidden("[data-park='whatsapp']", !hasWA);

    if (F.pricing) renderPricing(b, hasWA);
  }

  function setText(sel, val) {
    const el = $(sel);
    if (!el) return;
    el.textContent = val || "";
    el.hidden = !val;
  }
  function setHidden(sel, hide) {
    document.querySelectorAll(sel).forEach((el) => { el.hidden = hide; });
  }

  // Pricing is parked: only runs when features.pricing is true.
  function renderPricing(b) {
    const p = CFG.pricing;
    const order = [p.monthly, p.threeMonth, p.sixMonth];
    const wrap = $("#pricing-cards");
    wrap.innerHTML = "";
    order.forEach((plan) => {
      const card = document.createElement("div");
      card.className = "price-card" + (plan.popular ? " price-card--popular" : "");
      const tag = plan.popular ? '<div class="price-card__tag">Best value</div>' : "";
      const msg = "Assalam o Alaikum! I want the " + b + " " + plan.title +
        " plan (" + plan.price + "). How do I pay?";
      card.innerHTML =
        tag +
        "<h3>" + plan.title + "</h3>" +
        '<div class="price">' + plan.price + "</div>" +
        '<div class="period">' + plan.period + "</div>" +
        '<div class="note">' + plan.note + "</div>" +
        '<a class="btn btn--primary" href="' + waLink(msg) + '">Get on WhatsApp</a>';
      wrap.appendChild(card);
    });
    $("#pricing-includes").innerHTML =
      "<div>Every plan includes</div><ul>" +
      p.includes.map((i) => "<li>" + i + "</li>").join("") + "</ul>";
    setText("#pay-methods", (p.payments || []).join(" · "));
  }

  // ---------------------------------------------------------
  // Binance: symbol universe
  // ---------------------------------------------------------
  async function loadUniverse() {
    const url = state.base + "/api/v3/exchangeInfo";
    const res = await fetch(url);
    if (!res.ok) throw new Error("exchangeInfo " + res.status);
    const data = await res.json();
    const set = new Set();
    (data.symbols || []).forEach((s) => {
      if (s.status !== "TRADING") return;
      if (s.isSpotTradingAllowed === false) return;
      const sym = s.symbol;
      if (!sym.endsWith("USDT")) return;
      if (/(UP|DOWN|BULL|BEAR)USDT$/.test(sym)) return; // skip leveraged tokens
      set.add(sym);
    });
    state.universe = Array.from(set).sort();
    $("#stat-pairs").textContent = state.universe.length;
  }

  // ---------------------------------------------------------
  // Binance: live prices via WebSocket combined stream
  // ---------------------------------------------------------
  function connectWS() {
    const wsUrl = CFG.binance.wsBase + "/ws/!ticker@arr";
    try { ws = new WebSocket(wsUrl); }
    catch (e) { setStatus("Live connection failed to start.", true); return; }

    ws.onopen = () => {
      state.connected = true;
      setConn(true);
    };
    ws.onmessage = (ev) => {
      let arr;
      try { arr = JSON.parse(ev.data); } catch { return; }
      for (const t of arr) {
        const s = t.s;
        if (!s || !s.endsWith("USDT")) continue;
        if (/(UP|DOWN|BULL|BEAR)USDT$/.test(s)) continue;
        state.tickers.set(s, {
          price: parseFloat(t.c),
          change: parseFloat(t.P),
          qvol: parseFloat(t.q),
          high: parseFloat(t.h),
          low: parseFloat(t.l),
        });
      }
      scheduleRender();
    };
    ws.onclose = () => {
      state.connected = false;
      setConn(false);
      // reconnect after a short delay
      setTimeout(() => { if (!state.connected) connectWS(); }, 3000);
    };
    ws.onerror = () => { try { ws.close(); } catch {} };
  }

  function setConn(on) {
    const el = $("#stat-conn");
    el.textContent = on ? "live" : "offline";
    el.className = "badge " + (on ? "badge--on" : "badge--off");
  }

  // ---------------------------------------------------------
  // RSI computation (14-period, Wilder's smoothing, simple seed)
  // ---------------------------------------------------------
  function rsiFromCloses(closes, period) {
    if (!closes || closes.length < period + 1) return null;
    let gain = 0, loss = 0;
    for (let i = 1; i <= period; i++) {
      const d = closes[i] - closes[i - 1];
      if (d >= 0) gain += d; else loss -= d;
    }
    let avgG = gain / period;
    let avgL = loss / period;
    // smooth remaining
    for (let i = period + 1; i < closes.length; i++) {
      const d = closes[i] - closes[i - 1];
      const g = d >= 0 ? d : 0;
      const l = d < 0 ? -d : 0;
      avgG = (avgG * (period - 1) + g) / period;
      avgL = (avgL * (period - 1) + l) / period;
    }
    if (avgL === 0) return 100;
    const rs = avgG / avgL;
    return 100 - 100 / (1 + rs);
  }

  async function computeRSI() {
    // top N symbols by quote volume right now
    const ranked = Array.from(state.tickers.entries())
      .sort((a, b) => (b[1].qvol || 0) - (a[1].qvol || 0))
      .slice(0, CFG.scanner.topN)
      .map((e) => e[0]);

    const period = CFG.scanner.rsiPeriod;
    const limit = period + 12;
    let done = 0;
    const batch = 12;
    for (let i = 0; i < ranked.length; i += batch) {
      const slice = ranked.slice(i, i + batch);
      await Promise.all(slice.map(async (sym) => {
        try {
          const url = state.base + "/api/v3/klines?symbol=" + sym +
            "&interval=1h&limit=" + limit;
          const r = await fetch(url);
          if (!r.ok) return;
          const kl = await r.json();
          const closes = kl.map((k) => parseFloat(k[4]));
          const v = rsiFromCloses(closes, period);
          if (v != null) state.rsi.set(sym, v);
        } catch {}
        done++;
      }));
    }
    state.lastRefresh = new Date();
    $("#stat-rsi").textContent = state.rsi.size;
    $("#stat-refresh").textContent = state.lastRefresh.toLocaleTimeString();
    renderHeatmap();
    scheduleRender();
  }

  // ---------------------------------------------------------
  // Strategy matching
  // ---------------------------------------------------------
  function matchStrategy(sym, f) {
    const t = state.tickers.get(sym);
    const r = state.rsi.get(sym);
    if (!t) return false;
    switch (f.strategy) {
      case "oversold":   return r != null && r < CFG.scanner.oversold;
      case "overbought": return r != null && r > CFG.scanner.overbought;
      case "bullish":    return r != null && r >= 50 && r <= 70 && t.change > 0;
      case "bearish":    return r != null && r < 50 && t.change < 0;
      case "breakout":   return t.change > 5; // strong intraday move
      default:           return true;
    }
  }
  function signalFor(sym) {
    const t = state.tickers.get(sym);
    const r = state.rsi.get(sym);
    if (r == null) return { label: "—", cls: "" };
    if (r < CFG.scanner.oversold) return { label: "Oversold", cls: "signal--buy" };
    if (r > CFG.scanner.overbought) return { label: "Overbought", cls: "signal--sell" };
    if (r >= 50 && r <= 70 && t && t.change > 0) return { label: "Bullish", cls: "signal--watch" };
    return { label: "Neutral", cls: "" };
  }

  // ---------------------------------------------------------
  // Heatmap colour from RSI (red -> amber -> green)
  // ---------------------------------------------------------
  function rsiColor(rsi) {
    const hue = Math.max(0, Math.min(120, (rsi / 100) * 120)); // 0=red,120=green
    return "hsl(" + hue.toFixed(0) + ", 70%, 55%)";
  }

  function renderHeatmap() {
    const el = $("#heatmap");
    const entries = Array.from(state.rsi.entries())
      .sort((a, b) => b[1] - a[1]);
    el.innerHTML = "";
    const frag = document.createDocumentFragment();
    for (const [sym, r] of entries) {
      const cell = document.createElement("div");
      cell.className = "heat-cell";
      cell.style.background = rsiColor(r);
      cell.title = sym + " — RSI " + r.toFixed(1);
      cell.innerHTML = sym.replace("USDT", "") + "<span>" + r.toFixed(0) + "</span>";
      cell.addEventListener("click", () => {
        $("#search").value = sym.replace("USDT", "");
        state.filters.search = sym.replace("USDT", "");
        scheduleRender();
        window.scrollTo({ top: $("#scanner").offsetTop - 80, behavior: "smooth" });
      });
      frag.appendChild(cell);
    }
    el.appendChild(frag);
  }

  // ---------------------------------------------------------
  // Table render
  // ---------------------------------------------------------
  let renderQueued = false;
  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; renderTable(); });
  }

  function renderTable() {
    const f = state.filters;
    let rows = state.universe.filter((s) => matchStrategy(s, f));
    if (f.search) {
      const q = f.search.toUpperCase();
      rows = rows.filter((s) => s.includes(q));
    }
    const tmap = state.tickers;
    const rmap = state.rsi;
    const sortVal = (s) => {
      const t = tmap.get(s) || {};
      switch (f.sort) {
        case "change": return t.change || 0;
        case "rsi":    return rmap.has(s) ? rmap.get(s) : -1;
        case "price":  return t.price || 0;
        default:       return t.qvol || 0;
      }
    };
    rows.sort((a, b) => sortVal(b) - sortVal(a));

    const max = Math.min(rows.length, CFG.scanner.maxRows);
    const body = $("#scan-body");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < max; i++) {
      const s = rows[i];
      const t = tmap.get(s) || {};
      const r = rmap.has(s) ? rmap.get(s) : null;
      const sig = signalFor(s);
      const tr = document.createElement("tr");
      const chgCls = (t.change || 0) >= 0 ? "up" : "down";
      const chgTxt = (t.change >= 0 ? "+" : "") + (t.change || 0).toFixed(2) + "%";
      tr.innerHTML =
        "<td><strong>" + s.replace("USDT", "") + "</strong><span class='muted'> /USDT</span></td>" +
        "<td class='num'>" + fmtPrice(t.price) + "</td>" +
        "<td class='num " + chgCls + "'>" + chgTxt + "</td>" +
        "<td class='num'>" + (r == null ? "—" : r.toFixed(1)) + "</td>" +
        "<td class='num'>" + fmtNum(t.qvol) + "</td>" +
        "<td><span class='signal " + sig.cls + "'>" + sig.label + "</span></td>";
      frag.appendChild(tr);
    }
    body.innerHTML = "";
    body.appendChild(frag);

    const note = $("#table-note");
    if (rows.length === 0) {
      note.textContent = "No pairs match this filter right now. Try a different strategy or clear the search.";
    } else if (rows.length > max) {
      note.textContent = "Showing top " + max + " of " + rows.length + " matching pairs (sorted by " + f.sort + ").";
    } else {
      note.textContent = rows.length + " pair" + (rows.length === 1 ? "" : "s") + " match.";
    }
  }

  // ---------------------------------------------------------
  // Status banner
  // ---------------------------------------------------------
  let statusTimer = null;
  function setStatus(msg, sticky) {
    const el = $("#status-banner");
    el.textContent = msg;
    el.classList.remove("hidden");
    if (statusTimer) clearTimeout(statusTimer);
    if (!sticky) statusTimer = setTimeout(() => el.classList.add("hidden"), 6000);
  }

  // ---------------------------------------------------------
  // Event wiring
  // ---------------------------------------------------------
  function wireControls() {
    $("#strategy").addEventListener("change", (e) => {
      state.filters.strategy = e.target.value; scheduleRender();
    });
    $("#sort").addEventListener("change", (e) => {
      state.filters.sort = e.target.value; scheduleRender();
    });
    const search = $("#search");
    search.addEventListener("input", (e) => {
      state.filters.search = e.target.value.trim(); scheduleRender();
    });
  }

  // ---------------------------------------------------------
  // Boot
  // ---------------------------------------------------------
  // Log a WhatsApp click as a lead in Supabase (insert-only via RLS).
  // Fails silently: the WhatsApp link always still opens.
  function logLead(plan) {
    const sb = CFG.supabase || {};
    if (!sb.url || !sb.publishableKey) return;
    try {
      fetch(sb.url + "/rest/v1/" + (sb.leadsTable || "leads"), {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          "apikey": sb.publishableKey,
          "Authorization": "Bearer " + sb.publishableKey,
          "Prefer": "return=minimal",
        },
        body: JSON.stringify({
          plan: (plan || "").slice(0, 120),
          source: location.hash || "top",
          page: location.pathname,
          user_agent: navigator.userAgent.slice(0, 300),
        }),
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  function wireLeadTracking() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest('a[href*="wa.me"]');
      if (a) logLead(a.textContent.trim());
    });
  }

  async function boot() {
    paintStatic();
    wireControls();
    wireLeadTracking();

    try {
      await loadUniverse();
    } catch (e) {
      // try fallback endpoint (data-api.binance.vision) once
      state.base = CFG.binance.apiBaseFallback;
      try { await loadUniverse(); }
      catch (e2) {
        setStatus(
          "Could not reach Binance market data. If you are in a region where " +
          "api.binance.com is blocked, the app still works once access is available. " +
          "All logic is client-side.", true);
        $("#scan-body").innerHTML = "<tr><td colspan='6' class='muted'>Market data unavailable right now.</td></tr>";
        return;
      }
    }

    connectWS();
    // prime RSI after we have some live volume data
    setTimeout(() => { computeRSI(); }, 2500);
    rsiTimer = setInterval(computeRSI, CFG.scanner.rsiRefreshMin * 60 * 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
