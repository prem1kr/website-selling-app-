'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import FilterToolbar from '../../../components/FilterToolbar';
import CloudinaryUpload from '../../../components/CloudinaryUpload';
import { MAX_PRODUCT_README_BYTES } from '../../../lib/product-readme';
import { formatCurrency, formatCurrencyGroups } from '../../../lib/currency';
import {
  clearDeletingSellerProduct,
  closeSellerProductEdit,
  deleteSellerProduct,
  dismissSellerToast,
  fetchSellerProducts,
  openSellerProductEdit,
  setDeletingSellerProduct,
  setProductFilterField,
  setSellerProductEditField,
  updateSellerProduct,
} from '../../../lib/features/seller/sellerSlice';

export default function SellerProducts() {
  const dispatch = useDispatch();
  const [readmeUploading, setReadmeUploading] = useState(false);
  const {
    products,
    productsStatus,
    productsError,
    productFilter,
    editingProductId,
    productEditForm,
    deletingProduct,
    productSaving,
    productError,
    toast,
  } = useSelector((state) => state.seller);
  const editing = products.find((product) => product.id === editingProductId);

  useEffect(() => {
    dispatch(fetchSellerProducts());
  }, [dispatch]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => dispatch(dismissSellerToast()), 2200);
    return () => clearTimeout(timer);
  }, [dispatch, toast]);

  function saveProduct(event) {
    event.preventDefault();
    if (readmeUploading) return;
    dispatch(updateSellerProduct({ id: editingProductId, form: productEditForm }));
  }

  function removeProduct() {
    if (deletingProduct) dispatch(deleteSellerProduct(deletingProduct));
  }

  function changeEditField(event) {
    dispatch(setSellerProductEditField({ field: event.target.name, value: event.target.value }));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCTS</p><h1>All products</h1></div><Link className="primary-action" href="/seller/add-product">＋ Add new product</Link></header>
      {(productsError||productError)&&<p className="empty-state" role="alert">{productError||productsError}</p>}
      <section className="panel seller-table-panel">
        <FilterToolbar placeholder="Search products..." rowSelector=".product-table-row" searchLabel="Search products" options={["Published","Review"]} optionLabel="All status" query={productFilter.query} filter={productFilter.filter} refreshKey={`${productsStatus}:${products.length}`} onQueryChange={(value) => dispatch(setProductFilterField({ field: 'query', value }))} onFilterChange={(value) => dispatch(setProductFilterField({ field: 'filter', value }))} />
        <div className="product-table-head"><span>Product</span><span>Status</span><span>Price</span><span>Sales</span><span>Revenue</span><span>Actions</span></div>
        {products.map((product, i) => (
          <div className="product-table-row" key={product.id}>
            <span className="product-name"><span className={`table-thumb seller-product-thumb preview-${i+1}`}>{product.productImage&&<img src={product.productImage} alt={`${product.title} preview`} />}</span> <b>{product.title}<small>{product.category}{product.demoVideo&&<> · <a className="product-demo-link" href={product.demoVideo} target="_blank" rel="noreferrer">Watch demo ↗</a></>}</small></b></span>
            <span><b className={product.status === 'Published' ? 'status' : 'status review'}>{product.status}</b></span>
            <span>{formatCurrency(product.price, product.currency)}</span><span>{product.sales}</span><span>{formatCurrencyGroups(product.revenueByCurrency || [{ currency: product.currency || 'INR', amount: product.revenue || 0 }])}</span>
            <span className="row-actions"><button type="button" title="Edit product" onClick={()=>dispatch(openSellerProductEdit(product))}>Edit</button><button type="button" className="delete-action" title="Delete product" onClick={()=>dispatch(setDeletingSellerProduct(product))}>Delete</button></span>
          </div>
        ))}
        {productsStatus==='loading'&&<p className="empty-state">Loading products…</p>}
        {productsStatus==='succeeded'&&products.length===0&&<p className="empty-state">No products remain in this account.</p>}
      </section>

      {editing&&productEditForm&&<div className="modal-backdrop" role="presentation"><form className="edit-modal full-edit-modal" onSubmit={saveProduct} role="dialog" aria-modal="true" aria-label="Edit product"><div className="edit-modal-header"><div><p>EDIT PRODUCT</p><h2>{editing.title}</h2></div><button type="button" onClick={()=>dispatch(closeSellerProductEdit())} aria-label="Close" disabled={readmeUploading}>×</button></div>
        <div className="edit-modal-scroll">
          <div className="edit-section-title"><span>01</span><div><p>BASIC INFORMATION</p><h3>Product details</h3></div></div>
          <div className="edit-modal-fields"><label>Product name<input name="title" value={productEditForm.title} onChange={changeEditField} required /></label><label>Category<select name="category" value={productEditForm.category} onChange={changeEditField}><option>Dashboard</option><option>E-commerce</option><option>UI Kit</option><option>Portfolio</option><option>Website</option><option>Mobile app</option><option>Source code</option></select></label><label>Price ({editing.currency || 'USD'})<input name="price" type="number" min="1" step="0.01" value={productEditForm.price} onChange={changeEditField} required /></label><label>Status<select name="status" value={productEditForm.status} onChange={changeEditField}><option>Published</option><option>Review</option><option>Draft</option></select></label><label>Badge / Label<input name="badge" value={productEditForm.badge} onChange={changeEditField} placeholder="Bestseller, New, Popular" /></label><label>Version<input name="version" value={productEditForm.version} onChange={changeEditField} /></label><label className="edit-wide">Short description<textarea name="description" value={productEditForm.description} onChange={changeEditField} /></label></div>

          <div className="edit-section-title"><span>02</span><div><p>DEMO & DOWNLOADS</p><h3>Package details</h3></div></div>
          <div className="edit-modal-fields"><label>Live demo URL<input name="demoUrl" type="url" value={productEditForm.demoUrl} onChange={changeEditField} placeholder="https://your-demo.com" /></label><label>Source code file<input name="sourceFile" value={productEditForm.sourceFile} onChange={changeEditField} placeholder="product-source.zip" /></label><label>File size<input name="fileSize" value={productEditForm.fileSize} onChange={changeEditField} placeholder="84 MB" /></label><label>Technologies<textarea name="tech" value={productEditForm.tech} onChange={changeEditField} placeholder={'Next.js\nReact\nNode.js'} /></label></div>
          <div className="edit-section-title"><span>03</span><div><p>SETUP DOCUMENTATION</p><h3>README.md for buyers</h3></div></div>
          <div className="edit-modal-fields"><label className="edit-wide">README.md file<CloudinaryUpload className="upload-box" accept=".md,text/markdown" allowedExtensions={['.md']} maxFileSize={MAX_PRODUCT_README_BYTES} maxFileSizeLabel="2 MB" icon="⇧" title="Upload README.md" hint="Markdown setup guide · Maximum file size: 2 MB" onUploadingChange={setReadmeUploading} onUpload={(file) => dispatch(setSellerProductEditField({ field: 'readmeFile', value: file.url }))} />{productEditForm.readmeFile&&<span className="upload-success">README.md is set for this product. <button type="button" className="readme-remove" disabled={readmeUploading} onClick={() => dispatch(setSellerProductEditField({ field: 'readmeFile', value: '' }))}>Remove</button></span>}</label></div>

          <div className="edit-section-title"><span>04</span><div><p>PREVIEW MEDIA</p><h3>Images & video</h3></div></div>
          <div className="edit-modal-fields"><label>Product image URL<input name="productImage" value={productEditForm.productImage} onChange={changeEditField} placeholder="https://.../preview.jpg" /></label><label>Demo video URL<input name="demoVideo" value={productEditForm.demoVideo} onChange={changeEditField} placeholder="https://.../demo.mp4" /></label></div>

          <div className="edit-section-title"><span>05</span><div><p>LISTING CONTENT</p><h3>Features & inclusions</h3></div></div>
          <div className="edit-modal-fields"><label className="edit-wide">Product features — one per line<textarea name="features" value={productEditForm.features} onChange={changeEditField} placeholder={'Responsive dashboard\nSecure checkout\nSource documentation'} /></label><label className="edit-wide">What is included — one per line<textarea name="includes" value={productEditForm.includes} onChange={changeEditField} placeholder={'Complete source code\nDocumentation\nLifetime updates'} /></label></div>
        </div>
        <div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>dispatch(closeSellerProductEdit())} disabled={readmeUploading}>Cancel</button><button type="submit" className="primary-action" disabled={productSaving||readmeUploading}>{readmeUploading?'Uploading README…':productSaving?'Saving…':'Save all changes'}</button></div></form></div>}

      {deletingProduct&&<div className="modal-backdrop" role="presentation"><div className="delete-modal" role="dialog" aria-modal="true" aria-label="Delete product"><div className="delete-icon">×</div><p>DELETE PRODUCT</p><h2>Delete “{deletingProduct.title}”?</h2><span>This removes the product listing and cannot be undone.</span><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={()=>dispatch(clearDeletingSellerProduct())}>Cancel</button><button type="button" className="delete-confirm" onClick={removeProduct} disabled={productSaving}>{productSaving?'Deleting…':'Delete product'}</button></div></div></div>}
      {toast&&<div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
