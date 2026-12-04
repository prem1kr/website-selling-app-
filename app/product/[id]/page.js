'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import BrandLogo from '../../../components/BrandLogo';
import { formatCurrency } from '../../../lib/currency';

export default function ProductDetail() {
  const { id } = useParams();
  const [product,setProduct]=useState(null);
  const [reviews,setReviews]=useState([]);
  const [reviewsError,setReviewsError]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const { cartProductIds, cartHydrated } = useSelector((state) => state.buyer);

  useEffect(()=>{
    fetch(`/api/products/${id}`).then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Product not found.');
      setProduct(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load product.')).finally(()=>setLoading(false));
    fetch(`/api/reviews?productId=${id}`).then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load reviews.');
      setReviews(result.data);
    }).catch(loadError=>setReviewsError(loadError.message||'Unable to load reviews.'));
  },[id]);

  if(loading)return <main className="store-page"><p className="empty-state">Loading product…</p></main>;
  if (!product || product.status !== 'Published') {
    return <main className="store-page"><p className="empty-state">{error||'This product is unavailable.'}</p><Link href="/marketplace">Return to marketplace</Link></main>;
  }

  return (
    <main className="store-page">
      <header className="market-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Marketplace</Link><Link href="/buyer/favorites">Favorites</Link><Link href="/seller">Sell</Link></nav>
        <div className="nav-actions"><Link href="/signin">Sign in</Link><Link className="pill-dark" href="/cart">Cart {cartHydrated ? `(${cartProductIds.length})` : ''}</Link></div>
      </header>

      <section className="detail-layout">
        <div className="detail-gallery">
          <div className={`detail-main preview-${product.id}`}>{product.productImage&&<img className="detail-product-image" src={product.productImage} alt={`${product.title} preview`} />}<span className="preview-badge">{product.badge}</span>{!product.productImage&&<div className="detail-window"><i/><i/><i/><i/></div>}</div>
          <div className="detail-thumbs"><button className="active preview-1"><span>Preview</span></button><button className="preview-2"><span>Dashboard</span></button><button className="preview-3"><span>Features</span></button></div>
          {product.demoUrl && <a className="demo-button" href={product.demoUrl} target="_blank" rel="noreferrer">▶ Open live product demo</a>}
        </div>

        <aside className="purchase-card">
          <p className="detail-category">{product.category}</p>
          <h1>{product.title}</h1>
          <div className="detail-rating"><span>★ {Number(product.rating||0).toFixed(1)} ({product.reviewCount||0} reviews)</span><span>{product.sales} sales</span><span>v{product.version}</span></div>
          <p className="detail-description">{product.description}</p>
          <div className="seller-line"><div className="avatar">{product.seller?.[0] || 'C'}</div><div><small>Created by</small><strong>{product.seller || 'codeVALT seller'}</strong></div><b>✓</b></div>
          <div className="detail-price"><span>One-time purchase</span><strong>{formatCurrency(product.price, product.currency)}</strong></div>
          <Link className="buy-button" href={`/checkout?product=${product.id}`}>Buy now</Link>
          <Link className="cart-button" href={`/cart?product=${product.id}`}>＋ Add to cart</Link>
          <div className="purchase-trust"><span>✓ Instant download</span><span>✓ Lifetime updates</span><span>✓ Secure checkout</span></div>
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
