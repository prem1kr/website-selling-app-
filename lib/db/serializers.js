import { convertToInr } from '../currency.js';
import { isPublicApkDownload } from '../product-apk.js';

export function serializeProduct(product, { includeDownloadFiles = false } = {}) {
  const value = typeof product.toObject === 'function' ? product.toObject() : product;
  return {
    ...value,
    price: convertToInr(value.price, value.currency || 'USD'),
    sourceFile: includeDownloadFiles ? value.sourceFile || '' : '',
    appFile: includeDownloadFiles ? value.appFile || '' : '',
    readmeFile: includeDownloadFiles ? value.readmeFile || '' : '',
    freeApkDownload: isPublicApkDownload(value),
    id: String(value._id),
    _id: undefined,
    __v: undefined,
    sellerId: value.sellerId ? String(value.sellerId) : null,
    currency: 'INR',
  };
}

export function serializeOrder(order) {
  const value = typeof order.toObject === 'function' ? order.toObject() : order;
  return {
    ...value,
    id: String(value._id),
    _id: undefined,
    __v: undefined,
    buyerId: String(value.buyerId),
    sellerId: value.sellerId ? String(value.sellerId) : null,
    productId: String(value.productId),
  };
}
