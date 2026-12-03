'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchBuyerFavorites, removeBuyerFavorite, setListFilterField } from '../../../lib/features/buyer/buyerSlice';
import { formatCurrency } from '../../../lib/currency';

export default function BuyerFavorites() {
  const dispatch = useDispatch();
  const { favorites: products, favoritesStatus, favoritesError, listFilters } = useSelector((state) => state.buyer);
  const filter = listFilters.favorites;

  useEffect(() => {
    dispatch(fetchBuyerFavorites());
  }, [dispatch]);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SAVED ITEMS</p><h1>Favorites</h1></div></header>
      <FilterToolbar placeholder="Search favorites..." rowSelector=".favorite-card" searchLabel="Search favorites" options={["Dashboard","E-commerce","UI Kit","Portfolio"]} optionLabel="All categories" query={filter.query} filter={filter.filter} refreshKey={`${favoritesStatus}:${products.length}`} onQueryChange={(value) => dispatch(setListFilterField({ list: 'favorites', field: 'query', value }))} onFilterChange={(value) => dispatch(setListFilterField({ list: 'favorites', field: 'filter', value }))} />
      {favoritesError&&<p className="empty-state" role="alert">{favoritesError}</p>}
      <section className="favorite-grid">
        {products.map((product,i)=><article className="panel favorite-card" key={product.id}><div className={`download-preview preview-${i+1}`}>{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}<button className="favorite-remove" title="Remove favorite" onClick={()=>dispatch(removeBuyerFavorite(product.id))}>♥</button><span className="preview-badge">{product.badge}</span></div><div className="download-info"><p>{product.category}</p><h2>{product.title}</h2><div><span>★ {product.rating}</span><strong>{formatCurrency(product.price, product.currency)}</strong></div><Link className="secondary-action" href={`/product/${product.id}`}>View product</Link></div></article>)}
        {favoritesStatus==='loading'&&<p className="empty-state">Loading favorites…</p>}
        {!favoritesError&&favoritesStatus==='succeeded'&&products.length===0&&<p className="empty-state">No favorites saved yet.</p>}
      </section>
    </section>
  );
}
