import test from 'node:test';
import assert from 'node:assert/strict';
import { isApkFileName, isPublicApkDownload } from '../lib/product-apk.js';
import { serializeProduct } from '../lib/db/serializers.js';

const publicApk = {
  status: 'Published',
  category: 'Mobile app',
  price: 0,
  appFile: 'https://res.cloudinary.com/demo/raw/upload/app.apk',
  appFileName: 'app.apk',
  publicApkDownload: true,
};

test('only published, zero-price APK listings are publicly downloadable', () => {
  assert.equal(isPublicApkDownload(publicApk), true);
  assert.equal(isPublicApkDownload({ ...publicApk, price: 1 }), false);
  assert.equal(isPublicApkDownload({ ...publicApk, status: 'Review' }), false);
  assert.equal(isPublicApkDownload({ ...publicApk, appFileName: 'app.aab' }), false);
  assert.equal(isPublicApkDownload({ ...publicApk, publicApkDownload: false }), false);
});

test('APK filenames are recognized case-insensitively', () => {
  assert.equal(isApkFileName('release.APK'), true);
  assert.equal(isApkFileName('release.aab'), false);
  assert.equal(isApkFileName(''), false);
});

test('public product serialization exposes download availability without the file URL', () => {
  const serialized = serializeProduct({ _id: 'app-id', ...publicApk });
  assert.equal(serialized.freeApkDownload, true);
  assert.equal(serialized.appFile, '');
});
