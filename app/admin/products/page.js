'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import FilterToolbar from '../../../components/FilterToolbar';
import { formatCurrency } from '../../../lib/currency';
import {
  clearAdminToast,
  closeAdminProductEdit,
  deleteAdminProduct,
  fetchAdminProducts,
  openAdminProductEdit,
  setAdminFilterField,
  setAdminProductEditField,
  updateAdminProduct,
} from '../../../lib/features/admin/adminSlice';

export default function AdminProducts() {
  const dispatch = useDispatch();
  const {
    products,
    productsError,
    productsFilter,
    productsStatus,
    editingProductId,
    productEditForm,
    productSavingId,
    productError,
    toast,
  } = useSelector((state) => state.admin);
  const editing = products.find((product) => product.id === editingProductId);

  useEffect(() => {
    if (productsStatus === 'idle') dispatch(fetchAdminProducts());
  }, [dispatch, productsStatus]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => dispatch(clearAdminToast()), 2200);
    return () => window.clearTimeout(timeout);
  }, [dispatch, toast]);

  function saveProduct(event) {
    event.preventDefault();
    if (editingProductId) dispatch(updateAdminProduct({ id: editingProductId, form: productEditForm }));
  }

  const setEditField = (field) => (event) => {
    dispatch(setAdminProductEditField({ field, value: event.target.value }));
  };

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>PRODUCT CONTROL</p><h1>All marketplace products</h1></div><Link className="primary-action" href="/admin/products/add">＋ Add product</Link></header>
      <section className="metric-grid"><article><p>Published</p><h2>{products.filter((product) => product.status === 'Published').length}</h2><span>Live products</span></article><article><p>Pending review</p><h2>{products.filter((product) => product.status === 'Review').length}</h2><span className="warning">Needs action</span></article><article><p>Rejected</p><h2>{products.filter((product) => product.status === 'Rejected').length}</h2><span>Rejected products</span></article><article><p>Total sales</p><h2>{products.reduce((total, product) => total + (product.sales || 0), 0).toLocaleString()}</h2><span>Across listed products</span></article></section>
      {productsError && <p className="empty-state" role="alert">{productsError}</p>}
      {productError && <p className="empty-state" role="alert">{productError}</p>}
      <section className="panel management-table">
        <FilterToolbar
          placeholder="Search products..."
          rowSelector=".admin-product-row"
          searchLabel="Search products"
          options={['Published', 'Review', 'Dashboard', 'E-commerce', 'UI Kit', 'Portfolio']}
          optionLabel="All status / category"
          query={productsFilter.query}
          filter={productsFilter.filter}
          onQueryChange={(value) => dispatch(setAdminFilterField({ group: 'productsFilter', field: 'query', value }))}
          onFilterChange={(value) => dispatch(setAdminFilterField({ group: 'productsFilter', field: 'filter', value }))}
          refreshKey={products}
        />
        <div className="admin-product-head"><span>Product</span><span>Seller</span><span>Price</span><span>Sales</span><span>Status</span><span>Actions</span></div>
        {products.map((product, index) => <div className="admin-product-row" key={product.id}><span className="product-name"><span className={`table-thumb admin-product-thumb preview-${index + 1}`}>{product.productImage && <img src={product.productImage} alt={`${product.title} preview`} />}</span><b>{product.title}<small>{product.category}</small></b></span><span>{product.seller}</span><span>{formatCurrency(product.price, product.currency)}</span><span>{product.sales}</span><span className={product.status === 'Published' ? 'status' : 'status review'}>{product.status}</span><span className="admin-product-actions"><button onClick={() => dispatch(openAdminProductEdit(product))}>Edit</button><button>Message</button><button className="delete-action" disabled={productSavingId === product.id} onClick={() => dispatch(deleteAdminProduct(product.id))}>Delete</button></span></div>)}
      </section>

      {editing && productEditForm && <div className="modal-backdrop"><form className="edit-modal full-edit-modal" onSubmit={saveProduct} role="dialog" aria-modal="true"><div className="edit-modal-header"><div><p>ADMIN PRODUCT CONTROL</p><h2>Edit {editing.title}</h2></div><button type="button" onClick={() => dispatch(closeAdminProductEdit())}>×</button></div><div className="edit-modal-scroll"><div className="edit-section-title"><span>01</span><div><p>BASIC INFORMATION</p><h3>Product details</h3></div></div><div className="edit-modal-fields"><label>Product name<input name="title" value={productEditForm.title} onChange={setEditField('title')} required /></label><label>Category<select name="category" value={productEditForm.category} onChange={setEditField('category')}><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI Kit</option><option>Source code</option><option>E-commerce</option><option>Portfolio</option></select></label><label>Short description<textarea name="description" value={productEditForm.description} onChange={setEditField('description')} /></label><label>Price ({editing.currency || 'USD'})<input name="price" type="number" min="1" step="0.01" value={productEditForm.price} onChange={setEditField('price')} required /></label><label>Status<select name="status" value={productEditForm.status} onChange={setEditField('status')}><option>Published</option><option>Review</option><option>Draft</option><option>Rejected</option></select></label><label>Version<input name="version" value={productEditForm.version} onChange={setEditField('version')} /></label></div><div className="edit-section-title"><span>02</span><div><p>DEMO & DOWNLOADS</p><h3>Package details</h3></div></div><div className="edit-modal-fields"><label>Live demo URL<input name="demoUrl" type="url" value={productEditForm.demoUrl} onChange={setEditField('demoUrl')} placeholder="https://your-demo.com" /></label><label>Source code file<input name="sourceFile" value={productEditForm.sourceFile} onChange={setEditField('sourceFile')} placeholder="product-source.zip" /></label><label>Maximum / package file size<input name="fileSize" value={productEditForm.fileSize} onChange={setEditField('fileSize')} placeholder="500 MB" /></label></div><div className="edit-section-title"><span>03</span><div><p>PREVIEW MEDIA</p><h3>Product image & demo video</h3></div></div><div className="edit-modal-fields"><label>Product image<input name="productImage" value={productEditForm.productImage} onChange={setEditField('productImage')} placeholder="Upload or enter image URL" /></label><label>Demo video<input name="demoVideo" value={productEditForm.demoVideo} onChange={setEditField('demoVideo')} placeholder="Upload or enter video URL" /></label></div><div className="edit-section-title"><span>04</span><div><p>DETAIL PAGE CONTENT</p><h3>Features and package inclusions</h3></div></div><div className="edit-modal-fields"><label>Technologies — one per line<textarea name="tech" value={productEditForm.tech} onChange={setEditField('tech')} /></label><label>Product features — one per line<textarea name="features" value={productEditForm.features} onChange={setEditField('features')} /></label><label className="edit-wide">What is included — one per line<textarea name="includes" value={productEditForm.includes} onChange={setEditField('includes')} /></label></div></div><div className="edit-modal-actions"><button type="button" className="secondary-action" onClick={() => dispatch(closeAdminProductEdit())}>Cancel</button><button type="submit" className="primary-action" disabled={productSavingId === editingProductId}>{productSavingId === editingProductId ? 'Saving…' : 'Save product'}</button></div></form></div>}
      {toast && <div className="profile-toast">✓ {toast}</div>}
    </section>
  );
}
