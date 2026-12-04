const CATEGORY_ICONS = [
  [/website|portfolio|e-commerce/i, '◩'],
  [/mobile|app/i, '▣'],
  [/dashboard/i, '▥'],
  [/ui kit/i, '✦'],
  [/source|code/i, '</>'],
];

export default function ProductPreview({ product, className = '' }) {
  const icon = CATEGORY_ICONS.find(([category]) => category.test(product.category))?.[1] || '✧';

  return (
    <div className={`product-preview ${className}`}>
      {product.productImage
        ? <img className="product-image" src={product.productImage} alt={`${product.title} preview`} loading="lazy" />
        : <><span className="product-placeholder-icon" aria-hidden="true">{icon}</span><div className="preview-window"><span /><span /><span /></div></>}
      {product.badge && <span className="preview-badge">{product.badge}</span>}
    </div>
  );
}
