import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCommission,
  calculateTransferAmountPaise,
  getPayoutAvailabilityDate,
  hasVerifiedPayoutAccount,
} from '../lib/payouts.js';

test('payout account must be activated and administrator-approved', () => {
  const account = {
    razorpayLinkedAccountId: 'acc_123',
    razorpayLinkedAccountStatus: 'activated',
    razorpayLinkedAccountApprovalStatus: 'pending',
  };
  assert.equal(hasVerifiedPayoutAccount(account), false);
  assert.equal(hasVerifiedPayoutAccount({
    ...account,
    razorpayLinkedAccountApprovalStatus: 'approved',
  }), true);
  assert.equal(hasVerifiedPayoutAccount({
    ...account,
    razorpayLinkedAccountStatus: 'created',
    razorpayLinkedAccountApprovalStatus: 'approved',
  }), false);
});

test('commission is rounded to paise and the seller share balances to gross', () => {
  const result = calculateCommission(100.01, 20);
  assert.deepEqual(result, { commissionAmount: 20, sellerShareBeforeFees: 80.01 });
});

test('monthly payout availability clamps to the last day of the next month', () => {
  const availableAt = getPayoutAvailabilityDate(new Date('2025-01-31T12:00:00.000Z'), 'Monthly');
  assert.equal(availableAt.toISOString(), '2025-02-28T12:00:00.000Z');
});

test('seller transfer subtracts commission, gateway fee, and tax', () => {
  assert.equal(calculateTransferAmountPaise(100, 20, 236, 42), 7722);
});

test('weekly and fortnightly schedules advance by the configured holding period', () => {
  const paidAt = new Date('2025-01-01T00:00:00.000Z');
  assert.equal(getPayoutAvailabilityDate(paidAt, 'Weekly').toISOString(), '2025-01-08T00:00:00.000Z');
  assert.equal(getPayoutAvailabilityDate(paidAt, 'Every 2 weeks').toISOString(), '2025-01-15T00:00:00.000Z');
});

test('unsupported payout schedules fail explicitly', () => {
  assert.throws(() => getPayoutAvailabilityDate(new Date(), 'Daily'), /Unsupported payout schedule/);
});
