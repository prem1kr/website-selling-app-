'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CloudinaryUpload from '../../../../components/CloudinaryUpload';

export default function AdminAddProduct() {
  const [saved,setSaved]=useState(false);
  const [error,setError]=useState('');
  const [saving,setSaving]=useState(false);
  const [status,setStatus]=useState('Review');
  const [assets,setAssets]=useState({});
  const router=useRouter();

  async function submitProduct(event){
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const lines=(name)=>String(form.get(name)||'').split('\n').map(value=>value.trim()).filter(Boolean);
    const product={
      title:String(form.get('title')).trim(),
      description:String(form.get('description')).trim(),
      category:String(form.get('category')),
      price:Number(form.get('price')),
      version:String(form.get('version')||'1.0.0'),
      status,
      demoUrl:String(form.get('demoUrl')||''),
      sourceFile:assets.sourceFile?.url||'',
      productImage:assets.productImage?.url||'',
      demoVideo:assets.demoVideo?.url||'',
      fileSize:String(form.get('fileSize')||(assets.sourceFile?`${(assets.sourceFile.bytes/(1024*1024)).toFixed(1)} MB`:'')),
      tech:lines('tech'),
      features:lines('features'),
      includes:lines('includes'),
      seller:'Vendo Administrator',
      sales:0,
      rating:0,
      badge:'',
      lastUpdated:new Date().toLocaleDateString(),
      previewImages:[],
    };
    setSaving(true);
    setError('');
    try{
      const response=await fetch('/api/products',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(product)});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||'Unable to save product.');
      setSaved(true);
      setTimeout(()=>router.push('/admin/products'),600);
    }catch(submitError){
      setError(submitError.message||'Unable to save product.');
      setSaving(false);
    }
  }

  return (
    <section className="dashboard-main admin-add-product">
      <header className="dashboard-header"><div><p>PRODUCT CONTROL</p><h1>Add new product</h1></div><Link className="secondary-action" href="/admin/products">Cancel</Link></header>

      <form className="admin-product-form" onSubmit={submitProduct}>
        <div className="admin-form-main">
          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>01</span><div><p>BASIC INFORMATION</p><h2>Product details</h2></div></div>
            <div className="admin-form-fields">
              <label className="full-field">Product name<input name="title" required placeholder="For example: Nova Analytics Dashboard" /></label>
              <label className="full-field">Short description<textarea name="description" required placeholder="Describe what customers receive..." /></label>
              <label>Category<select name="category" defaultValue="" required><option value="" disabled>Select category</option><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI Kit</option><option>Source code</option><option>E-commerce</option><option>Portfolio</option></select></label>
              <label>Price (USD)<input name="price" type="number" min="1" required placeholder="49" /></label>
              <label>Version<input name="version" defaultValue="1.0.0" /></label>
              <label>Status<select value={status} onChange={event=>setStatus(event.target.value)}><option>Review</option><option>Published</option><option>Draft</option></select></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>02</span><div><p>DEMO & DOWNLOADS</p><h2>Package details</h2></div></div>
            <div className="admin-form-fields">
              <label>Live demo URL<input name="demoUrl" type="url" placeholder="https://your-demo.com" /></label>
              <label>Package file size<input name="fileSize" placeholder="84 MB" /></label>
              <label className="full-field">Source code file<CloudinaryUpload className="admin-upload-box" accept=".zip,.rar,.7z" icon="⇧" title="Upload ZIP file" hint="Maximum file size: 500 MB" onUpload={(file)=>setAssets(current=>({...current,sourceFile:file}))} /></label>
              <label className="full-field">Technologies<textarea name="tech" placeholder={'Next.js\nReact\nNode.js'} /></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>03</span><div><p>PREVIEW MEDIA</p><h2>Product image & demo video</h2></div></div>
            <div className="admin-media-grid">
              <label>Product image<CloudinaryUpload className="admin-media-upload" accept="image/*" icon="＋" title="Upload product image" hint="PNG or JPG · 16:9 recommended" showPreview onUpload={(file)=>setAssets(current=>({...current,productImage:file}))} /></label>
              <label>Demo video<CloudinaryUpload className="admin-media-upload" accept="video/*" icon="▶" title="Upload demo video" hint="MP4 or WebM · Maximum 500 MB" onUpload={(file)=>setAssets(current=>({...current,demoVideo:file}))} /></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>04</span><div><p>LISTING CONTENT</p><h2>Features & package</h2></div></div>
            <div className="admin-form-fields">
              <label className="full-field">Product features — one per line<textarea name="features" placeholder={'Responsive interface\nSecure checkout\nAdmin dashboard'} /></label>
              <label className="full-field">What is included — one per line<textarea name="includes" placeholder={'Complete source code\nDocumentation\nLifetime updates'} /></label>
            </div>
          </section>
        </div>

        <aside className="admin-form-sidebar">
          <section className="panel admin-form-card">
            <div className="admin-form-heading"><div><p>PUBLISHING</p><h2>Submission status</h2></div></div>
            <div className="admin-status-preview"><span className={status==='Published'?'status':status==='Draft'?'status suspended':'status review'}>{status}</span><p>{status==='Published'?'This product will be visible immediately.':status==='Draft'?'The product will remain private as a draft.':'The product will enter the moderation queue.'}</p></div>
          </section>
          <section className="panel admin-form-card"><div className="admin-form-heading"><div><p>CHECKLIST</p><h2>Before publishing</h2></div></div><ul className="admin-checklist"><li>Clear product name</li><li>Working live demo</li><li>Complete source ZIP</li><li>Preview image and video</li><li>Useful feature description</li></ul></section>
          {error&&<p className="auth-error" role="alert">{error}</p>}
          <button className="primary-action admin-submit-button" type="submit" disabled={saving}>{saving?'Saving…':status==='Draft'?'Save draft':'Submit product'}</button>
        </aside>
      </form>

      {saved&&<div className="profile-toast">✓ Product {status==='Draft'?'saved as draft':'submitted successfully'}</div>}
    </section>
  );
}
