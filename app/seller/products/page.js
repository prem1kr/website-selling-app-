'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import FilterToolbar from '../../../components/FilterToolbar';

export default function SellerProducts() {
  const [products,setProducts]=useState([]);
  const [editing,setEditing]=useState(null);
  const [deleting,setDeleting]=useState(null);
  const [toast,setToast]=useState('');
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/products?mine=1').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load products.');
      setProducts(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load products.'));
  },[]);

  function showToast(message){setToast(message);setTimeout(()=>setToast(''),2200);}
  async function saveProduct(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const listValue=(name)=>String(form.get(name)||'').split('\n').map(item=>item.trim()).filter(Boolean);
    const updatedProduct={
      title:String(form.get('title')),
      category:String(form.get('category')),
      price:Number(form.get('price')),
      status:String(form.get('status')),
      description:String(form.get('description')),
      badge:String(form.get('badge')),
      demoUrl:String(form.get('demoUrl')),
      sourceFile:String(form.get('sourceFile')),
      productImage:String(form.get('productImage')),
      demoVideo:String(form.get('demoVideo')),
      version:String(form.get('version')),
      fileSize:String(form.get('fileSize')),
      tech:listValue('tech'),
      features:listValue('features'),
      includes:listValue('includes')
    };
    try{
      const response=await fetch(`/api/products/${editing.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(updatedProduct)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save product.');
      setProducts(current=>current.map(product=>product.id===editing.id?{...product,...result.data,sales:product.sales,revenue:product.revenue}:product));
      setEditing(null);setError('');showToast('All product details saved');
    }catch(saveError){setError(saveError.message||'Unable to save product.');}
  }
  async function deleteProduct(){
    try{
      const response=await fetch(`/api/products/${deleting.id}`,{method:'DELETE'});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to delete product.');
      setProducts(current=>current.filter(product=>product.id!==deleting.id));
      setDeleting(null);setError('');showToast('Product deleted');
    }catch(deleteError){setError(deleteError.message||'Unable to delete product.');}
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCTS</p><h1>All products</h1></div><Link className="primary-action" href="/seller/add-product">＋ Add new product</Link></header>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel seller-table-panel">
        <FilterToolbar placeholder="Search products..." rowSelector=".product-table-row" searchLabel="Search products" options={["Published","Review"]} optionLabel="All status" />
        <div className="product-table-head"><span>Product</span><span>Status</span><span>Price</span><span>Sales</span><span>Revenue</span><span>Actions</span></div>
        {products.map((product, i) => (
          <div className="product-table-row" key={product.id}>
            <span className="product-name"><span className={`table-thumb seller-product-thumb preview-${i+1}`}>{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}</span> <b>{product.title}<small>{product.category}{product.demoVideo&&<> · <a className="product-demo-link" href={product.demoVideo} target="_blank" rel="noreferrer">Watch demo ↗</a></>}</small></b></span>
            <span><b className={product.status === 'Published' ? 'status' : 'status review'}>{product.status}</b></span>
            <span>${product.price}</span><span>{product.sales}</span><span>${Number(product.revenue||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
            <span className="row-actions"><button type="button" title="Edit product" onClick={()=>setEditing(product)}>Edit</button><button type="button" className="delete-action" title="Delete product" onClick={()=>setDeleting(product)}>Delete</button></span>
          </div>
        ))}
        {products.length===0&&<p className="empty-state">No products remain in this account.</p>}
      </section>

      {editing&&<div className="modal-backdrop" role="presentation"><form className="edit-modal full-edit-modal" onSubmit={saveProduct} role="dialog" aria-modal="true" aria-label="Edit product"><div className="edit-modal-header"><div><p>EDIT PRODUCT</p><h2>{editing.title}</h2></div><button type="button" onClick={()=>setEditing(null)} aria-label="Close">×</button></div>
        <div className="edit-modal-scroll">
          <div className="edit-section-title"><span>01</span><div><p>BASIC INFORMATION</p><h3>Product details</h3></div></div>
          <div className="edit-modal-fields"><label>Product name<input name="title" defaultValue={editing.title} required /></label><label>Category<select name="category" defaultValue={editing.category}><option>Dashboard</option><option>E-commerce</option><option>UI Kit</option><option>Portfolio</option><option>Website</option><option>Mobile app</option><option>Source code</option></select></label><label>Price (USD)<input name="price" type="number" min="1" defaultValue={editing.price} required /></label><label>Status<select name="status" defaultValue={editing.status}><option>Published</option><option>Review</option><option>Draft</option></select></label><label>Badge / Label<input name="badge" defaultValue={editing.badge||''} placeholder="Bestseller, New, Popular" /></label><label>Version<input name="version" defaultValue={editing.version||'1.0.0'} /></label><label className="edit-wide">Short description<textarea name="description" defaultValue={editing.description} /></label></div>

          <div className="edit-section-title"><span>02</span><div><p>DEMO & DOWNLOADS</p><h3>Package details</h3></div></div>
          <div className="edit-modal-fields"><label>Live demo URL<input name="demoUrl" type="url" defaultValue={editing.demoUrl||''} placeholder="https://your-demo.com" /></label><label>Source code file<input name="sourceFile" defaultValue={editing.sourceFile||''} placeholder="product-source.zip" /></label><label>File size<input name="fileSize" defaultValue={editing.fileSize||''} placeholder="84 MB" /></label><label>Technologies<textarea name="tech" defaultValue={(editing.tech||[]).join('\n')} placeholder={'Next.js\nReact\nNode.js'} /></label></div>

          <div className="edit-section-title"><span>03</span><div><p>PREVIEW MEDIA</p><h3>Images & video</h3></div></div>
          <div className="edit-modal-fields"><label>Product image URL<input name="productImage" defaultValue={editing.productImage||''} placeholder="https://.../preview.jpg" /></label><label>Demo video URL<input name="demoVideo" defaultValue={editing.demoVideo||''} placeholder="https://.../demo.mp4" /></label></div>

          <div className="edit-section-title"><span>04</span><div><p>LISTING CONTENT</p><h3>Features & inclusions</h3></div></div>
          <div className="edit-modal-fields"><label className="edit-wide">Product features — one per line<textarea name="features" defaultValue={(editing.features||[]).join('\n')} placeholder={'Responsive dashboard\nSecure checkout\nSource documentation'} /></label><label className="edit-wide">What is included — one per line<textarea name="includes" defaultValue={(editing.includes||[]).join('\n')} placeholder={'Complete source code\nDocumentation\nLifetime updates'} /></label></div>
        </div>
        <div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>setEditing(null)}>Cancel</button><button type="submit" className="primary-action">Save all changes</button></div></form></div>}

      {deleting&&<div className="modal-backdrop" role="presentation"><div className="delete-modal" role="dialog" aria-modal="true" aria-label="Delete product"><div className="delete-icon">×</div><p>DELETE PRODUCT</p><h2>Delete “{deleting.title}”?</h2><span>This removes the product listing and cannot be undone.</span><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>setDeleting(null)}>Cancel</button><button type="button" className="delete-confirm" onClick={deleteProduct}>Delete product</button></div></div></div>}
      {toast&&<div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
