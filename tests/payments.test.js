import test from 'node:test';
import assert from 'node:assert/strict';
import { toRefundPaise } from '../lib/payments.js';

test('refund amounts convert to paise from numeric and form values', () => {
  assert.equal(toRefundPaise(1), 100);
  assert.equal(toRefundPaise('5520.25'), 552025);
});

test('refund amounts reject values below the minimum, excess precision, and unsafe values', () => {
  assert.equal(toRefundPaise(0.99), null);
  assert.equal(toRefundPaise('1.001'), null);
  assert.equal(toRefundPaise(''), null);
  assert.equal(toRefundPaise(Number.MAX_SAFE_INTEGER), null);
});
