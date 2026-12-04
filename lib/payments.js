export function toRefundPaise(value) {
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const paise = Math.round(amount * 100);
  if (!Number.isSafeInteger(paise) || paise < 100 || Math.abs(amount * 100 - paise) > 0.000001) return null;
  return paise;
}
