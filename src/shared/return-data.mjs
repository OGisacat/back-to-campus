import {inWenhua} from '../streets/wenhua-path.mjs';
import { schoolBase } from './school-address.cjs';
// A suggestion for new cards only. A saved choice is always authoritative.
export const trimNames = { yellow: '黄', orange: '橙', blue: '蓝' };
export const trimColors = { yellow: '#edb620', orange: '#ef622b', blue: '#265dd0' };
export const firstYear = 1927;
export const thisYear = () => new Date(Date.now() + 28800000).getUTCFullYear();
export const validYear = (y) => Number.isInteger(y) && y >= firstYear && y <= thisYear();
const trimCycle = ['orange', 'blue', 'yellow'];
export function graduationTrim(year) {
  if (!validYear(year)) return '';
  const delta = (year - 2011) % trimCycle.length;
  return trimCycle[(delta + trimCycle.length) % trimCycle.length];
}
export const validClass = (n) => Number.isInteger(n) && n >= 1 && n <= 99;
export const validTrim = (c) => typeof c === 'string' && (c === '' || Object.hasOwn(trimNames, c));
// Stable identifiers are shared by the form, API, ranking and local card.
// Only the labels from this list are stored in the private multi-select.
export const subjects = Object.freeze({
  chinese: ['语文','Chinese'], math: ['数学','Math'], english: ['英语','English'],
  physics: ['物理','Physics'], chemistry: ['化学','Chemistry'], biology: ['生物','Biology'],
  history: ['历史','History'], geography: ['地理','Geography'], politics: ['政治','Civics'],
  pe: ['体育','PE'], music: ['音乐','Music'], art: ['美术','Art'],
  it: ['信息技术','IT'], skills: ['劳技','Life skills'], psychology: ['心理健康','Wellbeing'],
});
export const validSubject = key => typeof key === 'string' && Object.hasOwn(subjects,key);
export const validSubjects = list => Array.isArray(list) && list.length <= Object.keys(subjects).length &&
  list.every(validSubject) && new Set(list).size === list.length;
// A historic student number is a string, including any leading zeros.
export const validNumber = (n) =>
  typeof n === 'string' && (n === '' || /^(?=.*[0-9])[A-Za-z0-9-]{1,16}$/.test(n));
export const normalizeNumber = (n) => n.normalize('NFKC').replace(/\s+/g, '').toUpperCase();
export const MAX_MESSAGE = 500;
// Omitted or blank means no contact requested. One address only, shared
// by the browser field and the feedback endpoint, never by the roster.
export function feedbackEmail(value) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value)) return null;
  const email = value.trim();
  if (!email) return '';
  if (email.length > 254) return null;
  const [user, host, extra] = email.split('@');
  if (!user || user.length > 64 || !host || extra !== undefined) return null;
  if (
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(user) ||
    user.startsWith('.') ||
    user.endsWith('.') ||
    user.includes('..')
  )
    return null;
  const labels = host.split('.');
  if (labels.length < 2 || labels.some((part) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)))
    return null;
  return email;
}
// Maximum original photo size and compressed JPEG payload, respectively.

export const MAX_ATTACHMENT_BYTES = 24 * 1024 * 1024;
export const PHOTO_BYTES = 1450000;
export const API_PATH = '/api/homecoming';
export const validPose = (pose) =>
  Array.isArray(pose) &&
  pose.length === 5 &&
  ((pose[0]>=-221.41 && pose[1]<=137.02)||inWenhua(pose[0],pose[1],.02)) &&
  pose.every(
    (n, i) =>
      Number.isFinite(n) &&
      n >= [-221.41, -96.64, -8, -3.142, -1.53][i] &&
      n <= [188.41, 269, 116.1, 3.142, 1.5][i],
  );
export function readPose(text) {
  if (!text || !/^[\d.,-]{9,80}$/.test(text)) return null;
  const fields = text.split(',');
  const pose = fields.map(Number);
  return fields.every(Boolean) && validPose(pose) ? pose : null;
}
// Share model coordinates only. Never forward the source page's query string.
export function viewLink(scene) {
  const link = new URL(schoolBase());
  const p = link.searchParams;
  if (scene.tour) {
    p.set('tour', '1');
    p.set('spot', scene.tour);
  } else {
    p.set('view', scene.pose.join(','));
    if (scene.afterDark) p.set('time', 'night');
    else if (scene.night) p.set('time', 'sunset');
    if (typeof scene.modernCourt === 'boolean') p.set('court',scene.modernCourt ? '2016' : 'concrete');
    if (scene.later) p.set('bank', '2019');
    else if (scene.plain === false && scene.later === false) p.set('bank', '0');
    if (typeof scene.plain === 'boolean') p.set('event', scene.plain ? '0' : '1');
    if (scene.empty) p.set('life', '0');
    if (scene.green === false) p.set('desk', 'wood');
    else if (scene.green) p.set('desk', 'green');
    if (scene.seat) p.set('seat', scene.seat);
    if (scene.board) p.set('board', 'full');
    if (scene.uniform) p.set('uniform', scene.uniform);
  }
  return link.href;
}
