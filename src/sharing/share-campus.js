import { icon } from '../ui/icons.js';
import { publicOrigin, scopedPath, schoolBase, inviteURL, thumbnailName } from '../shared/school-address.cjs';
import { inWeChat, showGuide, showPoster, updateGuide, menuReport, menuAvailable } from './share-sheet.js';
import { timelineTitle, onMilestone, syncTitle, syncDescription } from '../shared/centennial.cjs';
import invites from '../shared/invites.json';
const $ = (id) => document.getElementById(id);

const production = publicOrigin(location.origin);
const campus = schoolBase();
const hostedUrl = (card) => inviteURL(card);
const getAsset = (c, form) => c.base + '-' + form + '.jpg';
const byName = (id) => invites.find((c) => c.id === id);

// A share selection changes the invitation artwork only. Opening it never
// navigates away from the gate or auto-opens a dialog, including in photo mode.
export function initShare(language, query) {
  const dialog = $('sharePanel'),
    poster = $('campusPoster'),
    thumb = $('inviteThumb'),
    hint = $('shareHint'),
    status = $('shareStatus');
  const native = $('shareNative'),
    enlarge = $('openPoster'),
    link = $('linkFallback'),
    copy = $('copyShare'),
    fallback = $('shareURL');
  const choices = [...dialog.querySelectorAll('[data-invite-choice]')];
  const tr = (a, b) => (language() ? b : a);
  const diagnostic = production && query.get('wxcheck') === 'legacy';
  const initial = byName(query.get('share'))?.id || query.get('spot');
  let current =
    byName(initial) ||
    (query.has('class') ? byName('classroom') : byName(document.documentElement.dataset.invite) || invites[0]);
  const menu = inWeChat && production ? window.__yussMenu : null;
  let registration = { phase: menu ? 'loading' : 'local' };
  let embedded;
  const cache = new Map();
  const asset = (file) => {
    embedded ??= JSON.parse($('shareMedia').textContent);
    return embedded[file] || scopedPath(location.pathname) + '/' + file;
  };
  function message(text) {
    status.textContent = text;
    status.hidden = !text;
  }
  function instructions() {
    const { phase, friend, timeline, failure } = registration;
    const good = menuAvailable(friend) && menuAvailable(timeline);
    dialog.dataset.wechat = phase === 'loading' ? 'loading'
      : good ? 'bound' : menuAvailable(friend) || menuAvailable(timeline) ? 'partial' : 'local';
    updateGuide(native, registration);
    dialog.dataset.channel = inWeChat ? 'wechat' : 'web';
    if (inWeChat) {
      hint.innerHTML = `<span class="momentsRetry">
        <span>${tr('朋友圈没图？', 'No image?')}</span>
        <span>${tr('右上角', 'Tap')} <b aria-label="更多">···</b></span>
        <span>→ ${tr('浏览器打开', 'Open in browser')}</span>
        <span>→ ${icon('share')}${tr('再分享', 'Share again')}</span>
      </span>`;
    } else {
      hint.textContent = tr('点开邀请或扫码，从校门口出发。', 'Open the invitation or scan to start at the gate.');
    }
    const check = $('wxCheck');
    if (!check || !query.has('wxcheck')) return;
    const tags = {
      loading: '正在连接',
      verified: '微信校验通过',
      server: '签名服务未就绪',
      sdk: 'SDK 加载失败',
      network: '网络错误',
      timeout: '超时',
      permission: '无权限',
      unsupported: '接口不支持',
      domain: '域名未通过',
      signature: '签名未通过',
      failed: '调用失败',
      config: '校验失败',
      verifying: '权限验证中',
      local: '请在微信内打开',
    };
    check.hidden = false;
    dialog.dataset.probe = 'legacy';
    check.textContent = '纯旧版测试 · ' + (tags[failure || phase] || '微信校验未完成');
    if (phase === 'verified') check.textContent += '\n' + menuReport(registration);
    if (diagnostic) hint.textContent = inWeChat
      ? '点右上角「···」发送给朋友，核对配图和摘要。\n' + current.desc
      : '请在微信中打开本页，核对分享标题和缩略图。';
  }
  menu?.observe((result) => {
    registration = result;
    instructions();
  });
  function setImages(c) {
    const file = getAsset(c, 'poster'),
      src = asset(file);
    thumb.src = production ? campus + '/' + thumbnailName(c.base) : asset(getAsset(c, 'thumb'));
    thumb.alt = c.alt;
    poster.alt = '重回云大附中 · ' + c.label + '。' + c.headline.join('');
    enlarge.disabled = false;
    if (inWeChat || src.startsWith('data:')) {
      poster.src = src;
      return;
    }
    // Reuse the bytes shown in the preview for local downloads. Never
    // overwrite a newer poster if the previous response arrives late.
    if (!cache.has(file))
      cache.set(
        file,
        fetch(src, { credentials: 'omit', cache: 'force-cache' })
          .then(async (r) => {
            if (!r.ok || !r.headers.get('content-type')?.startsWith('image/')) throw new Error('poster');
            return URL.createObjectURL(await r.blob());
          })
          .catch(() => {
            cache.delete(file);
            return src;
          }),
      );
    if (poster.dataset.active !== file) poster.removeAttribute('src');
    poster.dataset.active = file;
    cache.get(file).then((url) => {
      if (current !== c) return;
      poster.src = url;
    });
  }
  poster.onerror = () => {
    if (poster.src.startsWith('blob:')) {
      // Some embedded browsers restrict object URLs. Use the same-origin
      // photo directly before showing the image error state.
      const file = getAsset(current, 'poster');
      cache.delete(file);
      poster.src = asset(file);
      return;
    }
    if (poster.hasAttribute('src')) {
      enlarge.disabled = true;
      message(
        tr(
          '海报暂时没加载出来，点「分享」仍可发出邀请。',
          'Poster unavailable. Use Share to send the invitation.',
        ),
      );
    }
  };
  function show(c) {
    current = c;
    for (const b of choices) b.setAttribute('aria-pressed', String(b.dataset.inviteChoice === c.id));
    dialog.style.setProperty('--postInk', c.color);
    menu?.select(c.id);
    const title = timelineTitle();
    $('inviteTitle').textContent = title;
    $('inviteText').textContent = c.desc;
    const demo = $('tryInvitation');
    if (demo) demo.href = hostedUrl(c);
    if (!menu) {
      syncTitle(title);
      syncDescription(c.desc);
      const image = campus + '/' + thumbnailName(c.base);
      document.querySelector('meta[itemprop="image"]')?.setAttribute('content', image);
      document.querySelector('link[rel="image_src"]')?.setAttribute('href', image);
    }
    message('');
    link.hidden = true;
    fallback.value = hostedUrl(c);
    setImages(c);
    instructions();
  }
  for (const b of choices) b.onclick = () => show(byName(b.dataset.inviteChoice));
  function expand() {
    if (enlarge.disabled) return;
    showPoster(
      poster.getAttribute('src') || asset(getAsset(current, 'poster')),
      poster.alt,
      '云大附中-' + current.label + '见.jpg',
      tr,
    );
  }
  enlarge.onclick = poster.onclick = expand;
  poster.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      expand();
    }
  };
  if (inWeChat) native.setAttribute('aria-haspopup', 'dialog');
  const offerLink = () => {
    link.hidden = false;
    fallback.focus();
    fallback.select();
    link.scrollIntoView({ block: 'nearest' });
  };
  $('shareCampus').onclick = () => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    show(current);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  };
  native.onclick = async () => {
    const c = current;
    if (inWeChat) {
      menu?.select(c.id);
      showGuide({
        owner: native,
        cover: c.id,
        tr,
        title: timelineTitle(),
        thumb: thumb.src,
        state: registration,
        subtitle: tr('云大附中 · 一二一校区', 'YUSS · 121 Campus'),
        poster: enlarge.disabled ? null : expand,
      });
      return;
    }
    const payload = { title: timelineTitle(), text: c.desc, url: hostedUrl(c) };
    if (native.hasAttribute('aria-busy')) return;
    try {
      if (!navigator.share || (navigator.canShare && !navigator.canShare(payload))) return offerLink();
      native.setAttribute('aria-busy', 'true');
      await navigator.share(payload);
    } catch (e) {
      if (e?.name !== 'AbortError' && c === current && dialog.open) offerLink();
    } finally {
      native.removeAttribute('aria-busy');
    }
  };
  copy.onclick = async () => {
    const c = current;
    try {
      await navigator.clipboard.writeText(hostedUrl(c));
      if (c !== current) return;
      link.hidden = true;
      message(tr('链接已复制，在校门口见。', c.en + ' link copied.'));
    } catch {
      if (c !== current) return;
      offerLink();
      message(tr('长按或用复制快捷键复制链接。', 'Hold down or use Copy to copy this link.'));
    }
  };
  instructions();
  const refreshTitle = () => { $('inviteTitle').textContent = timelineTitle(); };
  refreshTitle();
  onMilestone(refreshTitle);
  window.addEventListener('pageshow', refreshTitle);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTitle(); });
  // A test opens only the local panel. No OS share, clipboard or message.
  if (diagnostic && !['book', 'feedback', 'bells'].some(k => query.has(k))) $('shareCampus').click();
}
