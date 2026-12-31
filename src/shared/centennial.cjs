// 云大附中校庆日（昆明时间） https://www.yuss.cn/contents/12/88.html
// No school account, network clock or viewer's local time zone required.
const leadIn = Date.parse('2026-01-01T00:00:00+08:00');
const start = Date.parse('2027-01-01T00:00:00+08:00');
const birthday = Date.parse('2027-04-20T00:00:00+08:00');
const after = Date.parse('2027-04-21T00:00:00+08:00');
const nextYear = Date.parse('2028-01-01T00:00:00+08:00');

// Only the Moments link follows the calendar. Keep the direct-message
// title, the website and the copyable verse independent of the menu.
function timelineTitle(now = Date.now()) {
  if (now >= nextYear || now < leadIn) return '那年在云大附中，你坐第几排？';
  if (now < start) return '明年，云大附中就满100岁了，走，回去看看！';
  if (now < birthday) return '今年，云大附中就满100岁了，走，回去看看！';
  if (now < after) return '今天，云大附中100岁了，走，回去看看！';
  return '我们的云大附中100岁了，走，回去看看！';
}

// Cover the four midnights even when the page stays in the foreground.
// A single timeout is capped below the signed 32-bit browser limit.
function onMilestone(update) {
  const boundaries = [leadIn, start, birthday, after, nextYear];
  function schedule() {
    const now = Date.now();
    const next = boundaries.find((t) => t > now);
    if (next === undefined) return;
    const timer = setTimeout(
      () => {
        if (Date.now() >= next) update();
        schedule();
      },
      Math.min(next - now, 2_000_000_000)
    );
    timer?.unref?.();
  }
  schedule();
}

// Friends see a compact street address and invitation. The copyable
// Moments caption keeps the line breaks and the original verse.
const [campus] = require('./invites.json');
const captions = [
  campus.title + '\n校门依旧在，\n风过一二一，\n又是少年时。',
  '百年云附，风过一二一，又是少年时。',
  '铃声一响，我们又是同学。',
  '我的朋友圈里有几届云附人？一起回去给母校庆生吧！',
];

function syncDescription(desc) {
  for (const meta of ['meta[name=description]', 'meta[property="og:description"]',
    'meta[name="twitter:description"]', 'meta[itemprop="description"]'])
    document.querySelector(meta)?.setAttribute('content', desc);
}

function syncTitle(title) {
  document.title = title;
  for (const meta of ['meta[property="og:title"]', 'meta[name="twitter:title"]', 'meta[itemprop="name"]'])
    document.querySelector(meta)?.setAttribute('content', title);
}

function wallMessage(counted, now = Date.now()) {
  if (now < birthday) return counted ? '提前回来，为母校庆生。' : '2027 年 4 月 20 日 · 百年校庆';
  if (now < after) return counted ? '今天在这里，为母校庆生。' : '云附，百岁生日快乐！';
  return counted ? '回到这里，重走放学路。' : '一起走走当年的放学路';
}
module.exports = { timelineTitle, onMilestone, wallMessage, syncTitle, syncDescription, captions };
