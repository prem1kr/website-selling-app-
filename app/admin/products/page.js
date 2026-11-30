'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import FilterToolbar from '../../../components/FilterToolbar';

export default function AdminProducts() {
  const [products,setProducts]=useState([]);
  const [editing,setEditing]=useState(null);
  const [toast,setToast]=useState('');
  const [error,setError]=useState('');

  useEffect(()=>{
    fetch('/api/products?mine=1').then(async response=>{
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to load products.');
      setProducts(result.data);
    }).catch(loadError=>setError(loadError.message||'Unable to load products.'));
  },[]);

  async function saveProduct(event){event.preventDefault();const form=new FormData(event.currentTarget);const lines=(name)=>String(form.get(name)||'').split('\n').map(value=>value.trim()).filter(Boolean);const changes={title:String(form.get('title')),category:String(form.get('category')),price:Number(form.get('price')),status:String(form.get('status')),description:String(form.get('description')),demoUrl:String(form.get('demoUrl')),sourceFile:String(form.get('sourceFile')),productImage:String(form.get('productImage')),demoVideo:String(form.get('demoVideo')),features:lines('features'),includes:lines('includes'),tech:lines('tech'),fileSize:String(form.get('fileSize')),version:String(form.get('version'))};try{const response=await fetch(`/api/products/${editing.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to update product.');setProducts(current=>current.map(product=>product.id===editing.id?result.data:product));setEditing(null);setError('');setToast('Product details updated');setTimeout(()=>setToast(''),2200);}catch(updateError){setError(updateError.message||'Unable to update product.');}}

  async function deleteProduct(productId){try{const response=await fetch(`/api/products/${productId}`,{method:'DELETE'});const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to delete product.');setProducts(current=>current.filter(product=>product.id!==productId));setError('');}catch(deleteError){setError(deleteError.message||'Unable to delete product.');}}

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCT CONTROL</p><h1>All marketplace products</h1></div><Link className="primary-action" href="/admin/products/add">＋ Add product</Link></header>
      <section className="metric-grid"><article><p>Published</p><h2>{products.filter(product=>product.status==='Published').length}</h2><span>Live products</span></article><article><p>Pending review</p><h2>{products.filter(product=>product.status==='Review').length}</h2><span className="warning">Needs action</span></article><article><p>Rejected</p><h2>{products.filter(product=>product.status==='Rejected').length}</h2><span>Rejected products</span></article><article><p>Total sales</p><h2>{products.reduce((total,product)=>total+(product.sales||0),0).toLocaleString()}</h2><span>Across listed products</span></article></section>
      {error&&<p className="empty-state" role="alert">{error}</p>}
      <section className="panel management-table">
        <FilterToolbar placeholder="Search products..." rowSelector=".admin-product-row" searchLabel="Search products" options={["Published","Review","Dashboard","E-commerce","UI Kit","Portfolio"]} optionLabel="All status / category" />
        <div className="admin-product-head"><span>Product</span><span>Seller</span><span>Price</span><span>Sales</span><span>Status</span><span>Actions</span></div>
        {products.map((product,i)=><div className="admin-product-row" key={product.id}><span className="product-name"><span className={`table-thumb admin-product-thumb preview-${i+1}`}>{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}</span><b>{product.title}<small>{product.category}</small></b></span><span>{product.seller}</span><span>${product.price}</span><span>{product.sales}</span><span className={product.status==='Published'?'status':'status review'}>{product.status}</span><span className="admin-product-actions"><button onClick={()=>setEditing(product)}>Edit</button><button>Message</button><button className="delete-action" onClick={()=>deleteProduct(product.id)}>Delete</button></span></div>)}
      </section>

      {editing&&<div className="modal-backdrop"><form className="edit-modal full-edit-modal" onSubmit={saveProduct} role="dialog" aria-modal="true"><div className="edit-modal-header"><div><p>ADMIN PRODUCT CONTROL</p><h2>Edit {editing.title}</h2></div><button type="button" onClick={()=>setEditing(null)}>×</button></div><div className="edit-modal-scroll"><div className="edit-section-title"><span>01</span><div><p>BASIC INFORMATION</p><h3>Product details</h3></div></div><div className="edit-modal-fields"><label>Product name<input name="title" defaultValue={editing.title} required /></label><label>Category<select name="category" defaultValue={editing.category}><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI Kit</option><option>Source code</option><option>E-commerce</option><option>Portfolio</option></select></label><label>Short description<textarea name="description" defaultValue={editing.description} /></label><label>Price (USD)<input name="price" type="number" min="1" defaultValue={editing.price} required /></label><label>Status<select name="status" defaultValue={editing.status}><option>Published</option><option>Review</option><option>Draft</option><option>Rejected</option></select></label><label>Version<input name="version" defaultValue={editing.version||'1.0.0'} /></label></div><div className="edit-section-title"><span>02</span><div><p>DEMO & DOWNLOADS</p><h3>Package details</h3></div></div><div className="edit-modal-fields"><label>Live demo URL<input name="demoUrl" type="url" defaultValue={editing.demoUrl||''} placeholder="https://your-demo.com" /></label><label>Source code file<input name="sourceFile" defaultValue={editing.sourceFile||''} placeholder="product-source.zip" /></label><label>Maximum / package file size<input name="fileSize" defaultValue={editing.fileSize||''} placeholder="500 MB" /></label></div><div className="edit-section-title"><span>03</span><div><p>PREVIEW MEDIA</p><h3>Product image & demo video</h3></div></div><div className="edit-modal-fields"><label>Product image<input name="productImage" defaultValue={editing.productImage||''} placeholder="Upload or enter image URL" /></label><label>Demo video<input name="demoVideo" defaultValue={editing.demoVideo||''} placeholder="Upload or enter video URL" /></label></div><div className="edit-section-title"><span>04</span><div><p>DETAIL PAGE CONTENT</p><h3>Features and package inclusions</h3></div></div><div className="edit-modal-fields"><label>Technologies — one per line<textarea name="tech" defaultValue={(editing.tech||[]).join('\n')} /></label><label>Product features — one per line<textarea name="features" defaultValue={(editing.features||[]).join('\n')} /></label><label className="edit-wide">What is included — one per line<textarea name="includes" defaultValue={(editing.includes||[]).join('\n')} /></label></div></div><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>setEditing(null)}>Cancel</button><button type="submit" className="primary-action">Save product</button></div></form></div>}
      {toast&&<div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
