/**
 * Compresses an uploaded image File into a lightweight JPEG Data URL using
 * ObjectURL streaming so mobile browsers never spike RAM or trigger Vercel 413 limits.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 720,
  quality = 0.7
): Promise<string> {
  if (!file) throw new Error('No image selected.');
  if (file.size > 25 * 1024 * 1024) {
    throw new Error('Image is over 25 MB. Please choose a smaller photo.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error('Could not decode this photo format. Try taking a standard JPEG/PNG photo.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser canvas unavailable.');

    ctx.drawImage(img, 0, 0, width, height);
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length > 220_000) {
      dataUrl = canvas.toDataURL('image/jpeg', Math.max(0.45, quality - 0.18));
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
