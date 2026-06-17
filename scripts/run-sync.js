#!/usr/bin/env node
/**
 * Run full sync pipeline across all sources.
 * Usage:
 *   node scripts/run-sync.js
 *   node scripts/run-sync.js --full
 */
const { env } = require("../config/env");
const logger = require("../logger");
const { syncAll } = require("../services/syncPipeline");
const { getAllRecords } = require("../models/RecordStore");

async function main() {
  const full = process.argv.includes("--full");

  logger.info("run-sync started", { full, mock: env.sync.useMockSources });

  const outcome = await syncAll({ full });
  const records = getAllRecords();

  console.log(
    JSON.stringify(
      {
        success: outcome.success,
        results: outcome.results,
        errors: outcome.errors,
        totalRecords: records.length
      },
      null,
      2
    )
  );

  if (!outcome.success) {
    process.exit(1);
  }
}

main().catch((err) => {
  logger.error("run-sync failed", { message: err.message });
  process.exit(1);
});
