const axios = require("axios");
const { env, requireSourceCredentials } = require("../../config/env");
const logger = require("../../logger");
const { MOCK_PAYMENTS, filterSince } = require("../mockData");
const { normalizePayment } = require("../normalizers/paymentsNormalizer");

const SOURCE = "payments";

function isStaleCursorError(err) {
  const status = err.response?.status;
  return env.sync.staleCursorStatusCodes.includes(status);
}

async function fetchFromStripe(path, params = {}) {
  const res = await axios.get(`${env.stripe.baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${env.stripe.secretKey}` },
    params
  });
  return res.data;
}

async function fetchFullRaw() {
  if (env.sync.useMockSources) {
    return MOCK_PAYMENTS;
  }

  requireSourceCredentials(SOURCE);

  const data = await fetchFromStripe("/payment_intents", { limit: 100 });
  return data.data || [];
}

async function fetchIncrementalRaw(sinceUnix) {
  if (env.sync.useMockSources) {
    return filterSince(
      MOCK_PAYMENTS,
      (p) => new Date(p.created * 1000).toISOString(),
      sinceUnix ? new Date(sinceUnix * 1000).toISOString() : null
    );
  }

  requireSourceCredentials(SOURCE);

  const data = await fetchFromStripe("/payment_intents", {
    limit: 100,
    "created[gte]": sinceUnix
  });
  return data.data || [];
}

async function fetchPayments({ mode = "incremental", cursor = null } = {}) {
  const sinceUnix = cursor?.value ? Number(cursor.value) : null;

  try {
    const raw =
      mode === "full" || sinceUnix == null
        ? await fetchFullRaw()
        : await fetchIncrementalRaw(sinceUnix);

    const records = raw.map(normalizePayment);
    const latestCreated = raw.reduce(
      (max, p) => (p.created > max ? p.created : max),
      sinceUnix || 0
    );

    const nextCursor =
      latestCreated > 0
        ? { type: "unix_timestamp", value: String(latestCreated) }
        : cursor;

    return { source: SOURCE, mode, records, cursor: nextCursor, error: null };
  } catch (err) {
    if (mode === "incremental" && isStaleCursorError(err)) {
      logger.warn("Payments cursor stale — falling back to full fetch", {
        status: err.response?.status
      });
      return fetchPayments({ mode: "full", cursor: null });
    }
    throw err;
  }
}

module.exports = { fetchPayments, SOURCE };
