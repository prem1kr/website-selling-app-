import CloudinaryUpload from './CloudinaryUpload';
import { MAX_PRODUCT_GALLERY_IMAGES } from '../lib/product-gallery';

export default function ProductImageGalleryUpload({
  images = [],
  uploadState,
  onUploadStateChange,
  onUpload,
  onRemove,
  uploadClassName,
}) {
  const remainingSlots = MAX_PRODUCT_GALLERY_IMAGES - images.length;

  return (
    <div className="product-gallery-upload">
      {images.length > 0 && (
        <div className="product-gallery-upload-list">
          {images.map((image, index) => (
            <div className="product-gallery-upload-item" key={`${image.url}-${index}`}>
              <img src={image.url} alt={image.name || `Product image ${index + 1}`} />
              <button type="button" aria-label={`Remove product image ${index + 1}`} onClick={() => onRemove(index)}>×</button>
              <span>{index === 0 ? 'Cover' : `Image ${index + 1}`}</span>
            </div>
          ))}
        </div>
      )}
      {remainingSlots > 0 && (
        <CloudinaryUpload
          className={uploadClassName}
          accept="image/*"
          multiple
          maxFiles={remainingSlots}
          icon="＋"
          title="Upload product images"
          hint={`Select up to ${remainingSlots} more images · ${MAX_PRODUCT_GALLERY_IMAGES} total`}
          uploadState={uploadState}
          onUploadStateChange={onUploadStateChange}
          onUpload={onUpload}
        />
      )}
      <p className="product-gallery-upload-hint">{images.length} of {MAX_PRODUCT_GALLERY_IMAGES} images · First image is the cover</p>
    </div>
  );
}
