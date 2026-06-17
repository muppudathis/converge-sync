const fs = require("fs");
const path = require("path");
const { env } = require("../config/env");

const CURSORS_FILE = "cursors.json";

function ensureDataDir() {
  const dir = path.resolve(env.sync.dataDir);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function readCursors() {
  const file = path.join(ensureDataDir(), CURSORS_FILE);
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeCursors(cursors) {
  const file = path.join(ensureDataDir(), CURSORS_FILE);
  fs.writeFileSync(file, JSON.stringify(cursors, null, 2));
}

function getCursor(source) {
  return readCursors()[source] || null;
}

function setCursor(source, cursor) {
  const cursors = readCursors();
  cursors[source] = {
    ...cursor,
    updatedAt: new Date().toISOString()
  };
  writeCursors(cursors);
  return cursors[source];
}

function clearCursor(source) {
  const cursors = readCursors();
  delete cursors[source];
  writeCursors(cursors);
}

module.exports = {
  getCursor,
  setCursor,
  clearCursor,
  readCursors
};
