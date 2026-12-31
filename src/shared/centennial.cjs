// 云大附中校庆日（昆明时间） https://www.yuss.cn/contents/12/88.html
// No school account, network clock or viewer's local time zone required.
const birthday = Date.parse('2027-04-20T00:00:00+08:00');
const after = Date.parse('2027-04-21T00:00:00+08:00');

// A compact sentence fits the native friend card. Only the optional
// text copied for Moments adds a heading and explicit line breaks.
const [campus] = require('./invites.json');
const captions = [
  campus.title + '\n' + campus.desc.replaceAll('，', '，\n'),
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
module.exports = { wallMessage, syncTitle, syncDescription, captions };
