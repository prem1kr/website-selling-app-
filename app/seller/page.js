'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSellerDashboard } from '../../lib/features/seller/sellerSlice';
import { convertToInr, formatCurrency, formatCurrencyGroups } from '../../lib/currency';

export default function SellerDashboard() {
  const dispatch = useDispatch();
  const { products, orders, profile, overview, dashboardStatus, dashboardError } = useSelector((state) => state.seller);

  useEffect(() => {
    dispatch(fetchSellerDashboard());
  }, [dispatch]);

  const topProducts=[...products].sort((a,b)=>b.sales-a.sales).slice(0,3);
  const publishedProductCount=products.filter(product=>product.status==='Published').length;
  const monthly=overview?.monthly||[];
  const monthlyRevenue=monthly.map((month)=>({...month,amount:month.amountsByCurrency.reduce((total,item)=>total+convertToInr(item.amount,item.currency),0)}));
  const maxMonthlyRevenue=Math.max(...monthlyRevenue.map(month=>month.amount),0);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER STUDIO</p><h1>Good morning, {profile?.name||'Seller'}</h1></div><Link className="primary-action" href="/seller/add-product">＋ Add new product</Link></header>
      {dashboardError&&<p className="empty-state" role="alert">{dashboardError}</p>}
      {profile?.sellerApproved===false&&<p className="empty-state" role="status">Your seller account is awaiting administrator approval. You can prepare drafts, but products cannot be published yet.</p>}
      <section className="metric-grid">
        <article><p>Total revenue</p><h2>{overview?(formatCurrencyGroups(overview.revenueByCurrency)||formatCurrency(0)):'—'}</h2><span>From paid orders</span></article>
        <article><p>Total sales</p><h2>{overview?overview.sales:'—'}</h2><span>Completed orders</span></article>
        <article><p>Published products</p><h2>{dashboardStatus==='succeeded'?publishedProductCount:'—'}</h2><span>{products.length} total listings</span></article>
        <article><p>Pending review</p><h2>{products.filter(product=>product.status==='Review').length}</h2><span>Awaiting approval</span></article>
      </section>
      <section className="dashboard-grid" id="products">
        <article className="panel revenue-panel"><div className="panel-heading"><div><p>Revenue</p><h2>Paid sales</h2></div><span>Monthly · INR · last 12 months</span></div><div className="chart" role="img" aria-label="Monthly INR revenue from paid sales for the last 12 months"><div className="chart-lines"><span/><span/><span/><span/></div><div className="bars">{monthlyRevenue.map(month=><i key={month.key} title={`${month.label}: ${formatCurrency(month.amount)} · ${month.sales} paid sales`} aria-label={`${month.label}: ${formatCurrency(month.amount)}, ${month.sales} paid sales`} style={{height:maxMonthlyRevenue?`${(month.amount/maxMonthlyRevenue)*82}%`:'0%'}}/> )}</div><div className="chart-months">{monthly.map(month=><span key={month.key}>{month.label}</span>)}</div></div></article>
        <article className="panel products-panel"><div className="panel-heading"><div><p>Top products</p><h2>Performance</h2></div></div>{topProducts.map(product=><div className="mini-product" key={product.id}><div className="mini-thumb">{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}</div><div><strong>{product.title}</strong><span>{product.sales} paid sales</span></div><b>{formatCurrencyGroups(product.revenueByCurrency||[{currency:product.currency||'INR',amount:product.revenue||0}])||formatCurrency(0,product.currency)}</b></div>)}{dashboardStatus==='succeeded'&&topProducts.length===0&&<p className="empty-state">Add a product to get started.</p>}</article>
      </section>
      <section className="panel orders-panel latest-orders-panel" id="orders">
        <div className="panel-heading"><div><p>Recent sales</p><h2>Latest orders</h2></div><Link href="/seller/orders">View all</Link></div>
        <div className="latest-orders-scroll">
          <table className="latest-orders-table" aria-label="Latest orders">
            <thead>
              <tr><th scope="col">Customer</th><th scope="col">Product</th><th scope="col">Order ID</th><th scope="col">Date</th><th scope="col">Amount</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id}>
                  <td><span className="latest-order-customer"><i className="row-avatar">{order.buyer?.[0] || 'B'}</i><span><b>{order.buyer || 'Buyer'}</b><small>{order.buyerEmail}</small></span></span></td>
                  <td>{order.product}</td>
                  <td>#{order.id.slice(-8).toUpperCase()}</td>
                  <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td><strong>{formatCurrency(order.amount, order.currency)}</strong></td>
                  <td><span className={`latest-order-status ${order.status}`}>{order.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {dashboardStatus === 'loading' && orders.length === 0 && <p className="latest-orders-empty">Loading latest orders…</p>}
          {dashboardStatus === 'succeeded' && orders.length === 0 && <p className="latest-orders-empty">No sales yet.</p>}
        </div>
      </section>
    </section>
  );
}
