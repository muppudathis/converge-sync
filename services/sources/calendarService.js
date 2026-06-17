const { google } = require("googleapis");
const { env, requireSourceCredentials } = require("../../config/env");
const logger = require("../../logger");
const { MOCK_EVENTS, filterSince } = require("../mockData");
const { normalizeCalendarEvent } = require("../normalizers/calendarNormalizer");

const SOURCE = "calendar";

function isStaleCursorError(err) {
  const status = err.response?.status || err.code;
  return (
    env.sync.staleCursorStatusCodes.includes(status) ||
    status === 410 ||
    err.message?.includes("Sync token is no longer valid")
  );
}

function getCalendarClient() {
  const oauth2 = new google.auth.OAuth2(
    env.google.clientId,
    env.google.clientSecret
  );
  oauth2.setCredentials({ refresh_token: env.google.refreshToken });
  return google.calendar({ version: "v3", auth: oauth2 });
}

async function fetchFullRaw() {
  if (env.sync.useMockSources) {
    return MOCK_EVENTS;
  }

  requireSourceCredentials(SOURCE);

  const calendar = getCalendarClient();
  const res = await calendar.events.list({
    calendarId: env.google.calendarId,
    maxResults: 100,
    singleEvents: true,
    orderBy: "updated"
  });

  return res.data.items || [];
}

async function fetchIncrementalRaw(cursor) {
  if (env.sync.useMockSources) {
    if (cursor?.type === "syncToken") {
      return filterSince(MOCK_EVENTS, (e) => e.updated, cursor.since);
    }
    return filterSince(MOCK_EVENTS, (e) => e.updated, cursor?.since);
  }

  requireSourceCredentials(SOURCE);

  const calendar = getCalendarClient();

  if (cursor?.type === "syncToken" && cursor.value) {
    try {
      const res = await calendar.events.list({
        calendarId: env.google.calendarId,
        syncToken: cursor.value,
        maxResults: 100
      });
      return {
        items: res.data.items || [],
        nextSyncToken: res.data.nextSyncToken
      };
    } catch (err) {
      if (isStaleCursorError(err)) throw err;
      throw err;
    }
  }

  const res = await calendar.events.list({
    calendarId: env.google.calendarId,
    updatedMin: cursor?.since || new Date(Date.now() - 30 * 86400000).toISOString(),
    maxResults: 100,
    singleEvents: true,
    orderBy: "updated"
  });

  return {
    items: res.data.items || [],
    nextSyncToken: res.data.nextSyncToken
  };
}

async function fetchCalendar({ mode = "incremental", cursor = null } = {}) {
  try {
    if (mode === "full" || !cursor) {
      const raw = await fetchFullRaw();
      const records = raw.map(normalizeCalendarEvent);
      const latestUpdated = records.reduce((max, r) => {
        const t = new Date(r.updatedAt).getTime();
        return t > max ? t : max;
      }, 0);

      return {
        source: SOURCE,
        mode: "full",
        records,
        cursor: {
          type: "timestamp",
          value: latestUpdated ? new Date(latestUpdated).toISOString() : null,
          since: latestUpdated ? new Date(latestUpdated).toISOString() : null
        },
        error: null
      };
    }

    const result = await fetchIncrementalRaw(cursor);
    const items = result.items || result;
    const records = items.map(normalizeCalendarEvent);

    const nextCursor = result.nextSyncToken
      ? { type: "syncToken", value: result.nextSyncToken, since: cursor.since }
      : {
          type: "timestamp",
          value: records.length
            ? records[records.length - 1].updatedAt
            : cursor.value,
          since: cursor.since || cursor.value
        };

    return { source: SOURCE, mode: "incremental", records, cursor: nextCursor, error: null };
  } catch (err) {
    if (mode === "incremental" && isStaleCursorError(err)) {
      logger.warn("Calendar sync token stale — falling back to full fetch", {
        message: err.message,
        status: err.response?.status
      });
      return fetchCalendar({ mode: "full", cursor: null });
    }
    throw err;
  }
}

module.exports = { fetchCalendar, SOURCE };
