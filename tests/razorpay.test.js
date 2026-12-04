import test from 'node:test';
import assert from 'node:assert/strict';
import { getRazorpayMode, razorpayRequest } from '../lib/razorpay.js';

test('Razorpay requests use the correct versioned API base URL', async () => {
  const previousKeyId = process.env.RAZORPAY_KEY_ID;
  const previousKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const previousFetch = globalThis.fetch;
  const urls = [];
  const requestOptions = [];
  process.env.RAZORPAY_KEY_ID = 'rzp_test_example';
  process.env.RAZORPAY_KEY_SECRET = 'test-secret';
  globalThis.fetch = async (url, options) => {
    urls.push(url);
    requestOptions.push(options);
    return { ok: true, json: async () => ({ id: 'api-response' }) };
  };

  try {
    await razorpayRequest('payments/pay_example');
    await razorpayRequest('v2/accounts/acc_example', {
      method: 'POST',
      headers: { 'X-Refund-Idempotency': 'refund-key' },
      body: { amount: 100 },
    });
    assert.deepEqual(urls, [
      'https://api.razorpay.com/v1/payments/pay_example',
      'https://api.razorpay.com/v2/accounts/acc_example',
    ]);
    assert.equal(requestOptions[1].headers['X-Refund-Idempotency'], 'refund-key');
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKeyId === undefined) delete process.env.RAZORPAY_KEY_ID;
    else process.env.RAZORPAY_KEY_ID = previousKeyId;
    if (previousKeySecret === undefined) delete process.env.RAZORPAY_KEY_SECRET;
    else process.env.RAZORPAY_KEY_SECRET = previousKeySecret;
  }
});

test('Razorpay key mode is classified without treating unknown keys as test or live', () => {
  assert.equal(getRazorpayMode('rzp_test_example'), 'test');
  assert.equal(getRazorpayMode('rzp_live_example'), 'live');
  assert.equal(getRazorpayMode('invalid-key'), 'unknown');
  assert.equal(getRazorpayMode(''), 'unknown');
});
