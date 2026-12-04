import { createHmac, timingSafeEqual } from 'node:crypto';

const API_URL = 'https://api.razorpay.com/v1';
const ROUTE_API_URL = 'https://api.razorpay.com';

export function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required.');
  }
  return { keyId, keySecret };
}

export function getRazorpayMode(keyId = process.env.RAZORPAY_KEY_ID) {
  if (keyId?.startsWith('rzp_test_')) return 'test';
  if (keyId?.startsWith('rzp_live_')) return 'live';
  return 'unknown';
}

export function toMinorUnits(amount) {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('The payment amount must be greater than zero.');
  }
  const minorUnits = Math.round(amount * 100);
  if (!Number.isSafeInteger(minorUnits) || minorUnits < 1) {
    throw new Error('The payment amount is outside the supported range.');
  }
  return minorUnits;
}

export async function razorpayRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const { keyId, keySecret } = getRazorpayCredentials();
  let response;
  try {
    const url = path.startsWith('v2/') ? `${ROUTE_API_URL}/${path}` : `${API_URL}/${path}`;
    response = await fetch(url, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store',
    });
  } catch (cause) {
    const error = new Error('Unable to reach Razorpay.', { cause });
    error.networkFailure = true;
    throw error;
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Razorpay returned an invalid response.');
  }
  if (!response.ok) {
    const error = new Error(result.error?.description || `Razorpay request failed (${response.status}).`);
    error.statusCode = response.status;
    throw error;
  }
  return result;
}

export function verifyHmacSignature(payload, signature, secret) {
  if (!secret || typeof signature !== 'string' || !/^[a-f\d]{64}$/i.test(signature)) {
    return false;
  }
  const expected = createHmac('sha256', secret).update(payload).digest();
  const received = Buffer.from(signature, 'hex');
  return timingSafeEqual(expected, received);
}
