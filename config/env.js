require("dotenv").config();

const env = {
  port: Number(process.env.PORT) || 3001,

  hubspot: {
    accessToken: process.env.HUBSPOT_ACCESS_TOKEN || "",
    baseUrl: process.env.HUBSPOT_BASE_URL || "https://api.hubapi.com"
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || "",
    baseUrl: process.env.STRIPE_BASE_URL || "https://api.stripe.com/v1"
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN || "",
    calendarId: process.env.GOOGLE_CALENDAR_ID || "primary"
  },

  sync: {
    useMockSources: process.env.USE_MOCK_SOURCES === "true",
    dataDir: process.env.DATA_DIR || "./data",
    staleCursorStatusCodes: (process.env.STALE_CURSOR_STATUS_CODES || "410,401")
      .split(",")
      .map((s) => Number(s.trim()))
  }
};

function requireSourceCredentials(source) {
  if (env.sync.useMockSources) return;

  const missing = [];

  if (source === "hubspot" && !env.hubspot.accessToken) {
    missing.push("HUBSPOT_ACCESS_TOKEN");
  }
  if (source === "payments" && !env.stripe.secretKey) {
    missing.push("STRIPE_SECRET_KEY");
  }
  if (source === "calendar") {
    if (!env.google.clientId) missing.push("GOOGLE_CLIENT_ID");
    if (!env.google.clientSecret) missing.push("GOOGLE_CLIENT_SECRET");
    if (!env.google.refreshToken) missing.push("GOOGLE_REFRESH_TOKEN");
  }

  if (missing.length) {
    throw new Error(
      `Missing env for ${source}: ${missing.join(", ")}. Set USE_MOCK_SOURCES=true to run with sample data.`
    );
  }
}

module.exports = { env, requireSourceCredentials };
