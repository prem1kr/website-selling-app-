export const MAX_PRODUCT_GALLERY_IMAGES = 5;

export function normalizeProductGalleryImages(images, primaryImage = '') {
  const normalized = [];
  const candidates = [primaryImage, ...(Array.isArray(images) ? images : [])];

  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue;
    const url = candidate.trim().slice(0, 2000);
    if (!url || normalized.includes(url)) continue;
    normalized.push(url);
    if (normalized.length === MAX_PRODUCT_GALLERY_IMAGES) break;
  }

  return normalized;
}
