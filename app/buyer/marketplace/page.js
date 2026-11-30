'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

export default function BuyerMarketplace() {
  const [products,setProducts]=useState([]);
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('All products');
  const [price,setPrice]=useState('Any price');
  const [sort,setSort]=useState('Popular');
  const [favorites,setFavorites]=useState([]);
  const [videoPreview,setVideoPreview]=useState(null);
  const categories=['All products','Websites','Mobile apps','Dashboards','UI kits','Source code'];

  useEffect(()=>{
    fetch('/api/products').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load products.');
      setProducts(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load products.'));
    fetch('/api/favorites').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load favorites.');
      setFavorites(result.data.map(product=>product.id));
    }).catch(favoriteError=>setError(favoriteError.message||'Unable to load favorites.'));
  },[]);

  const filtered=useMemo(()=>products.filter(p=>{
    if(p.status!=='Published')return false;
    const matchesSearch=`${p.title} ${p.category} ${p.description}`.toLowerCase().includes(query.toLowerCase());
    const aliases={Websites:'Portfolio','Mobile apps':'UI Kit',Dashboards:'Dashboard','UI kits':'UI Kit','Source code':'Dashboard'};
    const matchesCategory=category==='All products'||p.category.toLowerCase().includes((aliases[category]||category).toLowerCase());
    const matchesPrice=price==='Any price'||(price==='Under $50'&&p.price<50)||(price==='$50 – $100'&&p.price>=50&&p.price<=100)||(price==='Over $100'&&p.price>100);
    return matchesSearch&&matchesCategory&&matchesPrice;
  }).sort((a,b)=>sort==='Price: low to high'?a.price-b.price:sort==='Price: high to low'?b.price-a.price:sort==='Newest'?b.id-a.id:b.sales-a.sales),[products,query,category,price,sort]);

  async function toggleFavorite(id){
    const removing=favorites.includes(id);
    const response=await fetch('/api/favorites',{method:removing?'DELETE':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId:id})});
    const result=await response.json();
    if(!response.ok){setError(result.error||'Unable to update favorites.');return;}
    setFavorites(current=>removing?current.filter(item=>item!==id):[...current,id]);
  }

  return (
    <section className="dashboard-main buyer-market-dashboard">
      <header className="buyer-market-header"><div><p>DISCOVER DIGITAL PRODUCTS</p><h1>Marketplace</h1></div><div className="buyer-market-actions"><Link className="favorite-link" href="/buyer/favorites">♡ Favorites <span>{favorites.length}</span></Link><Link className="cart-link" href="/cart">Cart <span>1</span></Link></div></header>

      <section className="buyer-market-tools">
        <div className="buyer-market-searchbox"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search products, categories, or descriptions..."/></div>
        <select className="filter-select" value={price} onChange={e=>setPrice(e.target.value)}><option>Any price</option><option>Under $50</option><option>$50 – $100</option><option>Over $100</option></select>
        <select className="filter-select" value={sort} onChange={e=>setSort(e.target.value)}><option>Popular</option><option>Newest</option><option>Price: low to high</option><option>Price: high to low</option></select>
      </section>

      <section className="buyer-category-strip">
        {categories.map(item=><button key={item} className={category===item?'active':''} onClick={()=>setCategory(item)}>{item}</button>)}
      </section>

      <div className="buyer-results-meta"><p><strong>{filtered.length}</strong> products found</p>{query&&<button onClick={()=>setQuery('')}>Clear search ×</button>}</div>
      {error&&<p className="empty-state" role="alert">{error}</p>}

      <section className="buyer-market-grid">
        {filtered.map((product,i)=><article className="buyer-product-card" key={product.id}>
          <Link href={`/product/${product.id}`} className={`buyer-product-preview preview-${i+1}`}>{product.productImage&&<img className="buyer-product-image" src={product.productImage} alt={`${product.title} preview`} />}<span className="preview-badge">{product.badge}</span><div className="preview-window"><span/><span/><span/></div></Link>
          <button className={`buyer-favorite-button ${favorites.includes(product.id)?'saved':''}`} onClick={()=>toggleFavorite(product.id)} title="Toggle favorite">{favorites.includes(product.id)?'♥':'♡'}</button>
          {product.demoVideo&&<button className="buyer-demo-button" type="button" onClick={()=>setVideoPreview(product)}>▶ Watch demo</button>}
          <div className="buyer-product-info"><p>{product.category} · {product.seller}</p><Link href={`/product/${product.id}`}><h2>{product.title}</h2></Link><div className="buyer-product-rating"><span>★ {Number(product.rating||0).toFixed(1)} ({product.reviewCount||0})</span><span>{product.sales} sales</span></div><div className="buyer-product-bottom"><strong>${product.price}</strong><div><Link href={`/checkout?product=${product.id}`}>Buy now</Link><Link className="mini-cart" href={`/cart?product=${product.id}`} title="Add to cart">＋</Link></div></div></div>
        </article>)}
        {filtered.length===0&&<p className="empty-state">No products match these filters.</p>}
      </section>
      {videoPreview&&<div className="modal-backdrop" role="presentation" onClick={()=>setVideoPreview(null)}><section className="buyer-video-modal" role="dialog" aria-modal="true" aria-label={`${videoPreview.title} demo video`} onClick={event=>event.stopPropagation()}><header><h2>{videoPreview.title} — demo</h2><button type="button" aria-label="Close demo video" onClick={()=>setVideoPreview(null)}>×</button></header><video src={videoPreview.demoVideo} controls autoPlay playsInline /></section></div>}
    </section>
  );
}
