import { describe, it, expect } from 'vitest';
import {
  multiplyQuantityPrice,
  addMinor,
  subtractMinor,
  remainingBalance,
  collectionRate,
  computeInvoiceStatus,
  validatePaymentAmount,
} from '../src/lib/money';

describe('multiplyQuantityPrice', () => {
  it('multiplies quantity by unit price as whole-number so\'m', () => {
    expect(multiplyQuantityPrice(3, 150000)).toBe(450000);
  });

  it('rounds fractional quantities to the nearest so\'m', () => {
    expect(multiplyQuantityPrice(1.5, 100000)).toBe(150000);
  });

  it('rejects a negative quantity', () => {
    expect(() => multiplyQuantityPrice(-1, 1000)).toThrow();
  });
});

describe('addMinor / subtractMinor', () => {
  it('sums whole-number amounts exactly', () => {
    expect(addMinor(1000000, 500000, 250000)).toBe(1750000);
  });

  it('subtracts exactly', () => {
    expect(subtractMinor(3000000, 1500000)).toBe(1500000);
  });
});

describe('remainingBalance', () => {
  it('matches the PayPing worked example from the spec', () => {
    // Invoice 3,000,000 UZS; payments of 1,000,000 then 500,000.
    let paid = addMinor(0, 1000000);
    expect(remainingBalance(3000000, paid)).toBe(2000000);
    paid = addMinor(paid, 500000);
    expect(remainingBalance(3000000, paid)).toBe(1500000);
  });

  it('never goes negative even if paid exceeds total', () => {
    expect(remainingBalance(1000, 5000)).toBe(0);
  });
});

describe('collectionRate', () => {
  it('computes a rounded percentage', () => {
    expect(collectionRate(3000000, 1500000)).toBe(50);
  });

  it('is 0 for a zero-total invoice', () => {
    expect(collectionRate(0, 0)).toBe(0);
  });

  it('is capped at 100', () => {
    expect(collectionRate(1000, 5000)).toBe(100);
  });
});

describe('computeInvoiceStatus', () => {
  it('is paid once paid reaches total', () => {
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 1000, dueDate: null })).toBe('paid');
  });

  it('is partially_paid when some but not all is paid and not past due', () => {
    const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 400, dueDate: future })).toBe('partially_paid');
  });

  it('is overdue once the due date has passed with a balance left', () => {
    const past = '2020-01-01';
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 0, dueDate: past })).toBe('overdue');
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 400, dueDate: past })).toBe('overdue');
  });

  it('stays draft or cancelled regardless of amounts', () => {
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 1000, dueDate: null, isDraft: true })).toBe('draft');
    expect(computeInvoiceStatus({ totalMinor: 1000, paidMinor: 0, dueDate: '2020-01-01', isCancelled: true })).toBe('cancelled');
  });
});

describe('validatePaymentAmount', () => {
  it('accepts a payment within the outstanding balance', () => {
    expect(validatePaymentAmount(500000, 1500000)).toBe(500000);
  });

  it('rejects a zero or negative amount', () => {
    expect(() => validatePaymentAmount(0, 1000)).toThrow();
    expect(() => validatePaymentAmount(-100, 1000)).toThrow();
  });

  it('rejects an amount larger than the outstanding balance (no silent overpayment)', () => {
    expect(() => validatePaymentAmount(2000000, 1500000)).toThrow();
  });
});
