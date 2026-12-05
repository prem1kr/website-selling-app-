'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBuyerMarketplace, setBuyerCart, setBuyerCartError, setMarketplaceField, toggleBuyerFavorite } from '../../../lib/features/buyer/buyerSlice';
import { addBuyerCartProductId } from '../../../lib/features/buyer/cartStorage';
import { formatCurrency } from '../../../lib/currency';

export default function BuyerMarketplace() {
  const dispatch = useDispatch();
  const { products, favorites, cartProductIds, cartHydrated, cartError, marketplaceStatus, marketplaceError, favoritesError, marketplaceUi } = useSelector((state) => state.buyer);
  const { query, category, price, sort, videoPreview } = marketplaceUi;
  const favoriteIds = favorites.map((product) => product.id);
  const categories=['All products','Websites','Mobile apps','Dashboards','UI kits','Source code'];

  useEffect(() => {
    dispatch(fetchBuyerMarketplace());
  }, [dispatch]);

  const filtered=useMemo(()=>products.filter(p=>{
    if(p.status!=='Published')return false;
    const matchesSearch=`${p.title} ${p.category} ${p.description}`.toLowerCase().includes(query.toLowerCase());
    const aliases={Websites:'Portfolio','Mobile apps':'Mobile app',Dashboards:'Dashboard','UI kits':'UI Kit','Source code':'Dashboard'};
    const matchesCategory=category==='All products'||p.category.toLowerCase().includes((aliases[category]||category).toLowerCase());
    const matchesPrice=price==='Any price'||(price==='Under ₹4,600'&&p.price<4600)||(price==='₹4,600 – ₹9,200'&&p.price>=4600&&p.price<=9200)||(price==='Over ₹9,200'&&p.price>9200);
    return matchesSearch&&matchesCategory&&matchesPrice;
  }).sort((a,b)=>sort==='Price: low to high'?a.price-b.price:sort==='Price: high to low'?b.price-a.price:sort==='Newest'?b.id-a.id:b.sales-a.sales),[products,query,category,price,sort]);

  function updateField(field, value) {
    dispatch(setMarketplaceField({ field, value }));
  }

  function addProductToCart(productId) {
    try {
      dispatch(setBuyerCart(addBuyerCartProductId(productId)));
    } catch (error) {
      dispatch(setBuyerCartError(error.message || 'Unable to save this product to your cart.'));
    }
  }

  const error = marketplaceError || favoritesError;

  return (
    <section className="dashboard-main buyer-market-dashboard">
      <header className="buyer-market-header"><div><p>DISCOVER DIGITAL PRODUCTS</p><h1>Marketplace</h1></div><div className="buyer-market-actions"><Link className="favorite-link" href="/buyer/favorites">♡ Favorites <span>{favorites.length}</span></Link><Link className="cart-link" href="/cart">Cart <span>{cartHydrated ? cartProductIds.length : '…'}</span></Link></div></header>

      <section className="buyer-market-tools">
        <div className="buyer-market-searchbox"><span>⌕</span><input value={query} onChange={e=>updateField('query',e.target.value)} placeholder="Search products, categories, or descriptions..."/></div>
        <select className="filter-select" value={price} onChange={e=>updateField('price',e.target.value)}><option>Any price</option><option>Under ₹4,600</option><option>₹4,600 – ₹9,200</option><option>Over ₹9,200</option></select>
        <select className="filter-select" value={sort} onChange={e=>updateField('sort',e.target.value)}><option>Popular</option><option>Newest</option><option>Price: low to high</option><option>Price: high to low</option></select>
      </section>

      <section className="buyer-category-strip">
        {categories.map(item=><button key={item} className={category===item?'active':''} onClick={()=>updateField('category',item)}>{item}</button>)}
      </section>

      <div className="buyer-results-meta"><p><strong>{filtered.length}</strong> products found</p>{query&&<button onClick={()=>updateField('query','')}>Clear search ×</button>}</div>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      {cartError&&<p className="empty-state" role="alert">{cartError}</p>}

      <section className="buyer-market-grid">
        {marketplaceStatus==='loading'&&<p className="empty-state">Loading products…</p>}
        {filtered.map((product,i)=><article className="buyer-product-card" key={product.id}>
          <Link href={`/product/${product.id}`} className={`buyer-product-preview preview-${i+1}`}>{product.productImage&&<img className="buyer-product-image" src={product.productImage} alt={`${product.title} preview`} />}<span className="preview-badge">{product.badge}</span><div className="preview-window"><span/><span/><span/></div></Link>
          <button className={`buyer-favorite-button ${favoriteIds.includes(product.id)?'saved':''}`} onClick={()=>dispatch(toggleBuyerFavorite(product))} title="Toggle favorite">{favoriteIds.includes(product.id)?'♥':'♡'}</button>
          {product.demoVideo&&<button className="buyer-demo-button" type="button" onClick={()=>updateField('videoPreview',product)}>▶ Watch demo</button>}
          <div className="buyer-product-info"><p>{product.category} · {product.seller}</p><Link href={`/product/${product.id}`}><h2>{product.title}</h2></Link><div className="buyer-product-rating"><span>★ {Number(product.rating||0).toFixed(1)} ({product.reviewCount||0})</span><span>{product.sales} sales</span></div><div className="buyer-product-bottom"><strong>{product.freeApkDownload ? 'FREE APK' : formatCurrency(product.price, product.currency)}</strong><div>{product.freeApkDownload ? <a href={`/api/products/${product.id}/download`}>↓ Download</a> : <><Link href={`/checkout?product=${product.id}`}>Buy now</Link><button className={`mini-cart${cartProductIds.includes(String(product.id)) ? ' added' : ''}`} type="button" onClick={() => addProductToCart(String(product.id))} title={cartProductIds.includes(String(product.id)) ? 'Already in cart' : 'Add to cart'} aria-label={cartProductIds.includes(String(product.id)) ? `${product.title} is in your cart` : `Add ${product.title} to cart`}>{cartProductIds.includes(String(product.id)) ? '✓' : '＋'}</button></>}</div></div></div>
        </article>)}
        {marketplaceStatus==='succeeded'&&filtered.length===0&&<p className="empty-state">No products match these filters.</p>}
      </section>
      {videoPreview&&<div className="modal-backdrop" role="presentation" onClick={()=>updateField('videoPreview',null)}><section className="buyer-video-modal" role="dialog" aria-modal="true" aria-label={`${videoPreview.title} demo video`} onClick={event=>event.stopPropagation()}><header><h2>{videoPreview.title} — demo</h2><button type="button" aria-label="Close demo video" onClick={()=>updateField('videoPreview',null)}>×</button></header><video src={videoPreview.demoVideo} controls autoPlay playsInline /></section></div>}
    </section>
  );
}
