'use client';

import { useDispatch, useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CloudinaryUpload from '../../../../components/CloudinaryUpload';
import ProductImageGalleryUpload from '../../../../components/ProductImageGalleryUpload';
import {
  createAdminProduct,
  removeAdminProductGalleryImage,
  resetAdminProductCreation,
  setAdminAddProductField,
  setAdminProductAsset,
  setAdminUploadState,
} from '../../../../lib/features/admin/adminSlice';

export default function AdminAddProduct() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { addProductError: error, addProductForm: form, addProductSaved: saved, addProductSavedStatus: savedStatus, addProductSaving: saving, productAssets: assets, uploadStates } = useSelector((state) => state.admin);
  const uploading = Object.values(uploadStates).some((state) => state.uploading);
  const freeApkListing = form.category === 'Mobile app' && form.price !== '' && Number(form.price) === 0;

  async function submitProduct(event) {
    event.preventDefault();
    const result = await dispatch(createAdminProduct({ form, assets }));
    if (createAdminProduct.fulfilled.match(result)) {
      window.setTimeout(() => {
        dispatch(resetAdminProductCreation());
        router.push('/admin/products');
      }, 600);
    }
  }

  const setField = (field) => (event) => {
    dispatch(setAdminAddProductField({ field, value: event.target.value }));
  };
  const uploaderProps = (field) => ({
    uploadState: uploadStates[field],
    onUploadStateChange: (changes) => dispatch(setAdminUploadState({ field, changes })),
    onUpload: (asset) => dispatch(setAdminProductAsset({ field, asset })),
  });

  return (
    <section className="dashboard-main admin-add-product">
      <header className="dashboard-header"><div><p>PRODUCT CONTROL</p><h1>Add new product</h1></div><Link className="secondary-action" href="/admin/products">Cancel</Link></header>

      <form className="admin-product-form" onSubmit={submitProduct}>
        <div className="admin-form-main">
          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>01</span><div><p>BASIC INFORMATION</p><h2>Product details</h2></div></div>
            <div className="admin-form-fields">
              <label className="full-field">Product name<input name="title" value={form.title} onChange={setField('title')} required placeholder="For example: Nova Analytics Dashboard" /></label>
              <label className="full-field">Short description<textarea name="description" value={form.description} onChange={setField('description')} required placeholder="Describe what customers receive..." /></label>
              <label>Category<select name="category" value={form.category} onChange={setField('category')} required><option value="" disabled>Select category</option><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI Kit</option><option>Source code</option><option>E-commerce</option><option>Portfolio</option></select></label>
              <label>Price (INR)<input name="price" type="number" min={form.category === 'Mobile app' ? '0' : '1'} step="0.01" value={form.price} onChange={setField('price')} required placeholder="4499" /><small>Set to ₹0 for a free APK download.</small></label>
              <label>Version<input name="version" value={form.version} onChange={setField('version')} /></label>
              <label>Status<select value={form.status} onChange={setField('status')}><option>Review</option><option>Published</option><option>Draft</option></select></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>02</span><div><p>DEMO & DOWNLOADS</p><h2>Package details</h2></div></div>
            <div className="admin-form-fields">
              <label>Live demo URL<input name="demoUrl" type="url" value={form.demoUrl} onChange={setField('demoUrl')} placeholder="https://your-demo.com" /></label>
              <label>Package file size<input name="fileSize" value={form.fileSize} onChange={setField('fileSize')} placeholder="84 MB" /></label>
              <label className="full-field">Source code file<CloudinaryUpload className="admin-upload-box" accept=".zip,.rar,.7z" icon="⇧" title="Upload ZIP file" hint="Maximum file size: 500 MB" {...uploaderProps('sourceFile')} /></label>
              {form.category === 'Mobile app' && <label className="full-field">Android app build<CloudinaryUpload className="admin-upload-box" accept={freeApkListing ? '.apk,application/vnd.android.package-archive' : '.apk,.aab,application/vnd.android.package-archive'} icon="⇧" title={freeApkListing ? 'Upload APK for free download' : 'Upload APK or AAB'} hint={freeApkListing ? 'Required for free download · APK only · Maximum 500 MB' : 'Optional · APK or AAB · Maximum file size: 500 MB'} {...uploaderProps('appFile')} /></label>}
              {form.category === 'Mobile app' && <p className="full-field">To offer a free installable download, publish this listing with a ₹0 price and upload an APK (.apk). AAB files are not directly installable.</p>}
              {form.category === 'Mobile app' && uploadStates.appFile.error && <p className="auth-error full-field" role="alert">App build upload failed: {uploadStates.appFile.error}</p>}
              {form.category === 'Mobile app' && assets.appFile && <p className="upload-success full-field" role="status">App build ready: {assets.appFile.name} ({(assets.appFile.bytes / (1024 * 1024)).toFixed(1)} MB)</p>}
              <label className="full-field">Technologies<textarea name="tech" value={form.tech} onChange={setField('tech')} placeholder={'Next.js\nReact\nNode.js'} /></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>03</span><div><p>PREVIEW MEDIA</p><h2>Product image & demo video</h2></div></div>
            <div className="admin-media-grid">
              <div className="product-gallery-field"><p>Product image gallery (up to 5)</p><ProductImageGalleryUpload images={assets.galleryImages || []} uploadState={uploadStates.galleryImages} uploadClassName="admin-media-upload" onUploadStateChange={(changes) => dispatch(setAdminUploadState({ field: 'galleryImages', changes }))} onUpload={(asset) => dispatch(setAdminProductAsset({ field: 'galleryImages', asset }))} onRemove={(index) => dispatch(removeAdminProductGalleryImage(index))} /></div>
              <label>Demo video<CloudinaryUpload className="admin-media-upload" accept="video/*" icon="▶" title="Upload demo video" hint="MP4 or WebM · Maximum 500 MB" {...uploaderProps('demoVideo')} /></label>
            </div>
          </section>

          <section className="panel admin-form-card">
            <div className="admin-form-heading"><span>04</span><div><p>LISTING CONTENT</p><h2>Features & package</h2></div></div>
            <div className="admin-form-fields">
              <label className="full-field">Product features — one per line<textarea name="features" value={form.features} onChange={setField('features')} placeholder={'Responsive interface\nSecure checkout\nAdmin dashboard'} /></label>
              <label className="full-field">What is included — one per line<textarea name="includes" value={form.includes} onChange={setField('includes')} placeholder={'Complete source code\nDocumentation\nLifetime updates'} /></label>
            </div>
          </section>
        </div>

        <aside className="admin-form-sidebar">
          <section className="panel admin-form-card">
            <div className="admin-form-heading"><div><p>PUBLISHING</p><h2>Submission status</h2></div></div>
            <div className="admin-status-preview"><span className={form.status === 'Published' ? 'status' : form.status === 'Draft' ? 'status suspended' : 'status review'}>{form.status}</span><p>{form.status === 'Published' ? 'This product will be visible immediately.' : form.status === 'Draft' ? 'The product will remain private as a draft.' : 'The product will enter the moderation queue.'}</p></div>
          </section>
          <section className="panel admin-form-card"><div className="admin-form-heading"><div><p>CHECKLIST</p><h2>Before publishing</h2></div></div><ul className="admin-checklist"><li>Clear product name</li><li>Working live demo</li><li>Complete source ZIP</li><li>Preview image and video</li><li>Useful feature description</li></ul></section>
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="primary-action admin-submit-button" type="submit" disabled={saving || uploading}>{saving ? 'Saving…' : form.status === 'Draft' ? 'Save draft' : 'Submit product'}</button>
        </aside>
      </form>

      {saved && <div className="profile-toast">✓ Product {savedStatus === 'Draft' ? 'saved as draft' : 'submitted successfully'}</div>}
    </section>
  );
}
