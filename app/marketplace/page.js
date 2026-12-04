'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import BrandLogo from '../../components/BrandLogo';
import { formatCurrency } from '../../lib/currency';

export default function Marketplace() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All products');
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const categories = ['All products','Websites','Mobile apps','Dashboards','UI kits','Source code'];

  useEffect(() => {
    fetch('/api/products')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load products.');
        setProducts(result.data);
      })
      .catch((loadError) => setError(loadError.message || 'Unable to load products.'));
  }, []);

  const visibleProducts = useMemo(() => products.filter((product) => {
    if (product.status !== 'Published') return false;
    const matchesQuery = `${product.title} ${product.category} ${product.description}`.toLowerCase().includes(query.toLowerCase());
    const categoryAliases = { Websites:'Portfolio', 'Mobile apps':'UI Kit', Dashboards:'Dashboard', 'UI kits':'UI Kit', 'Source code':'Dashboard' };
    const matchesCategory = category === 'All products' || product.category.toLowerCase().includes((categoryAliases[category] || category).toLowerCase());
    return matchesQuery && matchesCategory;
  }), [products, query, category]);

  return (
    <main className="site-page">
      <header className="market-nav">
        <Link className="logo" href="/" aria-label="codeVALT home"><BrandLogo /></Link>
        <nav><Link href="/marketplace">Explore</Link><Link href="#categories">Categories</Link><Link href="/seller">Sell</Link></nav>
        <div className="nav-actions"><Link href="/signin">Sign in</Link><Link className="pill-dark" href="/signup">Create account</Link></div>
      </header>

      <section className="market-hero">
        <div>
          <p className="overline">PREMIUM DIGITAL GOODS</p>
          <h1>Build faster.<br/><em>Launch better.</em></h1>
          <p>Discover production-ready websites, apps, UI kits, and source code from independent creators.</p>
          <div className="search"><span>⌕</span><input aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates, apps, UI kits..."/><button onClick={() => setQuery(query)}>Search</button></div>
        </div>
        <div className="hero-orbit"><div className="orbit-card">NEW RELEASE<br/><strong>{String(visibleProducts.length).padStart(2,'0')}</strong><span>Ready to ship</span></div></div>
      </section>

      <section className="category-strip" id="categories">
        {categories.map((item) => <button className={item === category ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}
      </section>

      <section className="product-grid">
        {error && <p className="empty-state" role="alert">{error}</p>}
        {visibleProducts.map((product, i) => (
          <Link className="product-card" href={`/product/${product.id}`} key={product.id}>
            <div className={`product-preview preview-${i + 1}`}><span className="preview-badge">{product.badge}</span><div className="preview-window"><span/><span/><span/></div></div>
            <div className="product-info"><p>{product.category}</p><h2>{product.title}</h2><div className="product-meta"><span>★ {product.rating}</span><span>{product.sales} sales</span><strong>{formatCurrency(product.price, product.currency)}</strong></div></div>
          </Link>
        ))}
        {visibleProducts.length === 0 && <p className="empty-state">No products match your search.</p>}
      </section>
    </main>
  );
}
