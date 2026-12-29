/* =====================================================================
 * Alpha-X Trader — Site configuration
 * ---------------------------------------------------------------------
 * Owner details are intentionally EMPTY until the owner provides them.
 * Nothing empty is shown on the site (blank fields are hidden).
 *
 * FEATURES: items marked `false` are kept in the code but hidden from
 * visitors. Switch them to `true` only when the owner says so.
 * ===================================================================== */

const SITE_CONFIG = {
  // --- Branding -------------------------------------------------------
  brand: "Alpha-X Trader",
  tagline: "Find better coins. Save time. Trade smarter.",
  description:
    "Alpha-X Trader scans every Binance USDT pair around the clock and " +
    "shows which coins match each strategy, with an RSI heatmap of the " +
    "whole market.",

  // --- Owner / contact (owner will provide these) ---------------------
  ownerName: "",          // owner's name — leave "" until provided
  whatsappNumber: "",     // international digits only, e.g. "923001234567"
  whatsappName: "",       // name shown on WhatsApp — leave "" until provided
  contactName: "",        // footer contact name — leave "" until provided
  aboutUs: "",            // about text — leave "" until provided

  // --- Visibility switches (parked features stay in the code) ---------
  features: {
    whatsappButtons: false,  // becomes true automatically once whatsappNumber is set
    pricing: false,          // pricing section (parked)
    login: false,            // sign-in / license / admin (parked, not built yet)
  },

  // --- Pricing (PARKED — not shown until features.pricing is true) ----
  pricing: {
    monthly: {
      title: "Monthly",
      price: "PKR 1,499",
      period: "per month",
      note: "Cancel any time",
      popular: false,
    },
    threeMonth: {
      title: "3 months",
      price: "PKR 3,999",
      period: "for 3 months",
      note: "PKR 1,333 a month, save 11%",
      popular: true,
    },
    sixMonth: {
      title: "6 months",
      price: "PKR 7,999",
      period: "for 6 months",
      note: "PKR 1,333 a month, save 11%",
      popular: false,
    },
    includes: [
      "Full access to every scanner",
      "RSI heatmap with all zones",
      "Live Binance market data",
    ],
    payments: [],          // owner to provide payment methods
  },

  // --- Supabase (leads table). Publishable key only — safe in the browser.
  // NEVER put the service_role / secret key in this file.
  supabase: {
    url: "https://fgiuudeqmmucotqyotob.supabase.co",
    publishableKey: "sb_publishable_N-_IL0TiBp8PQL3OcICriQ_CnpBmmi_",
    leadsTable: "leads",
  },

  // --- Data source (Binance public API — no key required) ------------
  binance: {
    apiBase: "https://api.binance.com",
    wsBase: "wss://stream.binance.com:9443",
    // Fallback if the primary endpoint is geo-restricted in your region.
    apiBaseFallback: "https://data-api.binance.vision",
  },

  // --- Scanner tuning -------------------------------------------------
  scanner: {
    rsiPeriod: 14,     // RSI lookback
    topN: 150,         // how many symbols (by volume) get an RSI value
    rsiRefreshMin: 3,  // re-fetch RSI every N minutes
    maxRows: 250,      // rows rendered in the table (for smoothness)
    oversold: 30,      // RSI threshold
    overbought: 70,    // RSI threshold
  },

  // --- Disclaimer (required for crypto tools) ------------------------
  disclaimer:
    "Alpha-X Trader is an educational tool, not financial advice. " +
    "Crypto trading is risky.",
};

// Expose globally for the other scripts.
window.SITE_CONFIG = SITE_CONFIG;
