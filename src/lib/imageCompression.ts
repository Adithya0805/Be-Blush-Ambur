export const MAX_GALLERY_IMAGE_BYTES = 200 * 1024; // 200 KB

/**
 * Compresses an image File in the browser using an offscreen canvas until its
 * encoded size is strictly under 200 KB (preferring WebP, falling back to JPEG).
 */
export async function compressImageUnder200Kb(
  file: File,
  maxBytes = MAX_GALLERY_IMAGE_BYTES
): Promise<{ blob: Blob; contentType: string; ext: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }

  const bitmap = await createImageBitmap(file);
  try {
    let maxDim = 1400;
    let quality = 0.84;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/webp', quality)
      );
      const blob =
        webpBlob && webpBlob.type === 'image/webp'
          ? webpBlob
          : await new Promise<Blob | null>((resolve) =>
              canvas.toBlob(resolve, 'image/jpeg', quality)
            );

      if (blob && blob.size <= maxBytes) {
        const isWebp = blob.type === 'image/webp';
        return {
          blob,
          contentType: isWebp ? 'image/webp' : 'image/jpeg',
          ext: isWebp ? 'webp' : 'jpg',
        };
      }

      if (quality > 0.45) {
        quality -= 0.12;
      } else {
        maxDim = Math.round(maxDim * 0.78);
      }
    }

    throw new Error('Image could not be compressed under 200 KB. Please choose a smaller photo.');
  } finally {
    bitmap.close();
  }
}
