#!/usr/bin/env node
/**
 * Fetch Google Calendar events (incremental or full).
 * Usage:
 *   node scripts/fetch-calendar.js
 *   node scripts/fetch-calendar.js --full
 */
const { env } = require("../config/env");
const logger = require("../logger");
const { fetchCalendar } = require("../services/sources/calendarService");
const { getCursor, setCursor } = require("../models/SyncCursor");
const { upsertRecords } = require("../models/RecordStore");

async function main() {
  const full = process.argv.includes("--full");
  const cursor = full ? null : getCursor("calendar");
  const mode = full || !cursor ? "full" : "incremental";

  logger.info("fetch-calendar started", { mode, mock: env.sync.useMockSources });

  const result = await fetchCalendar({ mode, cursor });
  const stats = upsertRecords(result.records);

  if (result.cursor) {
    setCursor("calendar", result.cursor);
  }

  console.log(
    JSON.stringify(
      {
        source: "calendar",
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
  logger.error("fetch-calendar failed", { message: err.message });
  process.exit(1);
});
