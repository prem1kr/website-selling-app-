import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PRODUCT_GALLERY_IMAGES, normalizeProductGalleryImages } from '../lib/product-gallery.js';

test('product gallery normalizes, deduplicates, and caps image URLs', () => {
  const images = normalizeProductGalleryImages(
    [' image-1.jpg ', 'image-2.jpg', 'image-2.jpg', 'image-3.jpg', 'image-4.jpg', 'image-5.jpg', 'image-6.jpg'],
    'image-1.jpg',
  );

  assert.deepEqual(images, ['image-1.jpg', 'image-2.jpg', 'image-3.jpg', 'image-4.jpg', 'image-5.jpg']);
  assert.equal(images.length, MAX_PRODUCT_GALLERY_IMAGES);
});
