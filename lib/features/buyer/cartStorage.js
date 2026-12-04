export const BUYER_CART_STORAGE_KEY = 'codevalt_buyer_cart';

function normalizeProductIds(productIds) {
  if (!Array.isArray(productIds) || productIds.some((id) => typeof id !== 'string' || !id.trim())) {
    throw new Error('Saved cart data is invalid.');
  }
  return [...new Set(productIds.map((id) => id.trim()))];
}

export function readBuyerCartProductIds() {
  const storedCart = window.localStorage.getItem(BUYER_CART_STORAGE_KEY);
  if (!storedCart) return [];

  let productIds;
  try {
    productIds = JSON.parse(storedCart);
  } catch {
    throw new Error('Saved cart data could not be read.');
  }
  return normalizeProductIds(productIds);
}

export function writeBuyerCartProductIds(productIds) {
  const normalizedIds = normalizeProductIds(productIds);
  window.localStorage.setItem(BUYER_CART_STORAGE_KEY, JSON.stringify(normalizedIds));
  return normalizedIds;
}

export function addBuyerCartProductId(productId) {
  const id = String(productId || '').trim();
  if (!id) throw new Error('A valid product is required.');

  const productIds = readBuyerCartProductIds();
  if (productIds.includes(id)) return productIds;
  return writeBuyerCartProductIds([...productIds, id]);
}

export function removeBuyerCartProductId(productId) {
  const productIds = readBuyerCartProductIds();
  return writeBuyerCartProductIds(productIds.filter((id) => id !== String(productId)));
}
