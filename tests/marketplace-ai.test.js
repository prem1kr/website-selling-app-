import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFallbackAnswer,
  findMarketplaceMatches,
  getMarketplaceProductsById,
  getMarketplaceQuickReply,
} from '../lib/marketplace-ai.js';
import {
  normalizeNotificationAudiences,
  parseNotificationDraft,
} from '../lib/notifications/ai-draft.js';

const product = {
  id: 'template-id',
  title: 'Studio storefront',
  seller: 'Creator One',
  category: 'Websites',
  description: 'A storefront for independent brands.',
  price: 2400,
  currency: 'INR',
  rating: 4.8,
  reviewCount: 12,
  sales: 30,
  status: 'Published',
  badge: 'Popular',
  version: '2.1.0',
  fileSize: '18 MB',
  lastUpdated: '2026-10-01',
  demoUrl: 'https://example.com/demo',
  demoVideo: 'https://example.com/demo.mp4',
  productImage: 'https://example.com/cover.jpg',
  galleryImages: ['https://example.com/screen.jpg'],
  freeApkDownload: false,
  tech: ['Next.js', 'MongoDB'],
  features: ['Product search', 'Cart'],
  includes: ['Source code', 'Setup guide'],
  sourceFile: 'https://example.com/private-source.zip',
  appFile: 'https://example.com/private-app.apk',
  readmeFile: 'https://example.com/private-readme',
};

test('AI product matches include public listing details but exclude download URLs', () => {
  const [match] = findMarketplaceMatches([product], 'Does this include a setup guide?');

  assert.equal(match.version, '2.1.0');
  assert.equal(match.fileSize, '18 MB');
  assert.deepEqual(match.tech, ['Next.js', 'MongoDB']);
  assert.deepEqual(match.features, ['Product search', 'Cart']);
  assert.deepEqual(match.includes, ['Source code', 'Setup guide']);
  assert.equal(match.demoUrl, product.demoUrl);
  assert.equal(match.sourceFile, undefined);
  assert.equal(match.appFile, undefined);
  assert.equal(match.readmeFile, undefined);
});

test('AI product matching searches listing technology and included items', () => {
  const unrelated = { ...product, id: 'other', title: 'Minimal portfolio', tech: ['HTML'], includes: [] };
  const matches = findMarketplaceMatches([unrelated, product], 'Next.js MongoDB setup guide');

  assert.equal(matches[0].id, product.id);
});

test('AI does not recommend unrelated listings for a missing dashboard category', () => {
  const matches = findMarketplaceMatches([product], 'Can you suggest any dashboard app?');

  assert.deepEqual(matches, []);
  assert.match(buildFallbackAnswer('dashboard app', matches), /couldn’t find a published dashboard listing/i);
});

test('AI excludes popular but irrelevant products from UI kit recommendations', () => {
  const mobileApp = { ...product, id: 'mobile-id', category: 'Mobile app', title: 'Meeting scheduler', rating: 5 };
  const uiKit = { ...product, id: 'ui-kit-id', category: 'UI kit', title: 'Reusable interface kit' };
  const matches = findMarketplaceMatches([mobileApp, uiKit], 'Show me a UI kit');

  assert.deepEqual(matches.map((match) => match.id), [uiKit.id]);
  assert.match(getMarketplaceQuickReply('I want to know about UI kit'), /collection of reusable interface elements/);
});

test('AI answers greetings and common site questions without catalog access', () => {
  assert.match(getMarketplaceQuickReply('Hi'), /I’m codeVALT AI/);
  assert.match(getMarketplaceQuickReply('How do I buy a product?'), /Razorpay in INR/);
  assert.match(getMarketplaceQuickReply('What is this website built with?'), /Next\.js, React/);
});

test('AI can resolve follow-up product IDs into safe full listing details', () => {
  const [match] = getMarketplaceProductsById([product], [product.id]);

  assert.equal(match.title, product.title);
  assert.equal(match.includes[0], 'Source code');
  assert.equal(match.sourceFile, undefined);
});

test('notification draft parsing validates Gemini output and audience roles', () => {
  assert.deepEqual(
    parseNotificationDraft('```json\n{"title":"Scheduled maintenance","message":"Product uploads will be unavailable briefly."}\n```'),
    { title: 'Scheduled maintenance', message: 'Product uploads will be unavailable briefly.' },
  );
  assert.deepEqual(
    normalizeNotificationAudiences(['buyer', 'admin', 'buyer', 'unknown']),
    ['buyer', 'admin'],
  );
  assert.throws(() => parseNotificationDraft('not JSON'), /invalid draft format/i);
});
