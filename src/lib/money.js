// All monetary values are stored and calculated as integer "minor units".
// For UZS (so'm) that integer IS the so'm amount — there is no sub-unit in
// everyday use, so we never touch floating point for money math anywhere
// in this app. Every function here works on whole numbers only.

export function toMinor(amount) {
  const n = Math.round(Number(amount));
  if (!Number.isFinite(n)) {
    throw new Error('Noto\'g\'ri summa');
  }
  return n;
}

export function addMinor(...values) {
  return values.reduce((sum, v) => sum + toMinor(v), 0);
}

export function subtractMinor(a, b) {
  return toMinor(a) - toMinor(b);
}

export function multiplyQuantityPrice(quantity, unitPriceMinor) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Noto\'g\'ri miqdor');
  }
  return Math.round(qty * toMinor(unitPriceMinor));
}

export function remainingBalance(totalMinor, paidMinor) {
  return Math.max(0, toMinor(totalMinor) - toMinor(paidMinor));
}

export function collectionRate(totalMinor, paidMinor) {
  const total = toMinor(totalMinor);
  if (total <= 0) return 0;
  return Math.min(100, Math.round((toMinor(paidMinor) / total) * 100));
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export function isPastDue(dueDate) {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return due < startOfToday();
}

// Derives an invoice's display status from its amounts and due date.
// Mirrors the Postgres trigger in supabase/migrations/0001_init.sql so the
// UI can optimistically show the same status it will read back from the DB.
export function computeInvoiceStatus({ totalMinor, paidMinor, dueDate, isDraft = false, isCancelled = false }) {
  if (isCancelled) return 'cancelled';
  if (isDraft) return 'draft';
  const total = toMinor(totalMinor);
  const paid = toMinor(paidMinor);
  if (paid >= total && total > 0) return 'paid';
  if (paid > 0) {
    return isPastDue(dueDate) ? 'overdue' : 'partially_paid';
  }
  return isPastDue(dueDate) ? 'overdue' : 'unpaid';
}

export function validatePaymentAmount(amountMinor, outstandingMinor) {
  const amount = toMinor(amountMinor);
  if (amount <= 0) {
    throw new Error("To'lov summasi musbat bo'lishi kerak");
  }
  if (amount > toMinor(outstandingMinor)) {
    throw new Error("To'lov summasi qolgan qarzdan oshmasligi kerak");
  }
  return amount;
}
