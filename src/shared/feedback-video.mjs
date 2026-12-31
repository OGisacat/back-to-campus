// The feedback endpoint receives base64 JSON. 4 MiB stays below 6 MB
// after encoding and leaves space for the accompanying text and location.
export const VIDEO_BYTES = 4 * 1024 * 1024;

// Inspect local camera clips and validate again at the receiving end.
// Replace camera/user metadata in place. Removing bytes could invalidate
// sample offsets, rotation matrices or indexed seeks in the original.
const four = (data, i) => String.fromCharCode(data[i], data[i + 1], data[i + 2], data[i + 3]);
function movie(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let quickTime = false,
    samples = false,
    video = false,
    header = false,
    count = 0;
  function boxes(pos, end, parent) {
    while (pos < end) {
      if (end - pos < 8 || ++count > 9600) return false;
      let size = data.getUint32(pos),
        start = pos + 8;
      const type = four(bytes, pos + 4);
      if (size === 0) size = end - pos;
      else if (size === 1) {
        if (end - pos < 16 || data.getUint32(pos + 8) !== 0) return false;
        size = data.getUint32(pos + 12);
        start += 8;
      }
      const finish = pos + size;
      if (finish < start || finish > end) return false;
      if (parent === '' && type === 'ftyp') {
        if (finish - start < 8 || header || pos > 64) return false;
        const brand = four(bytes, start);
        quickTime = brand === 'qt  ';
        if (!quickTime && !/^(?:iso[a-z0-9]|mp4[12v ]|avc1|M4V |MSNV|dash|cmf[cs]|F4V )$/i.test(brand))
          return false;
        header = true;
      } else if (parent === '' && type === 'mdat') samples ||= finish - start > 8;
      else if (
        (parent === '' && type === 'moov') ||
        (parent === 'moov' && type === 'trak') ||
        (parent === 'trak' && type === 'mdia')
      ) {
        if (!boxes(start, finish, type)) return false;
      } else if (
        parent === 'mdia' &&
        type === 'hdlr' &&
        finish - start >= 12 &&
        four(bytes, start + 8) === 'vide'
      ) {
        video = true;
      } else if (['udta', 'meta', 'uuid', 'XMP_', 'Exif'].includes(type)) {
        bytes.set([102, 114, 101, 101], pos + 4);
        bytes.fill(0, start, finish);
      }
      pos = finish;
    }
    return true;
  }
  if (!boxes(0, bytes.length, '') || !header || !samples || !video) return null;
  return quickTime ? { mime: 'video/quicktime', suffix: 'mov' } : { mime: 'video/mp4', suffix: 'mp4' };
}

// Browser recorders may leave the segment size unknown. Parse each header
// with bounds checks rather than looking for magic bytes in a video frame.
function webm(bytes) {
  let cursor = 0,
    nodes = 0,
    kind = false,
    video = false,
    frames = false;
  function read(id) {
    const n = bytes[cursor++];
    if (!n) return -1;
    let marker = 128,
      width = 1;
    while (!(n & marker)) {
      width++;
      marker >>= 1;
    }
    if (width > (id ? 4 : 8) || cursor + width - 1 > bytes.length) return -1;
    let val = id ? n : n - marker,
      unknown = !id && val === marker - 1;
    for (let j = 1; j < width; j++) {
      const v = bytes[cursor++];
      val = val * 256 + v;
      unknown = unknown && v === 255;
    }
    return unknown ? Infinity : val;
  }
  function parts(end, parent) {
    while (cursor < end) {
      if (++nodes > 40000) return false;
      const from = cursor,
        id = read(true),
        size = read(false);
      const finish = size === Infinity ? end : cursor + size;
      if (id < 0 || size < 0 || finish > end || finish < cursor) return false;
      if (
        (parent === 0 && (id === 0x1a45dfa3 || id === 0x18538067)) ||
        (parent === 0x18538067 && (id === 0x1654ae6b || id === 0x1549a966)) ||
        (parent === 0x1654ae6b && id === 0xae)
      ) {
        if (!parts(finish, id)) return false;
      } else if (parent === 0x1a45dfa3 && id === 0x4282 && size === 4) kind = four(bytes, cursor) === 'webm';
      else if (parent === 0xae && id === 0x83 && size === 1 && bytes[cursor] === 1) video = true;
      else if (parent === 0x18538067 && id === 0x1f43b675 && finish - cursor > 10) frames = true;
      else if (
        (parent === 0x1549a966 && id === 0x7ba9) ||
        (parent === 0x18538067 && (id === 0x1254c367 || id === 0x1941a469))
      ) {
        // Use a Void with the exact same footprint as the tag/attachment.
        if (finish - from < 5) {
          bytes[from] = 0xec;
          bytes[from + 1] = 0x80 + (finish - from - 2);
          bytes.fill(0, from + 2, finish);
          cursor = finish;
          continue;
        }
        const n = finish - from - 5;
        if (n > VIDEO_BYTES) return false;
        bytes.set([0xec, 0x10, (n >> 16) & 255, (n >> 8) & 255, n & 255], from);
        bytes.fill(0, from + 5, finish);
      }
      cursor = finish;
    }
    return true;
  }
  return parts(bytes.length, 0) && kind && video && frames ? { mime: 'video/webm', suffix: 'webm' } : null;
}

export function inspectVideo(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 128 || bytes.length > VIDEO_BYTES) return null;
  return bytes[0] === 0x1a ? webm(bytes) : movie(bytes);
}
