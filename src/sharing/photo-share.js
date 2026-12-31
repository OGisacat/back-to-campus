// A camera shot is local to this dialog. Only its rendered pixels and
// caption enter the share sheet. No upload, scene URL or return-card fields.
const $ = (id) => document.getElementById(id);

function postcard(source, caption) {
  const w = source.width,
    h = source.height;
  const edge = Math.max(8, Math.round(Math.min(w, h) * 0.044));
  const c = document.createElement('canvas');
  c.width = w + edge * 2;
  c.height = h + Math.round(edge * 4.68);
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6e8';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(source, edge, edge);
  g.textBaseline = 'middle';
  g.fillStyle = '#203e36';
  g.font = Math.round(edge * 1.74) + 'px Brush,serif';
  const width = Math.min(g.measureText('云大附中').width, w * 0.35);
  g.fillText('云大附中', edge, h + edge * 2.89, width);
  const room = w - width - edge;
  g.textAlign = 'right';
  g.font = '600 ' + Math.round(edge * 0.68) + 'px system-ui';
  g.fillStyle = '#813f25';
  g.fillText(caption, w + edge, h + edge * 2.37, room);
  g.font = Math.round(edge * 0.51) + 'px Georgia,serif';
  g.fillStyle = '#596860';
  g.fillText('YUSS   /   KUNMING   ·   121', w + edge, h + edge * 3.38, room);
  return c;
}

export function photoSheet() {
  const dialog = $('album'),
    image = $('preview'),
    frame = $('frame'),
    share = $('sharePhoto');
  const tip = $('photoHint'),
    copy = $('copyPhoto');
  const wechat = /MicroMessenger/i.test(navigator.userAgent);
  let source,
    shot,
    caption,
    busy = false,
    generation = 0,
    framed = true;
  const variants = new Map();
  function variant(value) {
    if (variants.has(value)) return variants.get(value);
    const canvas = value ? postcard(source, caption) : source;
    const ready = new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error('Cannot encode photograph'));
        if (!wechat) return resolve({ blob });
        const reader = new FileReader();
        reader.onload = () => resolve({ blob, url: reader.result });
        reader.onerror = () => resolve({ blob });
        reader.readAsDataURL(blob);
      }, 'image/png');
    });
    const item = { ready, width: canvas.width, height: canvas.height };
    variants.set(value, item);
    return item;
  }
  function release() {
    if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src);
    image.removeAttribute('src');
    shot = null;
  }
  function hint(text = '') {
    tip.hidden = !text;
    tip.textContent = text;
  }
  function regular() {
    dialog.classList.remove('photoSending');
    copy.hidden = true;
    frame.hidden = false;
    share.querySelector('span').textContent = '分享照片';
    share.querySelector('i').hidden = false;
    hint('');
  }
  function render() {
    const id = ++generation;
    pending(false);
    regular();
    share.disabled = true;
    frame.setAttribute('aria-pressed', String(framed));
    const canvas = variant(framed);
    const filename = '云大附中-' + caption.replace(/[\\/:*?"<>|]/g, '-') + (framed ? '-明信片' : '') + '.png';
    image.alt = caption + (framed ? ' · 明信片' : ' · 校园照片');
    image.style.aspectRatio = canvas.width + ' / ' + canvas.height;
    dialog.style.setProperty('--aspect', canvas.width / canvas.height);
    $('photoPlace').textContent = caption;
    dialog.setAttribute('aria-busy', 'true');
    // Encode before the tap, so navigator.share runs synchronously under
    // transient user activation. A rapid frame switch discards old work.
    const finish = async ({ blob, url }) => {
      if (id !== generation) return;
      release();
      if (blob) shot = { blob, filename };
      image.src = url || URL.createObjectURL(blob);
      await image.decode();
      if (id !== generation) return;
      dialog.removeAttribute('aria-busy');
      share.disabled = false;
    };
    const failed = () => {
      if (id === generation) {
        dialog.removeAttribute('aria-busy');
        release();
        hint('照片生成失败，请关闭后重拍。');
      }
    };
    canvas.ready.then(finish).catch(failed);
  }
  function fallback() {
    const touch = wechat || matchMedia('(pointer:coarse)').matches;
    dialog.classList.add('photoSending');
    frame.hidden = true;
    copy.hidden = wechat || !globalThis.ClipboardItem || !navigator.clipboard?.write;
    share.querySelector('i').hidden = true;
    share.querySelector('span').textContent = '返回预览';
    hint(
      wechat
        ? '长按照片发给朋友，或保存后发朋友圈'
        : touch
          ? '长按照片，选择分享或拷贝'
          : copy.hidden
            ? '右键点击照片，选择复制图片'
            : '复制图片后，粘贴到聊天窗口即可',
    );
  }
  function pending(on) {
    busy = on;
    share.disabled = on;
    share.toggleAttribute('aria-busy', on);
  }
  share.onclick = async () => {
    if (busy || !shot) return;
    if (dialog.classList.contains('photoSending')) return regular();
    const id = generation;
    // Web views can advertise file sharing and leave the native sheet
    // pending forever. WeChat can always present the actual image instead.
    if (wechat || !navigator.share || !navigator.canShare || !globalThis.File) return fallback();
    try {
      const payload = { files: [new File([shot.blob], shot.filename, { type: shot.blob.type })] };
      if (!navigator.canShare(payload)) return fallback();
      pending(true);
      const timer = setTimeout(() => {
        if (generation === id && busy) {
          pending(false);
          fallback();
        }
      }, 6500);
      try {
        await navigator.share(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      if (err?.name !== 'AbortError' && generation === id) fallback();
    } finally {
      if (id === generation) pending(false);
    }
  };
  copy.onclick = async () => {
    if (!shot) return;
    const id = generation;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': shot.blob })]);
      if (id === generation && dialog.classList.contains('photoSending'))
        hint('已复制照片，去聊天窗口粘贴吧。');
    } catch {
      if (id === generation)
        hint(matchMedia('(pointer:coarse)').matches ? '请长按照片，选择拷贝' : '请右键点击照片，选择复制图片');
    }
  };
  frame.onclick = () => {
    if (!source) return;
    framed = !framed;
    render();
  };
  dialog.addEventListener('cancel', (event) => {
    if (!dialog.classList.contains('photoSending')) return;
    event.preventDefault();
    regular();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++generation;
    release();
    source = null;
    variants.clear();
    pending(false);
    regular();
    dialog.removeAttribute('aria-busy');
  });
  return (canvas, place) => {
    variants.clear();
    caption = place;
    source = canvas;
    render();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
}
