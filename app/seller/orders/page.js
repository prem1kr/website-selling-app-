'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import { fetchSellerOrders, setOrdersFilterField } from '../../../lib/features/seller/sellerSlice';
import { formatCurrency, formatCurrencyGroups, groupAmountsByCurrency } from '../../../lib/currency';

export default function SellerOrders() {
  const dispatch = useDispatch();
  const { orders, ordersStatus, ordersError, ordersFilter } = useSelector((state) => state.seller);

  useEffect(() => {
    dispatch(fetchSellerOrders());
  }, [dispatch]);

  const paidOrders=orders.filter(order=>order.status==='paid');
  const revenue=groupAmountsByCurrency(paidOrders);

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>CUSTOMER ORDERS</p><h1>User purchases</h1></div></header>
      <section className="metric-grid order-metrics">
        <article><p>Total orders</p><h2>{orders.length}</h2><span>All order statuses</span></article>
        <article><p>Customers</p><h2>{new Set(paidOrders.map(order=>order.buyerEmail)).size}</h2><span>Completed purchases</span></article>
        <article><p>Revenue</p><h2>{formatCurrencyGroups(revenue)||formatCurrency(0)}</h2><span>Paid orders in recent activity</span></article>
        <article><p>Pending</p><h2>{orders.filter(order=>order.status==='pending').length}</h2><span>Awaiting payment</span></article>
      </section>
      {ordersError&&<p className="empty-state" role="alert">{ordersError}</p>}
      <section className="panel seller-table-panel">
        <FilterToolbar placeholder="Search customer or product..." rowSelector=".purchase-table-row" searchLabel="Search orders" options={["paid","pending","failed"]} optionLabel="All orders" query={ordersFilter.query} filter={ordersFilter.filter} refreshKey={`${ordersStatus}:${orders.length}`} onQueryChange={(value) => dispatch(setOrdersFilterField({ field: 'query', value }))} onFilterChange={(value) => dispatch(setOrdersFilterField({ field: 'filter', value }))} />
        <div className="purchase-table-head"><span>Customer</span><span>Product</span><span>Order ID</span><span>Date</span><span>Amount</span><span>Status</span></div>
        {orders.map(order=><div className="purchase-table-row" key={order.id}><span className="product-name"><i className="row-avatar">{order.buyer?.[0]||'B'}</i><b>{order.buyer||'Buyer'}<small>{order.buyerEmail}</small></b></span><span>{order.product}</span><span>#{order.id.slice(-8).toUpperCase()}</span><span>{new Date(order.createdAt).toLocaleDateString()}</span><span><strong>{formatCurrency(order.amount,order.currency)}</strong></span><span className={order.status==='paid'?'status':order.status==='failed'?'status suspended':'status review'}>{order.status}</span></div>)}
        {ordersStatus==='loading'&&<p className="empty-state">Loading orders…</p>}
        {!ordersError&&ordersStatus==='succeeded'&&orders.length===0&&<p className="empty-state">No product sales yet.</p>}
      </section>
    </section>
  );
}
