import { timelineTitle } from '../shared/centennial.cjs';

// The WeChat menu is user-operated. The sheet only shows where to tap
// and an optional QR poster. No implicit copy, navigation or share.
const $ = (id) => document.getElementById(id);
export const inWeChat = /MicroMessenger/i.test(navigator.userAgent);
let activeGuide = null;

export function menuReport({ friend, timeline }) {
  const states = {
    bound: '菜单已绑定', triggered: '菜单已触发', shared: '已收到回调',
    cancelled: '已取消', permission: '无权限', unsupported: '接口不支持',
    unbound: '未绑定', failed: '调用失败', timeout: '超时',
  };
  const status = c => states[c?.menu] || '未绑定';
  return '好友 · ' + status(friend) + '　朋友圈 · ' + status(timeline);
}

// A bound menu is available to try. Only the phone can confirm the result.
export function menuAvailable(c) {
  return ['bound', 'triggered', 'shared', 'cancelled'].includes(c?.menu);
}

function previewTimeline(title) {
  const label = $('guideName');
  if (label.childElementCount && label.textContent === title) return;
  const cut = title.indexOf('，走，') + 1;
  const parts = cut > 0 ? [title.slice(0, cut), title.slice(cut)] : [title];
  label.replaceChildren(...parts.map(part => {
    const span = document.createElement('span');
    span.style.display = 'inline-block';
    span.style.maxWidth = '100%';
    span.textContent = part;
    return span;
  }));
}

export function updateGuide(owner, state) {
  if (activeGuide?.owner !== owner) return;
  const { tr, isClass } = activeGuide;
  if (!isClass) previewTimeline(state?.timelineTitle || timelineTitle());
  const friend = menuAvailable(state?.friend);
  const moments = menuAvailable(state?.timeline);
  const pending = state?.phase === 'loading';
  const status = $('guideStatus');
  if (state?.phase === 'native') {
    status.hidden = false;
    status.textContent = tr('微信原生预览 · 校门口', 'WeChat webpage preview · Gate');
    return;
  }
  if (state?.diagnostic && state.phase === 'verified') {
    status.hidden = false;
    status.textContent = '纯旧版测试 · 请以手机实际出图为准\n' + menuReport(state);
    return;
  }
  status.hidden = friend && moments;
  status.textContent = status.hidden
    ? ''
    : pending
      ? tr('正在准备分享卡片…', 'Preparing the card…')
      : friend !== moments
        ? (friend ? '朋友圈' : '好友') + '可能只显示链接。也可以用海报分享。'
        : isClass
          ? tr(
              '微信可能只发出网址。用班级海报也能邀请同学。',
              'Use the class poster if WeChat sends a plain link.',
            )
          : tr('微信可能只发出网址。也可以用海报扫码进校。', 'Use the poster if WeChat sends a plain link.');
}

const friendInvites = {
  gate: 'Bro，陪我回趟云附？',
  classroom: '咱俩还坐老位子？',
  track: '下课了，操场见！',
};

export function showGuide({
  owner,
  tr,
  title,
  subtitle,
  thumb,
  poster,
  state,
  onDismiss,
  isClass = false,
  cover = 'gate',
}) {
  const dialog = $('wechatGuide');
  if (!dialog || dialog.open) return;
  activeGuide = { owner, tr, isClass };
  const [friend, moments] = isClass
    ? ['Bro，一起回来给母校庆生吧！', '找找还没回来的同班同学']
    : [friendInvites[cover] || friendInvites.gate, '预览里有封面图就直接发'];
  $('guideFriend').textContent = friend;
  $('guideTimeline').textContent = moments;
  // The class menu has already published its classroom thumbnail and
  // year-specific title. Offline invitations keep the embedded fallback.
  if (isClass && state?.timelineTitle) {
    title = state.timelineTitle;
    thumb = $('openingPhoto')?.src || thumb;
  }
  $('guideName').textContent = title;
  $('guideSource').textContent = subtitle;
  $('guideThumb').src = thumb;
  $('guidePoster').hidden = !poster;
  $('guidePoster').onclick = () => {
    dialog.close();
    poster();
  };
  const dismiss = () => dialog.close();
  $('guideDone').onclick = dismiss;
  dialog.querySelector('[data-close]').onclick = dismiss;
  dialog.onclick = (e) => {
    if (e.target === dialog) dismiss();
  };
  dialog.onclose = () => {
    if (dialog.open) return;
    activeGuide = null;
    dialog.onclose = null;
    $('guidePoster').onclick = null;
    $('guideThumb').removeAttribute('src');
    onDismiss?.();
  };
  updateGuide(owner, state);
  dialog.showModal();
  dialog.scrollTop = 0;
}
export function dismissGuide(owner) {
  if (activeGuide?.owner === owner) $('wechatGuide').close();
}

// Show a real image so the host's own long-press menu remains available.
// Outside WeChat preflight file sharing before the second user gesture.
export function showPoster(src, alt, filename, tr) {
  const dialog = $('posterView');
  if (!src || !dialog || dialog.open) return;
  const image = $('posterImage'),
    send = $('sendPoster'),
    save = $('savePoster');
  const prompt = $('posterPrompt');
  const touch = inWeChat || matchMedia('(pointer:coarse)').matches;
  prompt.textContent = touch
    ? tr('长按海报发给朋友，或保存后发朋友圈', 'Hold to send to a friend or save for Moments')
    : tr('保存海报，发给朋友或分享到朋友圈', 'Save the poster for friends or Moments');
  image.alt = alt;
  image.src = src;
  src = image.src;
  save.download = filename;
  save.href = src;
  $('posterActions').hidden = inWeChat;
  send.hidden = true;
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    image.removeAttribute('src');
    save.removeAttribute('href');
    send.onclick = null;
  };
  dialog.showModal();
  dialog.scrollTop = 0;
  if (inWeChat || location.protocol === 'file:' || !navigator.canShare || !navigator.share) return;
  fetch(src, { credentials: 'omit', cache: 'force-cache' })
    .then(async (res) => {
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) return;
      const blob = await res.blob();
      if (!dialog.open || image.src !== src || !blob.size) return;
      const payload = { files: [new File([blob], filename, { type: blob.type })] };
      if (!navigator.canShare(payload)) return;
      send.hidden = false;
      send.onclick = async () => {
        try {
          await navigator.share(payload);
        } catch (err) {
          if (err?.name !== 'AbortError' && image.src === src) {
            prompt.textContent = tr('保存后，可发给朋友或分享到朋友圈', 'Save the poster first');
          }
        }
      };
    })
    .catch(() => {
      /* Saving and long pressing are independent of Web Share. */
    });
}
