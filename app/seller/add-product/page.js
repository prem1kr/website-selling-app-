'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import CloudinaryUpload from '../../../components/CloudinaryUpload';

export default function AddProduct() {
  const router = useRouter();
  const formRef = useRef(null);
  const [assets, setAssets] = useState({});
  const [uploadingAssets, setUploadingAssets] = useState({});
  const [sourceUploadError, setSourceUploadError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isUploading = Object.values(uploadingAssets).some(Boolean);

  async function saveProduct(formElement, status) {
    if (isUploading) {
      setError('Wait for all file uploads to finish before saving the product.');
      return;
    }

    const form = new FormData(formElement);
    const product = {
      title: String(form.get('title') || '').trim(),
      description: String(form.get('description') || '').trim(),
      category: String(form.get('category') || ''),
      price: Number(form.get('price')) || 0,
      demoUrl: String(form.get('demoUrl') || '').trim(),
      sourceFile: assets.sourceFile?.url || '',
      productImage: assets.productImage?.url || '',
      demoVideo: assets.demoVideo?.url || '',
      sales: 0,
      rating: 0,
      status,
      badge: status === 'Review' ? 'New' : '',
      seller: 'Pixelcraft Studio',
      version: '1.0.0',
      fileSize: assets.sourceFile ? `${(assets.sourceFile.bytes / (1024 * 1024)).toFixed(1)} MB` : '',
      tech: [],
      features: [],
      includes: [],
      previewImages: [],
    };

    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save product.');
      router.push('/seller/products');
    } catch (saveError) {
      setError(saveError.message || 'Unable to save product.');
      setSaving(false);
    }
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER STUDIO</p><h1>Add a new product</h1></div><button className="secondary-action" type="button" disabled={saving||isUploading} onClick={() => {
        if (formRef.current) saveProduct(formRef.current, 'Draft');
      }}>Save draft</button></header>
      <div className="form-layout">
        <form ref={formRef} className="panel product-form" onSubmit={(event) => {
          event.preventDefault();
          saveProduct(event.currentTarget, 'Review');
        }}>
          <div className="form-section"><h2>Basic information</h2><label>Product name<input name="title" required placeholder="For example: Nova Analytics Dashboard" /></label><label>Short description<textarea name="description" required placeholder="Describe what customers receive..." /></label><div className="form-grid"><label>Category<select name="category" defaultValue="" required><option value="" disabled>Select category</option><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI kit</option><option>Source code</option></select></label><label>Price (USD)<input name="price" type="number" min="0" step="0.01" required placeholder="49" /></label></div></div>
          <div className="form-section"><h2>Demo & downloads</h2><label>Live demo URL<input name="demoUrl" type="url" placeholder="https://your-demo.com" /></label><label>Source code file<CloudinaryUpload className="upload-box" accept=".zip,.rar,.7z" icon="⇧" title="Upload ZIP file" hint="Maximum file size: 500 MB" onUpload={(file) => {setAssets((current) => ({ ...current, sourceFile: file }));setSourceUploadError('');}} onUploadError={(message)=>setSourceUploadError(message)} onUploadingChange={(uploading) => {setUploadingAssets((current) => ({ ...current, sourceFile: uploading }));if(uploading)setSourceUploadError('');}} /></label>{sourceUploadError&&<p className="auth-error" role="alert">Source code upload failed: {sourceUploadError}</p>}{assets.sourceFile&&<p className="upload-success" role="status">Source file ready: {assets.sourceFile.name} ({(assets.sourceFile.bytes/(1024*1024)).toFixed(1)} MB)</p>}</div>
          <div className="form-section"><h2>Preview media</h2><div className="media-grid"><CloudinaryUpload className="media-upload" accept="image/*" icon="＋" title="Product image" hint="PNG or JPG · 16:9 recommended" showPreview onUpload={(file) => setAssets((current) => ({ ...current, productImage: file }))} onUploadingChange={(uploading) => setUploadingAssets((current) => ({ ...current, productImage: uploading }))} /><CloudinaryUpload className="media-upload" accept="video/*" icon="▶" title="Demo video" hint="MP4 or WebM · Maximum 500 MB" onUpload={(file) => setAssets((current) => ({ ...current, demoVideo: file }))} onUploadingChange={(uploading) => setUploadingAssets((current) => ({ ...current, demoVideo: uploading }))} /></div></div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-action form-submit" type="submit" disabled={saving||isUploading}>{isUploading?'Wait for uploads…':saving?'Submitting…':'Submit for review'}</button>
        </form>
        <aside className="panel form-help"><p>LISTING CHECKLIST</p><h2>Before publishing</h2><ul><li>Use clear screenshots</li><li>Add a working demo</li><li>Upload the complete source</li><li>Write a useful description</li></ul><div className="help-status"><span>Listing quality</span><strong>Good start</strong><div><i/></div></div></aside>
      </div>
    </section>
  );
}
