const { createNormalizedRecord } = require("../../models/NormalizedRecord");

function normalizePayment(payment) {
  const updatedAt = payment.created
    ? new Date(payment.created * 1000).toISOString()
    : new Date().toISOString();

  return createNormalizedRecord({
    source: "payments",
    sourceId: payment.id,
    type: "payment",
    title: payment.description || `Payment ${payment.id}`,
    email: payment.receipt_email || payment.customer_email || null,
    amount: payment.amount != null ? payment.amount / 100 : null,
    currency: payment.currency || null,
    status: payment.status || null,
    updatedAt,
    raw: payment
  });
}

module.exports = { normalizePayment };
