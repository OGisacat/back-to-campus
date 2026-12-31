// This bundle runs in <head>, before the 3D engine and the first frame.
// Keep the original iOS entry URL exactly as received, excluding only #.
import { publicOrigin, schoolPath, schoolBase, inviteURL, classInviteURL, thumbnailName } from '../shared/school-address.cjs';
import { timelineTitle, onMilestone, syncTitle, syncDescription } from '../shared/centennial.cjs';
import invites from '../shared/invites.json';

if (publicOrigin(location.origin) && /MicroMessenger/i.test(navigator.userAgent)) startMenu();
else {
  const refresh = () => syncTitle(timelineTitle());
  refresh();
  onMilestone(refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
}

function startMenu() {
  const raw = location.href.split('#')[0];
  const query = new URLSearchParams(location.search);
  // Only the explicit root experiment uses the site's root as both the
  // card destination and the image directory. Sign the original iOS URL.
  const rootProbe = location.pathname === '/' && query.get('wxcheck') === 'root';
  const campus = rootProbe ? location.origin : schoolBase();
  // Only public preview revisions may travel with an invitation. Keep
  // the thumbnail on a direct JPG path with no visitor query or fragment.
  const revision = query.get('v');
  const version = !query.has('wxcheck') && ['2', '3', '5'].includes(revision) ? '?v=' + revision : '';
  // A clean, opt-in comparison with WeChat's own webpage preview. Its
  // native menu may forward the full current URL, so never take this path
  // for a class, replay, private query, fragment or arbitrary source tag.
  const nativePage = location.pathname === schoolPath && !location.hash &&
    revision === '4' && query.getAll('v').length === 1 &&
    [...query].every(([key,value]) => key === 'v' ||
      (key==='from' && ['timeline','singlemessage','groupmessage'].includes(value)) ||
      (key==='isappinstalled' && /^[01]$/.test(value)));
  // A class card only lives while the visitor's share options are open.
  // Keep the selected campus cover and the original iOS signature unchanged.
  let cohort = null;
  const selected = () => cohort || current;
  const destination = () => cohort ? cohort.href : rootProbe ? campus + current.path : inviteURL(current) + version;
  const byId = (key) => invites.find((item) => item.id === key);
  const initial = byId(query.get('share')) || byId(query.get('spot')) ||
    (query.has('class') && byId('classroom')) || byId(document.documentElement.dataset.invite) || invites[0];
  let current = initial;
  let sdk, listener, configuring = false;
  let phase = nativePage ? 'native' : 'loading', failure = '', firstRun = true, lastTry = 0;
  // One menu binding per channel for the whole document. Keep the original
  // entry for signing; only the outgoing invitation changes with the cover.
  const channels = [
    { id: 'friend', menu: 'onMenuShareAppMessage' },
    { id: 'timeline', menu: 'onMenuShareTimeline' },
  ];
  const invitationTitle = () => cohort?.title || timelineTitle();
  const thumbnail = () => campus + '/' + thumbnailName(selected().base);
  const tag = (e) => {
    const text = String(e?.errMsg || e?.err_msg || e?.message || '').toLowerCase().replace(/_/g,' ');
    if (/invalid url domain|domain not|url.*illegal/.test(text)) return 'domain';
    if (/invalid signature|signature error/.test(text)) return 'signature';
    if (/denied|no permission|no_permission|not authorized|not allowed|no auth|forbidden/.test(text)) return 'permission';
    if (/not support|not exist|function not found/.test(text)) return 'unsupported';
    if (/offline verifying|preverify|verifying/.test(text)) return 'verifying';
    if (['sdk', 'server', 'timeout', 'network', 'config'].includes(text)) return text;
    return 'failed';
  };
  const notify = () => {
    if (!listener && !cohort?.report) return;
    const data = { phase, failure, timelineTitle: invitationTitle(), diagnostic: query.get('wxcheck') === 'legacy' };
    for (const c of channels) data[c.id] = { menu: c.menuState || 'unbound' };
    listener?.(data);
    cohort?.report?.(data);
  };
  const card = (c) => ({
    title: invitationTitle(),
    link: destination(),
    imgUrl: thumbnail(),
    ...(c.id === 'friend' ? {desc: selected().desc} : {}),
  });
  function syncMetadata() {
    const current = selected();
    syncTitle(invitationTitle());
    const thumb = thumbnail();
    syncDescription(current.desc);
    document.querySelector('meta[itemprop=image]')?.setAttribute('content', thumb);
    document.querySelector('link[rel=image_src]')?.setAttribute('href', thumb);
    document.querySelector('link[rel=canonical]')?.setAttribute('href', destination());
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', destination());
    const alt = current.alt || byId('classroom').alt;
    document.querySelector('meta[property="og:image:alt"]')?.setAttribute('content', alt);
    for (const name of ['meta[property="og:image"]', 'meta[property="og:image:url"]', 'meta[property="og:image:secure_url"]'])
      document.querySelector(name)?.setAttribute('content', thumb);
    document.querySelector('meta[name="twitter:image"]')?.setAttribute('content', campus + '/' + current.base + '-cover.jpg');
    // A webview that falls back to the first inline photo should see the
    // same absolute JPG as the menu, including after choosing another card.
    const photo = document.getElementById?.('openingPhoto');
    if (photo && photo.src !== thumb) {
      photo.removeAttribute('srcset');
      photo.src = thumb;
    }
    const icon = document.querySelector('link[rel="icon"]');
    if (icon && icon.href !== thumb) icon.setAttribute('href',thumb);
  }
  function configureMenu(c) {
    if (c.options) {
      // Mutate the object already held by WeChat. Re-registering here can
      // stack listeners when the user returns from the native share sheet.
      const next = card(c);
      if (next.link !== c.options.link || next.title !== c.options.title || next.desc !== c.options.desc || next.imgUrl !== c.options.imgUrl) {
        Object.assign(c.options, next);
        if (c.menuState !== 'permission') c.menuState = 'bound';
      }
      return;
    }
    if (typeof sdk[c.menu] !== 'function') {
      c.menuState = 'unsupported';
      return;
    }
    const options = {
      ...card(c),
      trigger() {
        Object.assign(options, card(c));
        c.menuState = 'triggered';
        notify();
      },
      cancel() { c.menuState = 'cancelled'; notify(); },
      success() { c.menuState = 'shared'; notify(); },
      fail(e) { c.menuState = tag(e); notify(); },
    };
    try {
      sdk[c.menu](options);
      c.options = options;
      c.menuState = 'bound';
    } catch (e) { c.menuState = tag(e); }
  }
  function publish() {
    syncMetadata();
    // A native comparison must not break an intentional class invitation
    // or a new cover. Start the normal two handlers once on first use.
    if (phase === 'native' && (cohort || current !== initial)) {
      begin();
      return;
    }
    if (sdk && phase === 'verified') {
      for (const channel of channels) configureMenu(channel);
    }
    notify();
  }
  const loadScript = (host) => new Promise((resolve,reject) => {
    const el = document.createElement('script');
    const timer = setTimeout(() => { el.remove(); reject(new Error('sdk')); },7000);
    const ready = () => {
      clearTimeout(timer);
      if (window.wx?.config) resolve(window.wx);
      else reject(new Error('sdk'));
    };
    el.onload = el.onerror = ready;
    el.async = true;
    el.referrerPolicy = 'no-referrer';
    el.src = 'https://' + host + '/open/js/jweixin-1.6.0.js';
    document.head.append(el);
  });
  async function loadSDK() {
    if (window.wx?.config) return window.wx;
    try { return await loadScript('res.wx.qq.com'); }
    catch { return window.wx?.config ? window.wx : loadScript('res2.wx.qq.com'); }
  }
  async function sign() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 17500);
    try {
      const response = await fetch('/api/wechat', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', 'X-Yuss':'share-v1' },
        body:JSON.stringify({url:raw}), cache:'no-store', credentials:'omit',
        referrerPolicy:'origin', redirect:'error', signal:controller.signal,
      });
      if (!response.ok) throw new Error('server');
      const {appId,timestamp,nonceStr,signature} = await response.json();
      if (!appId || !timestamp || !nonceStr || !signature) throw new Error('server');
      return {appId,timestamp,nonceStr,signature};
    } catch (e) {
      throw new Error(e?.message === 'server' ? 'server' : 'network');
    } finally { clearTimeout(timer); }
  }
  function configure(wx,config) {
    return new Promise((resolve,reject) => {
      const timer=setTimeout(() => reject(new Error('timeout')),10000);
      wx.error((e) => { clearTimeout(timer); reject(e || new Error('config')); });
      wx.ready(() => { clearTimeout(timer); resolve(wx); });
      wx.config({...config, debug:false, jsApiList:channels.map(c => c.menu)});
    });
  }
  async function begin() {
    if (configuring) return;
    configuring = true;
    phase = 'loading';
    failure = '';
    notify();
    lastTry = Date.now();
    try {
      const [config,wx] = await Promise.all([sign(), loadSDK()]);
      sdk = await configure(wx,config);
      phase = 'verified';
      publish();
    } catch (e) {
      phase = 'failed';
      failure = tag(e);
      notify();
    } finally { configuring = false; firstRun = false; }
  }
  function restore() {
    if (document.hidden) return;
    publish();
    if (!configuring && !firstRun && phase === 'failed' &&
        ['network','server','sdk'].includes(failure) && Date.now() - lastTry > 6000) begin();
  }
  window.addEventListener('pageshow',e=>{ if (e.persisted) restore(); });
  document.addEventListener('visibilitychange',restore);
  onMilestone(restore);
  window.__yussMenu = {
    observe(fn) { listener=fn; notify(); },
    inviteClass(year,classNo,report) {
      const href = classInviteURL(year,classNo);
      if (!href) return null;
      const active = {
        href, base:'classroom',
        title:'云大附中 · '+year+'届'+classNo+'班，老同学都在吗？',
        desc:'点开返校卡，班级已经填好了。一起回一二一大街走走。',
        report: typeof report === 'function' ? report : null,
      };
      cohort = active;
      publish();
      return () => {
        if (cohort !== active) return;
        cohort = null;
        publish();
      };
    },
    select(key) {
      const next = byId(key);
      if (!next) return;
      cohort = null;
      current = next;
      restore();
    },
    title: invitationTitle,
  };
  syncMetadata();
  document.addEventListener('DOMContentLoaded',syncMetadata,{once:true});
  if (!nativePage) begin();
}
