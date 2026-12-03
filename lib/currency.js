export const USD_TO_INR_RATE = 92;

export function formatCurrency(amount, currency = 'INR') {
  const value = Number(amount);
  const code = String(currency).toUpperCase();
  if (!Number.isFinite(value) || !/^[A-Z]{3}$/.test(code)) {
    throw new TypeError('A valid amount and currency are required.');
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function groupAmountsByCurrency(items, amountField = 'amount') {
  const totals = new Map();
  for (const item of items) {
    const currency = String(item.currency || 'INR').toUpperCase();
    totals.set(currency, (totals.get(currency) || 0) + Number(item[amountField] || 0));
  }
  return Array.from(totals, ([currency, amount]) => ({ currency, amount }));
}

export function formatCurrencyGroups(groups) {
  const totals = new Map();
  for (const { currency, amount } of groups) {
    const code = String(currency).toUpperCase();
    totals.set(code, (totals.get(code) || 0) + Number(amount || 0));
  }
  return Array.from(totals, ([currency, amount]) => formatCurrency(amount, currency)).join(' · ');
}
