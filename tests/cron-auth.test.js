import test from 'node:test';
import assert from 'node:assert/strict';
import { hasValidCronAuthorization } from '../lib/auth/cron.js';

test('cron authorization requires a configured secret and exact bearer token', () => {
  const previousSecret = process.env.CRON_SECRET;
  const request = (authorization) => ({
    headers: new Headers(authorization ? { authorization } : {}),
  });

  try {
    delete process.env.CRON_SECRET;
    assert.equal(hasValidCronAuthorization(request('Bearer secret-value')), false);
    process.env.CRON_SECRET = 'secret-value';
    assert.equal(hasValidCronAuthorization(request('Bearer secret-value')), true);
    assert.equal(hasValidCronAuthorization(request('Bearer wrong-value')), false);
    assert.equal(hasValidCronAuthorization(request('secret-value')), false);
    assert.equal(hasValidCronAuthorization(request('Bearer secret-value-extra')), false);
  } finally {
    if (previousSecret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = previousSecret;
  }
});
