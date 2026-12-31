// Uploads are only accepted with a feedback message. Never use a client
// supplied URL, filename, drive token or destination. No bytes go to a log.
import { Buffer } from 'node:buffer';
import { inspectVideo, VIDEO_BYTES } from '../shared/feedback-video.mjs';
import { PHOTO_BYTES } from '../shared/return-data.mjs';
function jpeg(b) {
  if (b.length < 120 || b.readUInt16BE() !== 0xffd8 || b.readUInt16BE(b.length - 2) !== 0xffd9) return false;
  let i = 2,
    found = false;
  while (i + 4 < b.length) {
    if (b[i++] !== 255) return false;
    const type = b[i++],
      n = b.readUInt16BE(i);
    if (n < 2 || i + n >= b.length) return false;
    if (type === 0xda) return found;
    // Canvas re-encoding discards EXIF, GPS, captions and original names.
    if (type === 0xe1 || type === 0xed || type === 0xfe) return false;
    if (type === 0xc0 || type === 0xc1 || type === 0xc2) {
      if (n < 8) return false;
      const height = b.readUInt16BE(i + 3),
        width = b.readUInt16BE(i + 5);
      if (!width || !height || Math.max(width, height) > 2048) return false;
      found = true;
    }
    i += n;
  }
  return false;
}
function decode(v, cap, fail) {
  if (typeof v !== 'string' || !v.length || v.length > Math.ceil(cap / 3) * 4) fail('too_large', 413);
  if (v.length % 4 || /[^A-Za-z0-9+/=]/.test(v)) fail('media', 415);
  const data = Buffer.from(v, 'base64');
  if (data.length > cap) fail('too_large', 413);
  if (data.toString('base64') !== v) fail('media', 415);
  return data;
}
export function attachment(v, id, fail, kind='photo') {
  if(kind==='video'){
    const data=decode(v,VIDEO_BYTES,fail);
    const info=inspectVideo(data);
    if(!info)fail('media',415);
    return {data,mime:info.mime,name:'campus-'+id.slice(0,8)+'.'+info.suffix};
  }
  const data = decode(v, PHOTO_BYTES, fail);
  if (!jpeg(data)) fail('media', 415);
  return { data, mime: 'image/jpeg', name: 'campus-' + id.slice(0, 8) + '.jpg' };
}
export function mediaForm(file, base) {
  const f = new FormData();
  f.set('file_name', file.name);
  f.set('parent_type', file.mime==='image/jpeg' ? 'bitable_image' : 'bitable_file');
  f.set('parent_node', base);
  f.set('size', String(file.data.length));
  f.set('file', new Blob([file.data], { type: file.mime }), file.name);
  return f;
}
