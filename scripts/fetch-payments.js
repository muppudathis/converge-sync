#!/usr/bin/env node
/**
 * Fetch Stripe payment intents (incremental or full).
 * Usage:
 *   node scripts/fetch-payments.js
 *   node scripts/fetch-payments.js --full
 */
const { env } = require("../config/env");
const logger = require("../logger");
const { fetchPayments } = require("../services/sources/paymentsService");
const { getCursor, setCursor } = require("../models/SyncCursor");
const { upsertRecords } = require("../models/RecordStore");

async function main() {
  const full = process.argv.includes("--full");
  const cursor = full ? null : getCursor("payments");
  const mode = full || !cursor ? "full" : "incremental";

  logger.info("fetch-payments started", { mode, mock: env.sync.useMockSources });

  const result = await fetchPayments({ mode, cursor });
  const stats = upsertRecords(result.records);

  if (result.cursor) {
    setCursor("payments", result.cursor);
  }

  console.log(
    JSON.stringify(
      {
        source: "payments",
        mode: result.mode,
        fetched: result.records.length,
        ...stats,
        sample: result.records.slice(0, 2)
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  logger.error("fetch-payments failed", { message: err.message });
  process.exit(1);
});
