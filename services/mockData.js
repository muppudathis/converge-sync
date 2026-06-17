const MOCK_CONTACTS = [
  {
    id: "1001",
    properties: {
      firstname: "Alice",
      lastname: "Nguyen",
      email: "alice@example.com",
      hs_lastmodifieddate: "2025-06-10T08:00:00.000Z",
      lifecyclestage: "customer"
    }
  },
  {
    id: "1002",
    properties: {
      firstname: "Bob",
      lastname: "Patel",
      email: "bob@example.com",
      hs_lastmodifieddate: "2025-06-12T14:30:00.000Z",
      lifecyclestage: "lead"
    }
  },
  {
    id: "1003",
    properties: {
      firstname: "Carol",
      lastname: "Smith",
      email: "carol@example.com",
      hs_lastmodifieddate: "2025-06-15T09:15:00.000Z",
      lifecyclestage: "opportunity"
    }
  }
];

const MOCK_PAYMENTS = [
  {
    id: "pi_mock_001",
    amount: 4999,
    currency: "usd",
    status: "succeeded",
    created: 1718006400,
    receipt_email: "alice@example.com",
    description: "Pro plan — June"
  },
  {
    id: "pi_mock_002",
    amount: 12900,
    currency: "usd",
    status: "succeeded",
    created: 1718189200,
    receipt_email: "bob@example.com",
    description: "Enterprise trial"
  },
  {
    id: "pi_mock_003",
    amount: 2500,
    currency: "usd",
    status: "requires_payment_method",
    created: 1718352000,
    receipt_email: "carol@example.com",
    description: "Add-on seats"
  }
];

const MOCK_EVENTS = [
  {
    id: "evt_mock_001",
    summary: "Q2 Business Review",
    status: "confirmed",
    start: { dateTime: "2025-06-20T15:00:00Z" },
    end: { dateTime: "2025-06-20T16:00:00Z" },
    updated: "2025-06-14T10:00:00.000Z",
    organizer: { email: "alice@example.com" }
  },
  {
    id: "evt_mock_002",
    summary: "Onboarding Call — Bob",
    status: "confirmed",
    start: { dateTime: "2025-06-18T11:00:00Z" },
    end: { dateTime: "2025-06-18T11:30:00Z" },
    updated: "2025-06-13T08:30:00.000Z",
    organizer: { email: "team@example.com" }
  },
  {
    id: "evt_mock_003",
    summary: "Renewal Discussion",
    status: "tentative",
    start: { dateTime: "2025-06-25T17:00:00Z" },
    end: { dateTime: "2025-06-25T17:45:00Z" },
    updated: "2025-06-16T12:00:00.000Z",
    organizer: { email: "carol@example.com" }
  }
];

function filterSince(items, getTimestamp, since) {
  if (!since) return items;
  const sinceMs = new Date(since).getTime();
  return items.filter((item) => new Date(getTimestamp(item)).getTime() >= sinceMs);
}

module.exports = {
  MOCK_CONTACTS,
  MOCK_PAYMENTS,
  MOCK_EVENTS,
  filterSince
};
