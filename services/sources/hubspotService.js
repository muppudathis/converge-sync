const axios = require("axios");
const { env, requireSourceCredentials } = require("../../config/env");
const logger = require("../../logger");
const { MOCK_CONTACTS, filterSince } = require("../mockData");
const { normalizeHubspotContact } = require("../normalizers/hubspotNormalizer");

const SOURCE = "hubspot";

function isStaleCursorError(err) {
  const status = err.response?.status;
  return env.sync.staleCursorStatusCodes.includes(status);
}

async function fetchFromApi(path, params = {}) {
  const res = await axios.get(`${env.hubspot.baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${env.hubspot.accessToken}` },
    params
  });
  return res.data;
}

async function fetchFullRaw() {
  if (env.sync.useMockSources) {
    return MOCK_CONTACTS;
  }

  requireSourceCredentials(SOURCE);

  const data = await fetchFromApi("/crm/v3/objects/contacts", {
    limit: 100,
    properties: "firstname,lastname,email,lifecyclestage,hs_lastmodifieddate"
  });

  return data.results || [];
}

async function fetchIncrementalRaw(since) {
  if (env.sync.useMockSources) {
    return filterSince(
      MOCK_CONTACTS,
      (c) => c.properties.hs_lastmodifieddate,
      since
    );
  }

  requireSourceCredentials(SOURCE);

  const res = await axios.post(
    `${env.hubspot.baseUrl}/crm/v3/objects/contacts/search`,
    {
      filterGroups: [
        {
          filters: [
            {
              propertyName: "lastmodifieddate",
              operator: "GTE",
              value: new Date(since).getTime()
            }
          ]
        }
      ],
      properties: ["firstname", "lastname", "email", "lifecyclestage", "hs_lastmodifieddate"],
      limit: 100
    },
    {
      headers: {
        Authorization: `Bearer ${env.hubspot.accessToken}`,
        "Content-Type": "application/json"
      }
    }
  );

  return res.data.results || [];
}

async function fetchHubspot({ mode = "incremental", cursor = null } = {}) {
  const since = cursor?.value || null;

  try {
    const raw =
      mode === "full" || !since
        ? await fetchFullRaw()
        : await fetchIncrementalRaw(since);

    const records = raw.map(normalizeHubspotContact);
    const latestUpdated = records.reduce((max, r) => {
      const t = new Date(r.updatedAt).getTime();
      return t > max ? t : max;
    }, since ? new Date(since).getTime() : 0);

    const nextCursor =
      latestUpdated > 0
        ? { type: "timestamp", value: new Date(latestUpdated).toISOString() }
        : cursor;

    return { source: SOURCE, mode, records, cursor: nextCursor, error: null };
  } catch (err) {
    if (mode === "incremental" && isStaleCursorError(err)) {
      logger.warn("HubSpot cursor stale — falling back to full fetch", {
        status: err.response?.status
      });
      return fetchHubspot({ mode: "full", cursor: null });
    }
    throw err;
  }
}

module.exports = { fetchHubspot, SOURCE };
