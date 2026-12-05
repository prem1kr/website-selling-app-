'use client';

import { useState } from 'react';

const CATEGORY_ICONS = [
  [/website|portfolio|e-commerce/i, '◩'],
  [/mobile|app/i, '▣'],
  [/dashboard/i, '▥'],
  [/ui kit/i, '✦'],
  [/source|code/i, '</>'],
];

export default function ProductPreview({ product, className = '' }) {
  const icon = CATEGORY_ICONS.find(([category]) => category.test(product.category))?.[1] || '✧';
  const [imageFailed, setImageFailed] = useState(false);
  const productImage = typeof product.productImage === 'string' ? product.productImage.trim() : '';
  const showImage = productImage && !imageFailed;

  return (
    <div className={`product-preview ${className}`}>
      {showImage
        ? <img className="product-image" src={productImage} alt={`${product.title} preview`} loading="lazy" onError={() => setImageFailed(true)} />
        : <><span className="product-placeholder-icon" aria-hidden="true">{icon}</span><div className="preview-window"><span /><span /><span /></div></>}
      {product.badge && <span className="preview-badge">{product.badge}</span>}
    </div>
  );
}
