#!/usr/bin/env node
/**
 * Fetch HubSpot CRM contacts (incremental or full).
 * Usage:
 *   node scripts/fetch-hubspot.js
 *   node scripts/fetch-hubspot.js --full
 */
const { env } = require("../config/env");
const logger = require("../logger");
const { fetchHubspot } = require("../services/sources/hubspotService");
const { getCursor, setCursor } = require("../models/SyncCursor");
const { upsertRecords } = require("../models/RecordStore");

async function main() {
  const full = process.argv.includes("--full");
  const cursor = full ? null : getCursor("hubspot");
  const mode = full || !cursor ? "full" : "incremental";

  logger.info("fetch-hubspot started", { mode, mock: env.sync.useMockSources });

  const result = await fetchHubspot({ mode, cursor });
  const stats = upsertRecords(result.records);

  if (result.cursor) {
    setCursor("hubspot", result.cursor);
  }

  console.log(
    JSON.stringify(
      {
        source: "hubspot",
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
  logger.error("fetch-hubspot failed", { message: err.message });
  process.exit(1);
});
