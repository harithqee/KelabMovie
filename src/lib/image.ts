const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB before resizing

/**
 * Turns an uploaded image into a small square JPEG data URL (centre crop).
 * Everything is stored in localStorage, so photos are kept to a few KB.
 */
export async function imageFileToAvatar(file: File, size = 256): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file isn’t an image. Choose a JPG, PNG or WebP photo.');
  if (file.size > MAX_UPLOAD_BYTES) throw new Error('That photo is over 10 MB. Choose a smaller one.');

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Couldn’t read that image. Try a different photo.'));
      el.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser couldn’t process the photo.');
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}
