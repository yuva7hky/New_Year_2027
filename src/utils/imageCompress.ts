/**
 * Compresses and resizes a user-uploaded image on the client using HTML5 Canvas.
 * Produces a lightweight WebP/JPEG Blob so uploads to Supabase Storage are fast
 * on mobile networks and keep free-tier storage usage tiny (~120-250 KB).
 */
export async function compressImage(
  file: File,
  maxDimension = 840,
  quality = 0.84
): Promise<{ blob: Blob; dataUrl: string; ext: string; mimeType: string }> {
  const imageBitmap = await loadImageFromFile(file);

  let width = imageBitmap.width;
  let height = imageBitmap.height;

  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available');
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  // Prefer WebP if supported, fallback to JPEG
  const supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  const mimeType = supportsWebp ? 'image/webp' : 'image/jpeg';
  const ext = supportsWebp ? 'webp' : 'jpg';

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Image compression failed'));
      },
      mimeType,
      quality
    );
  });

  const dataUrl = canvas.toDataURL(mimeType, quality);
  return { blob, dataUrl, ext, mimeType };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
