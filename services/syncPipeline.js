const { fetchHubspot } = require("./sources/hubspotService");
const { fetchPayments } = require("./sources/paymentsService");
const { fetchCalendar } = require("./sources/calendarService");
const { getCursor, setCursor, clearCursor } = require("../models/SyncCursor");
const { upsertRecords } = require("../models/RecordStore");
const logger = require("../logger");

const FETCHERS = {
  hubspot: fetchHubspot,
  payments: fetchPayments,
  calendar: fetchCalendar
};

async function syncSource(source, { full = false } = {}) {
  const fetcher = FETCHERS[source];
  if (!fetcher) {
    throw new Error(`Unknown source: ${source}`);
  }

  const storedCursor = full ? null : getCursor(source);
  const mode = full || !storedCursor ? "full" : "incremental";

  logger.info("Syncing source", { source, mode });

  const result = await fetcher({ mode, cursor: storedCursor });
  const writeStats = upsertRecords(result.records);

  if (result.cursor) {
    setCursor(source, result.cursor);
  } else if (full) {
    clearCursor(source);
  }

  return {
    source,
    mode: result.mode,
    fetched: result.records.length,
    ...writeStats
  };
}

async function syncAll({ full = false, sources = Object.keys(FETCHERS) } = {}) {
  const results = [];
  const errors = [];

  for (const source of sources) {
    try {
      const stats = await syncSource(source, { full });
      results.push({ ok: true, ...stats });
    } catch (err) {
      logger.error("Source sync failed — continuing with others", {
        source,
        message: err.message
      });
      errors.push({ source, message: err.message });
      results.push({ ok: false, source, error: err.message });
    }
  }

  return { results, errors, success: errors.length === 0 };
}

module.exports = { syncSource, syncAll, FETCHERS };
