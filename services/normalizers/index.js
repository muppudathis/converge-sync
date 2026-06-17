const { normalizeHubspotContact } = require("./hubspotNormalizer");
const { normalizePayment } = require("./paymentsNormalizer");
const { normalizeCalendarEvent } = require("./calendarNormalizer");

module.exports = {
  normalizeHubspotContact,
  normalizePayment,
  normalizeCalendarEvent
};
