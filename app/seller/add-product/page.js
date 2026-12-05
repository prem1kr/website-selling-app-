'use client';

import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import CloudinaryUpload from '../../../components/CloudinaryUpload';
import ProductImageGalleryUpload from '../../../components/ProductImageGalleryUpload';
import { MAX_PRODUCT_README_BYTES } from '../../../lib/product-readme';
import {
  createSellerProduct,
  removeProductGalleryImage,
  setAddProductError,
  setAddProductField,
  setProductAsset,
  setProductUploadState,
} from '../../../lib/features/seller/sellerSlice';

export default function AddProduct() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { addProductForm, productAssets, uploadStates, addProductError, addProductSaving } = useSelector((state) => state.seller);
  const isUploading = Object.values(uploadStates).some((upload) => upload.uploading);

  async function saveProduct(status) {
    if (isUploading) {
      dispatch(setAddProductError('Wait for all file uploads to finish before saving the product.'));
      return;
    }

    const action = await dispatch(createSellerProduct({ form: addProductForm, assets: productAssets, status }));
    if (createSellerProduct.fulfilled.match(action)) router.push('/seller/products');
  }

  function changeField(event) {
    dispatch(setAddProductField({ field: event.target.name, value: event.target.value }));
  }

  function updateUpload(asset, changes) {
    dispatch(setProductUploadState({ asset, changes }));
  }

  return (
    <section className="dashboard-main">
      <header className="dashboard-header"><div><p>SELLER STUDIO</p><h1>Add a new product</h1></div><button className="secondary-action" type="button" disabled={addProductSaving||isUploading} onClick={() => saveProduct('Draft')}>Save draft</button></header>
      <div className="form-layout">
        <form className="panel product-form" onSubmit={(event) => {
          event.preventDefault();
          saveProduct('Review');
        }}>
          <div className="form-section"><h2>Basic information</h2><label>Product name<input name="title" value={addProductForm.title} onChange={changeField} required placeholder="For example: Nova Analytics Dashboard" /></label><label>Short description<textarea name="description" value={addProductForm.description} onChange={changeField} required placeholder="Describe what customers receive..." /></label><div className="form-grid"><label>Category<select name="category" value={addProductForm.category} onChange={changeField} required><option value="" disabled>Select category</option><option>Website</option><option>Mobile app</option><option>Dashboard</option><option>UI kit</option><option>Source code</option></select></label><label>Price (INR)<input name="price" type="number" min="0" step="0.01" value={addProductForm.price} onChange={changeField} required placeholder="4499" /></label></div></div>
          <div className="form-section">
            <h2>Demo & downloads</h2>
            <label>Live demo URL<input name="demoUrl" type="url" value={addProductForm.demoUrl} onChange={changeField} placeholder="https://your-demo.com" /></label>
            <label>Source code file<CloudinaryUpload className="upload-box" accept=".zip,.rar,.7z" icon="⇧" title="Upload ZIP file" hint="Maximum file size: 500 MB" uploadState={uploadStates.sourceFile} onUploadStateChange={(changes) => updateUpload('sourceFile', changes)} onUpload={(file) => dispatch(setProductAsset({ asset: 'sourceFile', file }))} /></label>
            {uploadStates.sourceFile.error&&<p className="auth-error" role="alert">Source code upload failed: {uploadStates.sourceFile.error}</p>}
            {productAssets.sourceFile&&<p className="upload-success" role="status">Source file ready: {productAssets.sourceFile.name} ({(productAssets.sourceFile.bytes/(1024*1024)).toFixed(1)} MB)</p>}
            {addProductForm.category === 'Mobile app' && <>
              <label>Android app build (optional)<CloudinaryUpload className="upload-box" accept=".apk,.aab,application/vnd.android.package-archive" icon="⇧" title="Upload APK or AAB" hint="Optional · APK or AAB · Maximum file size: 500 MB" uploadState={uploadStates.appFile} onUploadStateChange={(changes) => updateUpload('appFile', changes)} onUpload={(file) => dispatch(setProductAsset({ asset: 'appFile', file }))} /></label>
              {uploadStates.appFile.error&&<p className="auth-error" role="alert">App build upload failed: {uploadStates.appFile.error}</p>}
              {productAssets.appFile&&<p className="upload-success" role="status">App build ready: {productAssets.appFile.name} ({(productAssets.appFile.bytes/(1024*1024)).toFixed(1)} MB)</p>}
            </>}
          </div>
          <div className="form-section"><h2>Setup documentation</h2><p>Upload a README.md with installation and setup instructions. It will be available to buyers after purchase.</p><label>README.md file<CloudinaryUpload className="upload-box" accept=".md,text/markdown" allowedExtensions={['.md']} maxFileSize={MAX_PRODUCT_README_BYTES} maxFileSizeLabel="2 MB" icon="⇧" title="Upload README.md" hint="Markdown setup guide · Maximum file size: 2 MB" uploadState={uploadStates.readmeFile} onUploadStateChange={(changes) => updateUpload('readmeFile', changes)} onUpload={(file) => dispatch(setProductAsset({ asset: 'readmeFile', file }))} /></label>{productAssets.readmeFile&&<p className="upload-success" role="status">Setup guide ready: {productAssets.readmeFile.name}</p>}</div>
          <div className="form-section"><h2>Preview media</h2><div className="media-grid"><div className="product-gallery-field"><p>Product image gallery (up to 5)</p><ProductImageGalleryUpload images={productAssets.galleryImages || []} uploadState={uploadStates.galleryImages} uploadClassName="media-upload" onUploadStateChange={(changes) => updateUpload('galleryImages', changes)} onUpload={(file) => dispatch(setProductAsset({ asset: 'galleryImages', file }))} onRemove={(index) => dispatch(removeProductGalleryImage(index))} /></div><CloudinaryUpload className="media-upload" accept="video/*" icon="▶" title="Demo video" hint="MP4 or WebM · Maximum 500 MB" uploadState={uploadStates.demoVideo} onUploadStateChange={(changes) => updateUpload('demoVideo', changes)} onUpload={(file) => dispatch(setProductAsset({ asset: 'demoVideo', file }))} /></div></div>
          {addProductError && <p className="auth-error" role="alert">{addProductError}</p>}
          <button className="primary-action form-submit" type="submit" disabled={addProductSaving||isUploading}>{isUploading?'Wait for uploads…':addProductSaving?'Submitting…':'Submit for review'}</button>
        </form>
        <aside className="panel form-help"><p>LISTING CHECKLIST</p><h2>Before publishing</h2><ul><li>Use clear screenshots</li><li>Add a working demo</li><li>Upload the complete source</li><li>Include a README.md setup guide</li><li>Write a useful description</li></ul><div className="help-status"><span>Listing quality</span><strong>Good start</strong><div><i/></div></div></aside>
      </div>
    </section>
  );
}
