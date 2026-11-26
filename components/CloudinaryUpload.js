'use client';

import { useState } from 'react';

const MAX_FILE_SIZE = 500 * 1024 * 1024;

export default function CloudinaryUpload({ accept, className, icon, title, hint, onUpload, showPreview = false }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedFile, setUploadedFile] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  async function handleChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    if (file.size > MAX_FILE_SIZE) {
      setError('Files must be 500 MB or smaller.');
      event.target.value = '';
      return;
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      setError('Cloudinary is not configured. Set its cloud name and unsigned upload preset, then restart the app.');
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('upload_preset', uploadPreset);

      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
        method: 'POST',
        body,
      });
      const result = await response.json();
      if (!response.ok || !result.secure_url) {
        throw new Error(result.error?.message || 'Cloudinary upload failed.');
      }

      const uploadedAsset = {
        url: result.secure_url,
        name: file.name,
        bytes: result.bytes,
        format: result.format,
      };
      setUploadedFile(file.name);
      setPreviewUrl(file.type.startsWith('image/') ? result.secure_url : '');
      onUpload(uploadedAsset);
    } catch (uploadError) {
      setError(uploadError.message || 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  }

  return (
    <div className={className} aria-busy={uploading} style={{ position: 'relative' }}>
      <input type="file" accept={accept} onChange={handleChange} disabled={uploading} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: uploading ? 'wait' : 'pointer', zIndex: 2 }} />
      {showPreview && previewUrl && <img src={previewUrl} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.18, pointerEvents: 'none' }} />}
      <span>{uploading ? '…' : icon}</span>
      <b>{uploading ? 'Uploading…' : uploadedFile || title}</b>
      <small role={error ? 'alert' : undefined}>{error || (uploadedFile ? 'Uploaded to Cloudinary' : hint)}</small>
    </div>
  );
}
