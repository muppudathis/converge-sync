const { createNormalizedRecord } = require("../../models/NormalizedRecord");

function normalizeCalendarEvent(event) {
  const startAt = event.start?.dateTime || event.start?.date || null;
  const endAt = event.end?.dateTime || event.end?.date || null;

  return createNormalizedRecord({
    source: "calendar",
    sourceId: event.id,
    type: "event",
    title: event.summary || "Untitled event",
    email: event.organizer?.email || null,
    status: event.status || null,
    startAt,
    endAt,
    updatedAt: event.updated,
    raw: event
  });
}

module.exports = { normalizeCalendarEvent };
