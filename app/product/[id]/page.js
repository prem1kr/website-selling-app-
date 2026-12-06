'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import BrandLogo from '../../../components/BrandLogo';
import { formatCurrency } from '../../../lib/currency';
import { normalizeProductGalleryImages } from '../../../lib/product-gallery';

const ROLE_HOME = {
  buyer: '/buyer',
  seller: '/seller',
  admin: '/admin',
};

export default function ProductDetail() {
  const { id } = useParams();
  const [product,setProduct]=useState(null);
  const [account,setAccount]=useState(null);
  const [accountStatus,setAccountStatus]=useState('checking');
  const [reviews,setReviews]=useState([]);
  const [reviewsError,setReviewsError]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [activeImageIndex,setActiveImageIndex]=useState(0);
  const { cartProductIds, cartHydrated } = useSelector((state) => state.buyer);

  useEffect(()=>{
    let active = true;
    setAccountStatus('checking');
    fetch(`/api/products/${id}`).then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Product not found.');
      if (!active) return;
      setActiveImageIndex(0);
      setProduct(result.data);
    }).catch(loadError=>{ if (active) setError(loadError.message||'Unable to load product.'); }).finally(()=>{ if (active) setLoading(false); });
    fetch(`/api/reviews?productId=${id}`).then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load reviews.');
      if (!active) return;
      setReviews(result.data);
    }).catch(loadError=>{ if (active) setReviewsError(loadError.message||'Unable to load reviews.'); });
    fetch('/api/auth/me', { cache: 'no-store' }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to verify your account.');
      if (!active) return;
      setAccount(result.user);
      setAccountStatus('checked');
    }).catch(() => {
      if (active) setAccountStatus('unavailable');
    });
    return () => { active = false; };
  },[id]);

  const galleryImages = product ? normalizeProductGalleryImages(product.galleryImages, product.productImage) : [];
  const activeImage = galleryImages[activeImageIndex] || galleryImages[0];

  if(loading)return <main className="store-page"><p className="empty-state">Loading product…</p></main>;
  if (!product || product.status !== 'Published') {
    return <main className="store-page"><p className="empty-state">{error||'This product is unavailable.'}</p><Link href="/marketplace">Return to marketplace</Link></main>;
  }

  return (
    <main className="store-page">
      <header className="market-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Marketplace</Link><Link href="/buyer/favorites">Favorites</Link><Link href="/seller">Sell</Link></nav>
        <div className="nav-actions">
          {accountStatus === 'checked' && (account
            ? <Link href={ROLE_HOME[account.role] || '/'}>My account</Link>
            : <Link href="/signin">Sign in</Link>)}
          {accountStatus === 'unavailable' && <span title="Could not verify your account right now.">Account status unavailable</span>}
          <Link className="pill-dark" href="/cart">Cart {cartHydrated ? `(${cartProductIds.length})` : ''}</Link>
        </div>
      </header>

      <section className="detail-layout">
        <div className="detail-gallery">
          <div className={`detail-main preview-${product.id}`}>{activeImage&&<img className="detail-product-image" src={activeImage} alt={`${product.title} preview ${activeImageIndex + 1}`} />}<span className="preview-badge">{product.badge}</span>{!activeImage&&<div className="detail-window"><i/><i/><i/><i/></div>}</div>
          {galleryImages.length > 1 && <div className="detail-thumbs" aria-label="Product images">{galleryImages.map((image,index)=><button type="button" className={index===activeImageIndex?'active':''} key={image} aria-label={`View product image ${index+1}`} aria-pressed={index===activeImageIndex} onClick={()=>setActiveImageIndex(index)}><img src={image} alt="" /></button>)}</div>}
          {product.demoUrl && <a className="demo-button" href={product.demoUrl} target="_blank" rel="noreferrer">▶ Open live product demo</a>}
        </div>

        <aside className="purchase-card">
          <p className="detail-category">{product.category}</p>
          <h1>{product.title}</h1>
          <div className="detail-rating"><span>★ {Number(product.rating||0).toFixed(1)} ({product.reviewCount||0} reviews)</span><span>{product.sales} sales</span><span>v{product.version}</span></div>
          <p className="detail-description">{product.description}</p>
          <div className="seller-line"><div className="avatar">{product.seller?.[0] || 'C'}</div><div><small>Created by</small><strong>{product.seller || 'codeVALT seller'}</strong></div><b>✓</b></div>
          <div className="detail-price"><span>{product.freeApkDownload ? 'Free Android APK' : 'One-time purchase'}</span><strong>{product.freeApkDownload ? 'FREE' : formatCurrency(product.price, product.currency)}</strong></div>
          {product.freeApkDownload
            ? <><a className="buy-button" href={`/api/products/${product.id}/download`}>↓ Download free APK</a><p className="apk-install-note">Only install APKs you trust. Open this file on Android and follow your device’s installation prompts.</p></>
            : <><Link className="buy-button" href={`/checkout?product=${product.id}`}>Buy now</Link><Link className="cart-button" href={`/cart?product=${product.id}`}>＋ Add to cart</Link></>}
          <div className="purchase-trust">{product.freeApkDownload ? <><span>✓ Direct APK download</span><span>✓ Android device required</span><span>✓ Only install apps you trust</span></> : <><span>✓ Instant download</span><span>✓ Lifetime updates</span><span>✓ Secure checkout</span></>}</div>
        </aside>
      </section>

      <section className="detail-content">
        <article><p className="overline">ABOUT THIS PRODUCT</p><h2>Everything you need to launch faster.</h2><p>{product.description}</p><div className="feature-grid">{(product.features||[]).map(feature=><div key={feature}><span>✓</span>{feature}</div>)}</div></article>
        <aside><h3>What’s included</h3>{(product.includes||[]).map(item=><div className="include-row" key={item}><span>＋</span>{item}</div>)}</aside>
      </section>

      <section className="tech-strip"><div><p>Technology</p><strong>{(product.tech||[]).join(' · ')}</strong></div><div><p>File size</p><strong>{product.fileSize}</strong></div><div><p>Last update</p><strong>{product.lastUpdated}</strong></div><div><p>License</p><strong>Personal & commercial</strong></div></section>

      <section className="product-reviews">
        <div className="review-section-heading"><div><p className="overline">BUYER FEEDBACK</p><h2>Customer reviews</h2></div><strong>★ {Number(product.rating||0).toFixed(1)} · {product.reviewCount||0} reviews</strong></div>
        {reviewsError&&<p className="empty-state" role="alert">{reviewsError}</p>}
        <div className="review-list">
          {reviews.map(review=><article className="panel review-card public-review" key={review.id}><div className="review-card-heading"><div><h3>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}</h3><p>By {review.buyer||'Verified buyer'} · {new Date(review.createdAt).toLocaleDateString()}</p></div></div><p className="review-copy">{review.text}</p>{review.sellerResponse&&<p className="seller-response"><strong>Seller response:</strong> {review.sellerResponse}</p>}</article>)}
          {!reviewsError&&reviews.length===0&&<p className="empty-state">No reviews yet. Verified buyers can share feedback after purchase.</p>}
        </div>
      </section>
    </main>
  );
}
