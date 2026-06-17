const SOURCES = ["hubspot", "payments", "calendar"];
const RECORD_TYPES = ["contact", "payment", "event"];

function buildRecordKey(source, sourceId) {
  return `${source}:${sourceId}`;
}

function createNormalizedRecord({
  source,
  sourceId,
  type,
  title,
  email = null,
  amount = null,
  currency = null,
  status = null,
  startAt = null,
  endAt = null,
  updatedAt,
  raw = {}
}) {
  if (!SOURCES.includes(source)) {
    throw new Error(`Invalid source: ${source}`);
  }
  if (!RECORD_TYPES.includes(type)) {
    throw new Error(`Invalid record type: ${type}`);
  }

  const updated = updatedAt || new Date().toISOString();

  return {
    id: buildRecordKey(source, sourceId),
    source,
    sourceId: String(sourceId),
    type,
    title: title || "",
    email,
    amount,
    currency,
    status,
    startAt,
    endAt,
    updatedAt: updated,
    syncedAt: new Date().toISOString(),
    raw
  };
}

module.exports = {
  SOURCES,
  RECORD_TYPES,
  buildRecordKey,
  createNormalizedRecord
};
