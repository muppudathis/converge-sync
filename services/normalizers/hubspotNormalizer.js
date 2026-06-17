const { createNormalizedRecord } = require("../../models/NormalizedRecord");

function normalizeHubspotContact(contact) {
  const p = contact.properties || {};
  const title = [p.firstname, p.lastname].filter(Boolean).join(" ") || p.email || "Unknown contact";

  return createNormalizedRecord({
    source: "hubspot",
    sourceId: contact.id,
    type: "contact",
    title,
    email: p.email || null,
    status: p.lifecyclestage || null,
    updatedAt: p.hs_lastmodifieddate || p.lastmodifieddate,
    raw: contact
  });
}

module.exports = { normalizeHubspotContact };
