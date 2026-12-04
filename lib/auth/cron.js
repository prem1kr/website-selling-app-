import { timingSafeEqual } from 'node:crypto';

export function hasValidCronAuthorization(request) {
  const expected = process.env.CRON_SECRET;
  const authorization = request.headers.get('authorization');
  const supplied = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!expected || !supplied) return false;

  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length
    && timingSafeEqual(expectedBytes, suppliedBytes);
}
