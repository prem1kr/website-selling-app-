import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBuyerCartProductId,
  readBuyerCartProductIds,
  removeBuyerCartProductId,
  writeBuyerCartProductIds,
} from '../lib/features/buyer/cartStorage.js';

function withBrowserStorage(callback) {
  const previousWindow = globalThis.window;
  const values = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => values.get(key) || null,
      setItem: (key, value) => values.set(key, value),
    },
  };
  try {
    callback(values);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
}

test('cart storage counts unique products and persists add/remove actions', () => {
  withBrowserStorage((values) => {
    assert.deepEqual(writeBuyerCartProductIds(['product-a', 'product-a']), ['product-a']);
    assert.deepEqual(addBuyerCartProductId('product-a'), ['product-a']);
    assert.deepEqual(addBuyerCartProductId('product-b'), ['product-a', 'product-b']);
    assert.deepEqual(removeBuyerCartProductId('product-a'), ['product-b']);
    assert.deepEqual(readBuyerCartProductIds(), ['product-b']);
    assert.equal(values.size, 1);
  });
});

test('cart storage reports corrupted saved data instead of hiding it', () => {
  withBrowserStorage((values) => {
    values.set('codevalt_buyer_cart', '{invalid');
    assert.throws(readBuyerCartProductIds, /Saved cart data could not be read/);
  });
});
