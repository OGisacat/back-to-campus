import { classInviteURL } from '../shared/school-address.cjs';
import { inWeChat as wechat, showGuide, dismissGuide, updateGuide } from './share-sheet.js';
import { icon } from '../ui/icons.js';

// Both entry points share the public class link. Never pass through an
// enrollment object to the OS, the WeChat menu or the clipboard.
export function classShare({ button, panel, field, tr, getData, poster }) {
  if (wechat) button.setAttribute('aria-haspopup', 'dialog');
  let release,
    revision = 0,
    busy = false;
  panel.classList.add('classShareOptions');
  panel.hidden = true;
  button.setAttribute('aria-controls', wechat ? 'wechatGuide' : panel.id);
  button.setAttribute('aria-expanded', 'false');
  const tip = document.createElement('p');
  tip.className = 'classShareHint';
  const actions = document.createElement('div');
  const result = document.createElement('p');
  result.className = 'classShareResult';
  result.setAttribute('role', 'status');
  tip.setAttribute('aria-live', 'polite');
  panel.replaceChildren(tip, actions, result, field);
  field.readOnly = true;
  field.hidden = true;
  function close() {
    ++revision;
    dismissGuide(button);
    if (release) release();
    release = null;
    button.removeAttribute('aria-busy');
    button.setAttribute('aria-expanded', 'false');
    busy = false;
    field.hidden = true;
    panel.hidden = true;
    actions.replaceChildren();
    tip.textContent = result.textContent = '';
  }
  function option(label, symbol, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.innerHTML = icon(symbol);
    el.append(document.createTextNode(label));
    el.onclick = onClick;
    actions.append(el);
  }
  async function copy(value, short) {
    const call = revision;
    field.value = value;
    field.setAttribute(
      'aria-label',
      short ? tr('同班邀请链接', 'Class link') : tr('同班邀请', 'Class invitation'),
    );
    try {
      await navigator.clipboard.writeText(value);
      if (call !== revision) return;
      field.hidden = true;
      result.textContent = short
        ? tr('链接已复制。', 'Link copied.')
        : tr('邀请已复制，可以粘贴到班群。', 'Invitation copied. Paste it into your class chat.');
    } catch {
      if (call !== revision) return;
      field.hidden = false;
      field.focus();
      field.select();
      field.setSelectionRange(0, value.length);
      result.textContent = tr('选中后复制，就能发给同学。', 'Select and copy to share with classmates.');
    }
  }
  function options(year, classNo, title, url, message) {
    const call = revision;
    button.setAttribute('aria-expanded', 'true');
    if (wechat) {
      // Scope the class card to this sheet. Dismissing it restores the
      // selected campus cover, including after a trip to the native menu.
      let state;
      try {
        release = window.__yussMenu?.inviteClass?.(year, classNo, (value) => {
          if (call !== revision) return;
          state = value;
          updateGuide(button, value);
        });
      } catch {
        /* The QR invitation works without the JS SDK. */
      }
      showGuide({
        owner: button,
        tr,
        title,
        state,
        isClass: true,
        thumb: document.getElementById('ticketGate').src,
        subtitle: tr('仅预填届别和班级', 'Only year and class are prefilled'),
        poster: poster ? () => poster(year, classNo) : null,
        onDismiss: () => {
          if (call === revision) close();
        },
      });
      return;
    }
    panel.hidden = false;
    tip.textContent = tr('选一种方式发给同学', 'Choose how to share');
    option(tr('复制邀请', 'Copy invite'), 'message', () => copy(message, false));
    option(tr('复制链接', 'Copy link'), 'link', () => copy(url, true));
    panel.scrollIntoView({ block: 'nearest' });
  }
  button.onclick = async () => {
    if (busy) return;
    if (button.getAttribute('aria-expanded') === 'true') {
      close();
      return;
    }
    const data = getData();
    if (!data) return;
    const { year, classNo, title, text } = data;
    const url = classInviteURL(year, classNo);
    if (!url) return;
    const payload = { title, text, url };
    const message = [text, url].join('\n');
    const call = ++revision;
    // Invoke synchronously in the click handler to retain the user gesture.
    // A cancelled system sheet never copies or sends anything automatically.
    if (!wechat && typeof navigator.share === 'function') {
      try {
        if (!navigator.canShare || navigator.canShare(payload)) {
          busy = true;
          button.setAttribute('aria-busy', 'true');
          await navigator.share(payload);
          return;
        }
      } catch (err) {
        if (err?.name === 'AbortError' || call !== revision) return;
      } finally {
        if (call === revision) {
          busy = false;
          button.removeAttribute('aria-busy');
        }
      }
    }
    if (call === revision) options(year, classNo, title, url, message);
  };
  return close;
}
