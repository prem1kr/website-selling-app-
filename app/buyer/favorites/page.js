'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import FilterToolbar from '../../../components/FilterToolbar';

export default function BuyerFavorites() {
  const [products,setProducts]=useState([]);
  const [error,setError]=useState('');

  async function loadFavorites(){
    const response=await fetch('/api/favorites');
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'Unable to load favorites.');
    setProducts(result.data);
  }

  useEffect(()=>{loadFavorites().catch(loadError=>setError(loadError.message||'Unable to load favorites.'));},[]);

  async function removeFavorite(productId){
    try{
      const response=await fetch('/api/favorites',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to remove favorite.');
      setProducts(current=>current.filter(product=>product.id!==productId));
    }catch(removeError){setError(removeError.message||'Unable to remove favorite.');}
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SAVED ITEMS</p><h1>Favorites</h1></div></header>
      <FilterToolbar placeholder="Search favorites..." rowSelector=".favorite-card" searchLabel="Search favorites" options={["Dashboard","E-commerce","UI Kit","Portfolio"]} optionLabel="All categories" />
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="favorite-grid">
        {products.map((product,i)=><article className="panel favorite-card" key={product.id}><div className={`download-preview preview-${i+1}`}>{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}<button className="favorite-remove" title="Remove from favorites" onClick={()=>removeFavorite(product.id)}>♥</button><span className="preview-badge">{product.badge}</span></div><div className="download-info"><p>{product.category}</p><h2>{product.title}</h2><div><span>★ {product.rating}</span><strong>${product.price}</strong></div><Link className="secondary-action" href={`/product/${product.id}`}>View product</Link></div></article>)}
        {!error&&products.length===0&&<p className="empty-state">No favorites saved yet.</p>}
      </section>
    </section>
  );
}
