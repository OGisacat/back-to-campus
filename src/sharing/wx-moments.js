// Embedded only in wx-moments.html. No campus menus, analytics, storage or fallback.
(() => {
  const entry = location.href.split('#')[0];
  const canonical = document.querySelector('link[rel="canonical"]').href;
  const el = (id) => document.getElementById(id);
  const result = el('result');
  if (!/MicroMessenger/i.test(navigator.userAgent)) return;
  if (entry.split('?')[0] !== canonical) {
    result.textContent = '请在正式测试链接中打开。';
    return;
  }

  function show(id, state, label) {
    el(id).dataset.state = state;
    el(id).textContent = label;
  }

  // Never put an SDK error, request URL or signing response on the screen.
  function reason(error) {
    const msg = String(error?.errMsg || error?.err_msg || error?.message || error || '')
      .replace(/[_-]+/g, ' ').toLowerCase();
    if (/permission denied|access denied|no permission|not (authorized|allowed)|forbidden|no auth|无权限/.test(msg))
      return '无权限';
    if (/not support|unsupported|not exist|unavailable api|not implemented|不支持/.test(msg)) return '不支持';
    if (/timeout|timed out|超时/.test(msg)) return '响应超时';
    if (/invalid signature/.test(msg)) return '签名不匹配';
    if (/invalid url domain|domain not|illegal domain/.test(msg)) return '域名未通过';
    return '其他错误';
  }

  async function sign() {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 18000);
    try {
      const response = await fetch('/api/wechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Yuss': 'share-v1' },
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'origin', redirect: 'error',
        signal: abort.signal, body: JSON.stringify({ url: entry }),
      });
      if (!response.ok) {
        show('sign', 'error', response.status < 500 ? '请求被拒绝' : '服务不可用');
        return;
      }
      const { appId, timestamp, nonceStr, signature } = (await response.json().catch(() => null)) || {};
      if (!Number.isInteger(timestamp) || timestamp < 1 ||
          ![appId, nonceStr, signature].every(value => typeof value === 'string' && value.trim())) {
        show('sign', 'error', abort.signal.aborted ? '响应超时' : '响应异常');
        return;
      }
      show('sign', 'ok', '已返回');
      return { appId, timestamp, nonceStr, signature };
    } catch {
      show('sign', 'error', abort.signal.aborted ? '响应超时' : '网络错误');
    } finally {
      clearTimeout(timer);
    }
  }

  function loadSDK() {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(() => reject('加载超时'), 10000);
      script.src = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
      script.referrerPolicy = 'no-referrer';
      script.onload = () => {
        clearTimeout(timer);
        if (window.wx?.config && window.wx.ready && window.wx.error) resolve(window.wx);
        else reject('SDK 加载失败');
      };
      script.onerror = () => {
        clearTimeout(timer);
        reject('SDK 加载失败');
      };
      document.head.append(script);
    });
  }

  function configure(wx, credentials) {
    // Some SDK versions also fire ready after an error. Each phase can
    // finish once, and coming back from the preview never reconfigures it.
    let phase = 'config';
    const configTimer = setTimeout(() => failConfig('响应超时'), 10000);
    function failConfig(label) {
      if (phase !== 'config') return;
      phase = 'done';
      clearTimeout(configTimer);
      show('config', 'error', label);
      result.textContent = '微信校验未通过，未设置朋友圈内容。';
    }
    function ready() {
      if (phase !== 'config') return;
      phase = 'timeline';
      clearTimeout(configTimer);
      show('config', 'ok', '已就绪');
      show('timeline', 'busy', '设置中');
      const timer = setTimeout(() => finish('响应超时'), 10000);
      function finish(failure) {
        if (phase !== 'timeline') return;
        phase = 'done';
        clearTimeout(timer);
        show('timeline', failure ? 'error' : 'ok', failure || '已接受参数');
        result.textContent = failure
          ? '设置未获确认，仍可查看微信预览。'
          : '微信已接受参数，标题和图以预览为准。';
        el('hint').hidden = false;
      }
      if (typeof wx.updateTimelineShareData !== 'function') return finish('不支持');
      try {
        wx.updateTimelineShareData({
          title: el('expectedTitle').textContent,
          imgUrl: '{{campus}}/{{track}}',
          link: '{{campus}}',
          success: () => finish(),
          fail: (error) => finish(reason(error)),
          cancel: () => finish('已取消'),
        });
      } catch (error) {
        finish(reason(error));
      }
    }

    show('config', 'busy', '校验中');
    try {
      wx.error((error) => failConfig(reason(error)));
      wx.ready(ready);
      wx.config({ ...credentials, debug: false, jsApiList: ['updateTimelineShareData'] });
    } catch (error) {
      failConfig(reason(error));
    }
  }

  async function start() {
    show('sign', 'busy', '请求中');
    result.textContent = '正在检测，请稍候…';
    const credentials = await sign();
    if (!credentials) {
      result.textContent = '未取得有效签名，未调用微信接口。';
      return;
    }
    show('config', 'busy', '加载中');
    try {
      configure(await loadSDK(), credentials);
    } catch (label) {
      show('config', 'error', label === '加载超时' ? label : 'SDK 加载失败');
      result.textContent = '微信组件未能加载，未设置朋友圈内容。';
    }
  }

  start();
})();
