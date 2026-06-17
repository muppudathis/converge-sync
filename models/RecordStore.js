const fs = require("fs");
const path = require("path");
const { env } = require("../config/env");
const { buildRecordKey } = require("./NormalizedRecord");

const RECORDS_FILE = "records.json";

function ensureDataDir() {
  const dir = path.resolve(env.sync.dataDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function readRecordsMap() {
  const file = path.join(ensureDataDir(), RECORDS_FILE);
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeRecordsMap(map) {
  const file = path.join(ensureDataDir(), RECORDS_FILE);
  fs.writeFileSync(file, JSON.stringify(map, null, 2));
}

function upsertRecords(records) {
  const map = readRecordsMap();
  let inserted = 0;
  let updated = 0;

  for (const record of records) {
    const key = record.id || buildRecordKey(record.source, record.sourceId);
    if (map[key]) {
      updated += 1;
    } else {
      inserted += 1;
    }
    map[key] = { ...record, id: key, syncedAt: new Date().toISOString() };
  }

  writeRecordsMap(map);
  return { inserted, updated, total: Object.keys(map).length };
}

function getAllRecords() {
  return Object.values(readRecordsMap());
}

function getRecordsBySource(source) {
  return getAllRecords().filter((r) => r.source === source);
}

module.exports = {
  upsertRecords,
  getAllRecords,
  getRecordsBySource
};
