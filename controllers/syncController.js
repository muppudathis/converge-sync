const { syncAll, syncSource } = require("../services/syncPipeline");
const { getAllRecords, getRecordsBySource } = require("../models/RecordStore");
const { readCursors } = require("../models/SyncCursor");

async function runSync(req, res) {
  const full = req.query.full === "true" || req.body?.full === true;

  const outcome = await syncAll({ full });

  res.json({
    success: outcome.success,
    results: outcome.results,
    errors: outcome.errors
  });
}

async function runSourceSync(req, res) {
  const { source } = req.params;
  const full = req.query.full === "true";

  try {
    const stats = await syncSource(source, { full });
    res.json({ success: true, ...stats });
  } catch (err) {
    res.status(500).json({ success: false, source, error: err.message });
  }
}

function listRecords(req, res) {
  const { source } = req.query;
  const records = source ? getRecordsBySource(source) : getAllRecords();
  res.json({ count: records.length, records });
}

function listCursors(req, res) {
  res.json(readCursors());
}

module.exports = {
  runSync,
  runSourceSync,
  listRecords,
  listCursors
};
