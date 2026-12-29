/* =====================================================================
 * Alpha-X Trader — Site configuration
 * ---------------------------------------------------------------------
 * EDIT THIS FILE to add your own branding, contact info and pricing.
 * Everything the user asked to "fill in later" lives here as a
 * placeholder so the rest of the code stays clean and generic.
 *
 * Replace the {{...}} placeholders and the example WhatsApp number
 * with your real details. Do NOT commit secrets here — these are all
 * public-facing values (prices, phone number, copy).
 * ===================================================================== */

const SITE_CONFIG = {
  // --- Branding -------------------------------------------------------
  brand: "Alpha-X Trader",
  tagline: "Find better coins. Save time. Trade smarter.",
  description:
    "Alpha-X Trader scans every Binance USDT pair around the clock and " +
    "shows which coins match each strategy, with an RSI heatmap of the " +
    "whole market.",

  // --- Contact (FILL IN LATER) ---------------------------------------
  // WhatsApp number in international format, digits only, no "+" or spaces.
  // Example: "923001234567"
  whatsappNumber: "92XXXXXXXXXXX",

  // Used in the footer / about section (FILL IN LATER)
  contactName: "{{CONTACT_NAME}}",
  aboutUs:
    "{{ABOUT_US}} — tell visitors who you are, your track record, and why " +
    "they should trust your signals. Keep it short and honest.",

  // --- Pricing (edit freely) -----------------------------------------
  // Prices are shown as-is; change currency / amounts to match your plan.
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
      "Regular updates",
      "One personal license key",
    ],
    payments: ["Easypaisa", "JazzCash", "Bank transfer"],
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
