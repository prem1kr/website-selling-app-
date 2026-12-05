export function isApkFileName(fileName) {
  return typeof fileName === 'string' && /\.apk$/i.test(fileName.trim());
}

export function isPublicApkDownload(product) {
  return Boolean(
    product?.publicApkDownload
    && product.status === 'Published'
    && product.category?.trim().toLowerCase() === 'mobile app'
    && Number(product.price) === 0
    && product.appFile
    && isApkFileName(product.appFileName),
  );
}
