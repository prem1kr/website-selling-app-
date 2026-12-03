export const USD_TO_INR_RATE = 92;

export function convertToInr(amount, currency = 'INR') {
  const value = Number(amount);
  const code = String(currency).toUpperCase();
  if (!Number.isFinite(value) || !['INR', 'USD'].includes(code)) {
    throw new TypeError('A valid amount and supported currency are required.');
  }
  return code === 'USD' ? Math.round(value * USD_TO_INR_RATE * 100) / 100 : value;
}

export function formatCurrency(amount, currency = 'INR') {
  const value = convertToInr(amount, currency);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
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
  const total = groups.reduce((sum, { currency, amount }) => sum + convertToInr(amount || 0, currency), 0);
  return formatCurrency(total);
}
