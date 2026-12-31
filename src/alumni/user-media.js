import { publicOrigin } from '../shared/school-address.cjs';
import { PHOTO_BYTES, MAX_ATTACHMENT_BYTES } from '../shared/return-data.mjs';
export const online =
  publicOrigin(location.origin) ||
  (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && location.protocol !== 'file:');
export function asData(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onabort = reader.onerror;
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.readAsDataURL(file);
  });
}
async function decodedPhoto(file) {
  try {
    if (typeof createImageBitmap === 'function')
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {}
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function processPhoto(file) {
  if (!file || !/^image\/(?:jpeg|png|webp|heic|heif|avif)$/i.test(file.type)) throw Error('image');
  if (!file.size || file.size > MAX_ATTACHMENT_BYTES) throw Error('size');
  const img = await decodedPhoto(file);
  const canvas = document.createElement('canvas');
  try {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx || !img.width || !img.height || img.width * img.height > 66000000) throw Error('image');
    // A new bitmap removes the input container, embedded thumbnails,
    // filenames, EXIF and geolocation. No originals are persisted.
    for (const [limit, q] of [
      [1920, 0.87],
      [1680, 0.8],
      [1440, 0.76],
      [1024, 0.72],
    ]) {
      const scale = Math.min(1, limit / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const photo = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));
      if (photo && photo.size <= PHOTO_BYTES)
        return { bytes: await asData(photo), size: photo.size, width: canvas.width, height: canvas.height };
    }
    throw Error('size');
  } finally {
    img.close?.();
    canvas.width = canvas.height = 1;
  }
}
export function mediaDraft(text, item) {
  const doc = document.implementation.createHTMLDocument('校园反馈 · 离线草稿');
  const note = doc.createElement('p');
  note.textContent = text;
  note.style.whiteSpace = 'pre-wrap';
  const clip=item.kind==='video';
  const media=doc.createElement(clip?'video':'img');
  if(clip){media.controls=true;media.playsInline=true}
  else media.alt='随附照片';
  media.src='data:'+item.mime+';base64,'+item.bytes;
  media.style.maxWidth='100%';
  media.style.maxHeight='80vh';
  doc.body.append(note,media);
  return new Blob(['<!doctype html><meta charset="utf-8">', doc.body.outerHTML], {
    type: 'text/html;charset=utf-8',
  });
}
