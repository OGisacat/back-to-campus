// School signage uses the local civil time in Kunming, independently
// of the timezone configured on the visitor's device.
const digits = '〇一二三四五六七八九';
export const yearText = (y) => Array.from(String(y), (s) => digits[Number(s)]).join('');
const short = (n) =>
  n < 10
    ? digits[n]
    : n < 100
      ? (n < 20 ? '' : digits[Math.floor(n / 10)]) + '十' + (n % 10 ? digits[n % 10] : '')
      : digits[Math.floor(n / 100)] +
        '百' +
        (n % 100 === 0
          ? ''
          : (n % 100 < 10 ? '零' : '') + (n % 100 >= 10 && n % 100 < 20 ? '一' : '') + short(n % 100));
const pad = (n) => String(n).padStart(2, '0');
export function kunming(now = Date.now()) {
  const d = new Date(now + 8 * 3600000);
  const y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 1,
    date = d.getUTCDate();
  const hour = d.getUTCHours(),
    minute = d.getUTCMinutes(),
    weekday = '星期' + '日一二三四五六'[d.getUTCDay()];
  return {
    y,
    m,
    date,
    hour,
    minute,
    weekday,
    dateText: yearText(y) + '年' + short(m) + '月' + short(date) + '日',
    clock: pad(hour) + ':' + pad(minute),
    span: '一九二七   —   ' + yearText(y),
    age: short(y - 1927),
  };
}
// The school gate always carries the anniversary legend. Decorations
// elsewhere on campus can be switched independently of this sign.
export function gateMessage(time = kunming()) {
  return ['热烈庆祝云大附中建校' + time.age + '周年', time.span];
}
