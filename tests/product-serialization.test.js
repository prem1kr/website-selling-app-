import test from 'node:test';
import assert from 'node:assert/strict';
import { serializeProduct } from '../lib/db/serializers.js';

const product = {
  _id: 'product-id',
  sellerId: 'seller-id',
  price: 100,
  currency: 'INR',
  sourceFile: 'https://res.cloudinary.com/demo/raw/upload/source.zip',
  appFile: 'https://res.cloudinary.com/demo/raw/upload/app.apk',
  readmeFile: 'https://res.cloudinary.com/demo/raw/upload/README.md',
};

test('product download URLs are only included for authorized product views', () => {
  const publicProduct = serializeProduct(product);
  assert.equal(publicProduct.sourceFile, '');
  assert.equal(publicProduct.appFile, '');
  assert.equal(publicProduct.readmeFile, '');

  const manageableProduct = serializeProduct(product, { includeDownloadFiles: true });
  assert.equal(manageableProduct.sourceFile, product.sourceFile);
  assert.equal(manageableProduct.appFile, product.appFile);
  assert.equal(manageableProduct.readmeFile, product.readmeFile);
});
