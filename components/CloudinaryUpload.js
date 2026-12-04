'use client';

import { useState } from 'react';

const MAX_FILE_SIZE = 500 * 1024 * 1024;
const CHUNK_UPLOAD_THRESHOLD = 100 * 1024 * 1024;
const CHUNK_SIZE = 20 * 1024 * 1024;

export default function CloudinaryUpload({
  accept,
  className,
  icon,
  title,
  hint,
  onUpload,
  onUploadError,
  onUploadingChange,
  maxFileSize = MAX_FILE_SIZE,
  maxFileSizeLabel = '500 MB',
  compact = false,
  showPreview = false,
  uploadState,
  onUploadStateChange,
}) {
  const [localState, setLocalState] = useState({ uploading: false, error: '', uploadedFile: '', previewUrl: '' });
  const state = uploadState || localState;
  const { uploading, error, uploadedFile, previewUrl } = state;

  function updateState(changes) {
    if (onUploadStateChange) onUploadStateChange(changes);
    else setLocalState((current) => ({ ...current, ...changes }));
  }

  async function handleChange(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    updateState({ error: '', uploadedFile: '' });
    if (file.size > maxFileSize) {
      const message = `Files must be ${maxFileSizeLabel} or smaller.`;
      updateState({ error: message });
      onUploadError?.(message);
      input.value = '';
      return;
    }

    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) {
      const message = 'Cloudinary is not configured. Set its cloud name and unsigned upload preset, then restart the app.';
      updateState({ error: message });
      onUploadError?.(message);
      input.value = '';
      return;
    }

    updateState({ uploading: true });
    onUploadingChange?.(true);
    try {
      const body = new FormData();
      body.append('file', file);
      body.append('upload_preset', uploadPreset);

      const resourceType = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/') ? 'video' : 'raw';
      const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
      let result;

      if (file.size > CHUNK_UPLOAD_THRESHOLD) {
        const uploadId = globalThis.crypto.randomUUID();
        for (let start = 0; start < file.size; start += CHUNK_SIZE) {
          const end = Math.min(start + CHUNK_SIZE, file.size);
          const chunkBody = new FormData();
          chunkBody.append('file', file.slice(start, end), file.name);
          chunkBody.append('upload_preset', uploadPreset);

          const response = await fetch(uploadUrl, {
            method: 'POST',
            headers: {
              'X-Unique-Upload-Id': uploadId,
              'Content-Range': `bytes ${start}-${end - 1}/${file.size}`,
            },
            body: chunkBody,
          });
          const chunkResult = await response.json();
          if (!response.ok || chunkResult.error) {
            throw new Error(chunkResult.error?.message || 'Cloudinary upload failed.');
          }
          result = chunkResult;
        }
      } else {
        const response = await fetch(uploadUrl, { method: 'POST', body });
        result = await response.json();
        if (!response.ok || result.error) {
          throw new Error(result.error?.message || 'Cloudinary upload failed.');
        }
      }

      if (!result?.secure_url) throw new Error('Cloudinary did not return a file URL.');
      const uploadedAsset = {
        url: result.secure_url,
        name: file.name,
        bytes: result.bytes,
        format: result.format,
      };
      updateState({
        uploadedFile: file.name,
        previewUrl: file.type.startsWith('image/') ? result.secure_url : '',
      });
      await onUpload(uploadedAsset);
    } catch (uploadError) {
      const message = uploadError.message || 'Cloudinary upload failed.';
      updateState({ error: message });
      onUploadError?.(message);
    } finally {
      updateState({ uploading: false });
      onUploadingChange?.(false);
      input.value = '';
    }
  }

  return (
    <div className={className} aria-busy={uploading} style={{ position: compact ? 'absolute' : 'relative' }}>
      <input type="file" accept={accept} aria-label={`Upload ${title}`} onChange={handleChange} disabled={uploading} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: uploading ? 'wait' : 'pointer', zIndex: 2 }} />
      {showPreview && previewUrl && <img src={previewUrl} alt="" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.18, pointerEvents: 'none' }} />}
      <span>{uploading ? '…' : icon}</span>
      {!compact && <b>{uploading ? 'Uploading…' : uploadedFile || title}</b>}
      {!compact && <small className={`upload-feedback${error?' error':uploadedFile?' success':''}`} role={error ? 'alert' : uploadedFile ? 'status' : undefined}>{error ? `Upload failed: ${error}` : uploadedFile ? `${uploadedFile} uploaded successfully.` : hint}</small>}
    </div>
  );
}
