'use client';

import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function AdminSellers() {
  const [sellers,setSellers]=useState([]);
  const [error,setError]=useState('');

  useEffect(()=>{
    Promise.all([fetch('/api/admin/users?role=seller'),fetch('/api/products?mine=1')])
      .then(async([usersResponse,productsResponse])=>{
        const usersResult=await usersResponse.json();
        const productsResult=await productsResponse.json();
        if(!usersResponse.ok)throw new Error(usersResult.error||'Unable to load sellers.');
        if(!productsResponse.ok)throw new Error(productsResult.error||'Unable to load seller products.');
        const productsBySeller=new Map();
        for(const product of productsResult.data){
          const current=productsBySeller.get(product.sellerId)||{count:0,sales:0,revenue:0};
          current.count+=1;
          current.sales+=product.sales||0;
          current.revenue+=(product.sales||0)*(product.price||0);
          if(product.sellerId)productsBySeller.set(product.sellerId,current);
        }
        setSellers(usersResult.data.map(user=>({...user,...(productsBySeller.get(user.id)||{count:0,sales:0,revenue:0})})));
      })
      .catch(loadError=>setError(loadError.message||'Unable to load sellers.'));
  },[]);

  async function toggleActive(seller){
    try{
      const response=await fetch('/api/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:seller.id,isActive:!seller.isActive})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to update seller.');
      setSellers(current=>current.map(item=>item.id===seller.id?{...item,...result.user}:item));
    }catch(updateError){setError(updateError.message||'Unable to update seller.');}
  }

  const activeCount=sellers.filter(seller=>seller.isActive).length;
  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER MANAGEMENT</p><h1>Marketplace sellers</h1></div></header>
      <section className="metric-grid"><article><p>Total sellers</p><h2>{sellers.length}</h2><span>Registered seller accounts</span></article><article><p>Active</p><h2>{activeCount}</h2><span>Enabled accounts</span></article><article><p>Published products</p><h2>—</h2><span>See product moderation</span></article><article><p>Gross seller sales</p><h2>${sellers.reduce((sum,seller)=>sum+seller.revenue,0).toFixed(2)}</h2><span>Based on paid product sales</span></article></section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search sellers..." rowSelector=".admin-seller-row" searchLabel="Search sellers" options={["Active","Suspended"]} optionLabel="All status" />
        <div className="admin-seller-head"><span>Seller</span><span>Products</span><span>Sales</span><span>Revenue</span><span>Status</span><span>Actions</span></div>
        {sellers.map(seller=><div className="admin-seller-row" key={seller.id}><span className="product-name"><i className="row-avatar">{seller.name[0]}</i><b>{seller.displayName||seller.name}<small>{seller.email}</small></b></span><span>{seller.count}</span><span>{seller.sales}</span><span>${seller.revenue.toFixed(2)}</span><span className={seller.isActive?'status':'status suspended'}>{seller.isActive?'Active':'Suspended'}</span><span className="row-actions"><button className="delete-action" onClick={()=>toggleActive(seller)}>{seller.isActive?'Suspend':'Activate'}</button></span></div>)}
        {!error&&sellers.length===0&&<p className="empty-state">No sellers have registered yet.</p>}
      </section>
    </section>
  );
}
