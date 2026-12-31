import { classInviteURL } from '../shared/school-address.cjs';
import { classShare } from '../sharing/class-share.js';
import { faceStudio } from './face-studio.js';
import { processClip, isClip } from './feedback-video.js';
import { online, processPhoto, mediaDraft } from './user-media.js';
import {
  validNumber,
  normalizeNumber,
  validYear,
  validClass,
  validTrim,
  graduationTrim,
  trimColors,
  trimNames,
  firstYear,
  thisYear,
  API_PATH,
  viewLink,
  MAX_MESSAGE,
  feedbackEmail,
} from '../shared/return-data.mjs';
import { cardPainter } from './return-card.js';
import { returnBoard, openClassPoster } from './return-board.js';
import { arrivalInfo, onArrival, publicTotal, onFirstGesture } from './arrival-count.js';
import { rollCache } from './roll-cache.mjs';
import { uniformViewer } from './uniform-viewer.js';

const $ = (id) => document.getElementById(id);
const MODEL = 'yuss121.preview.character.1';
const OUTFIT = 'yuss121.card.outfit.1';
const isOutfit = (value) => ['blue', 'orange', 'yellow', 'black'].includes(value);
const RECEIPT = 'yuss121.return.receipt.1',
  CARD = 'yuss121.return.card.1';
function recall(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function remember(key, text) {
  try {
    if (text === null) localStorage.removeItem(key);
    else localStorage.setItem(key, text);
    return recall(key) === text;
  } catch {
    return false;
  }
}
function keyOfVisit() {
  const prior = recall(RECEIPT);
  if (prior && /^[a-f0-9]{64}$/.test(prior)) return prior;
  const value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
  return remember(RECEIPT, value) ? value : null;
}
export function noteID() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Some older mobile browsers expose Web Crypto but not randomUUID.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  return Array.from(b, (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0')).join(
    '',
  );
}
function ownCard() {
  try {
    const entry = JSON.parse(recall(CARD));
    if (
      validYear(entry?.year) &&
      validClass(entry?.classNo) &&
      validTrim(entry?.trim) &&
      typeof entry?.name === 'string' &&
      typeof entry?.last === 'string' &&
      recall(RECEIPT)
    )
      return entry;
  } catch {}
  return null;
}
export async function api(body, media = '') {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), media ? 42000 : 26000);
  try {
    const response = await fetch(API_PATH, {
      method: body ? 'POST' : 'GET',
      signal: control.signal,
      mode: 'same-origin',
      referrerPolicy: 'origin',
      credentials: 'omit',
      redirect: 'error',
      cache: body ? 'no-store' : 'default',
      headers: body
        ? {
            'Content-Type': 'application/json',
            'X-Yuss': 'return-1',
            ...(media ? { 'X-Yuss-Media': media } : {}),
          }
        : { Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.ok !== true)
      throw Object.assign(new Error('homecoming'), { status: response.status, kind: result?.error });
    return result;
  } finally {
    clearTimeout(timer);
  }
}
const rankings = rollCache(() => api(), {
  get storage() { try { return window.localStorage; } catch {} },
  get locks() { try { return navigator.locks; } catch {} },
  listen: handle => window.addEventListener('storage', handle),
});
export function warmBoard() {
  if (!online) return;
  rankings.observe(hit=>publicTotal(hit?.stats.visits, hit?.stats.sessions));
  onArrival(({number,total,sessions})=>{
    if(!total)return;
    const intro=$('introCount');
    intro.hidden=false;
    const en=document.documentElement.lang==='en';
    const n=number.toLocaleString('en-US'), t=total.toLocaleString('en-US');
    const visits=sessions.toLocaleString('en-US');
    const unique=en ? t+' visitors' : '已有 '+t+' 位来过';
    const welcome=number ? (en ? 'Welcome back, #'+n : '欢迎回来，第 '+n+' 位同学') : '';
    const cumulative=en ? visits+' visits' : '累计访问 '+visits+' 人次';
    intro.replaceChildren();
    for (const label of [welcome || (sessions ? unique : ''), sessions ? cumulative : unique].filter(Boolean)) {
      const el=document.createElement('span');
      el.textContent=label;
      intro.append(el);
    }
  });
  loadVisibleRankings();
}
function loadVisibleRankings() {
  if (document.hidden) {
    document.addEventListener('visibilitychange',loadVisibleRankings);
    return;
  }
  document.removeEventListener('visibilitychange',loadVisibleRankings);
  rankings.load().catch(()=>{});
}
function message(el, text, error = false) {
  el.textContent = text;
  el.hidden = !text;
  el.dataset.error = String(error);
  if (text) el.scrollIntoView({ block: 'nearest' });
}
export function homecoming({ tr, context, goToClass, wear, currentWear, enterMenu = () => {}, onVisitorCount, tour = false }) {
  const query = new URLSearchParams(location.search);
  const book = $('returns'),
    feedback = $('feedback'),
    status = $('returnStatus'),
    noteStatus = $('noteStatus');
  $('keepCard').hidden = !online;
  const form = $('returnForm'),
    name = $('alName'),
    student = $('alNumber'),
    year = $('alYear'),
    grade = $('alClass'),
    custom = $('alCustom');
  let entry = ownCard(),
    editing = false,
    trim = '',
    autoTrim = true,
    removeNumber = false,
    pending = false,
    tab = 'card',
    uniform = 'blue',
    dressingCard = false,
    model = recall(MODEL) === 'boy' ? 'boy' : 'girl',
    viewer = null;
  let painting = false;
  const paint = cardPainter($('passCanvas'), () => refresh());
  const classValue = () => Number(grade.value === 'more' ? custom.value.normalize('NFKC').trim() : grade.value);
  const currentStudent = () => normalizeNumber(student.value);
  const data = () => ({
    visitor:arrivalInfo().number,
    name: name.value.trim(),
    year: Number(year.value),
    classNo: classValue(),
    trim,
    student: currentStudent() || (!removeNumber && entry?.last ? '••••' + entry.last : ''),
  });
  function updateTrim(value, automatic) {
    trim = value;
    autoTrim = automatic;
    if (uniform !== 'black' && trim) uniform = trim;
  }
  function matchYear() {
    if (editing && autoTrim) updateTrim(graduationTrim(Number(year.value)), true);
    refresh();
  }
  function refresh() {
    if (painting) return;
    painting = true;
    try {
      const info = data();
      if (book.open && tab === 'card') {
        const kit = getViewer();
        // Trying on a uniform for the group photo must not recolour a
        // saved check-in. A blazer keeps the chosen sports trim underneath.
        const outfit = uniform === 'black' ? uniform : info.trim || uniform;
        const portrait = kit.portrait(outfit, model === 'girl', studio.choose(model));
        $('passCanvas').dataset.avatar = kit.spin ? '3d' : 'flat';
        $('passCanvas').dataset.outfit = outfit;
        paint(info, document.documentElement.lang === 'en', portrait, outfit);
      }
      $('visitDesk').hidden = !goToClass || !validClass(info.classNo) || info.classNo > 24;
      $('forgetNumber').hidden = !entry?.last || !!currentStudent();
      $('numOpt').hidden = !$('forgetNumber').hidden;
      $('forgetNumber').textContent = removeNumber ? tr('保留', 'Keep') : tr('清除', 'Clear');
      student.placeholder =
        entry?.last && !removeNumber ? tr('保留 ••', 'Keep ••') + entry.last : tr('记不清可留空', 'Optional');
      custom.hidden = grade.value !== 'more';
      for (const b of $('alTrim').querySelectorAll('button'))
        b.setAttribute('aria-pressed', String(b.value === trim));
    } finally {
      painting = false;
    }
  }
  const choose = (root, values, func) => {
    root.replaceChildren();
    for (const code of values) {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = code;
      const dot = document.createElement('i');
      dot.style.setProperty('--trim', trimColors[code] || '#191d28');
      button.append(
        dot,
        document.createTextNode(
          tr(code === 'black' ? '黑色' : trimNames[code] + '色', code[0].toUpperCase() + code.slice(1)),
        ),
      );
      button.onclick = () => func(code);
      root.append(button);
    }
  };
  const studio = faceStudio(tr, renderCoat, (text) => message($('returnStatus'), text));
  function getViewer() {
    if (!viewer) viewer = uniformViewer($('coatCanvas'));
    return viewer;
  }
  function renderCoat() {
    getViewer();
    viewer.show(uniform, model === 'girl', studio.choose(model), studio.active);
    $('coatCanvas').dataset.figure = model;
    for (const el of $('figureChoice').querySelectorAll('button[value]'))
      el.setAttribute('aria-pressed', String(el.value === model));
    for (const b of $('wearChoice').children) b.setAttribute('aria-pressed', String(b.value === uniform));
    $('coatTitle').textContent =
      uniform === 'black'
        ? model === 'girl'
          ? tr('女生黑色礼服', 'Girls’ black blazer')
          : tr('男生黑色礼服', 'Boys’ black blazer')
        : tr(
            '白色运动服 · ' + trimNames[uniform] + '袖标',
            uniform[0].toUpperCase() + uniform.slice(1) + ' trim',
          );
    $('coatAbout').textContent =
      uniform === 'black'
        ? model === 'girl'
          ? tr(
              '白衬衫配黑色翻驳领短外套，左胸是蓝色长胸标，下装为黑色长裤。',
              'White shirt, short black blazer with a blue school badge, and long black trousers.',
            )
          : tr(
              '驳领、白衬衫、蓝色长胸标和黑色直筒裤。造型参考 2014 年校方照片。',
              'Notched lapels, a white shirt and a blue badge, based on the school’s 2014 photos.',
            )
        : tr(
            '右袖的两道色条，与下摆「云」纹上的圆点同色。这里换装不影响返校登记。',
            'The double band matches the dot above the cloud. Trying a kit does not change your check-in.',
          );
    $('coatGuide').textContent = viewer.spin
      ? tr('左右拖动，看看背面', 'Drag to turn')
      : tr('校服示意图', 'Uniform sketch');
    $('coatSpin').hidden = !viewer.spin;
    $('coatZoom').hidden = !viewer.spin || studio.active;
    coatZoomLabel();
    $('coatCanvas').setAttribute(
      'aria-label',
      (model === 'girl' ? tr('女生', 'Girl') : tr('男生', 'Boy')) + ' · ' + $('coatTitle').textContent,
    );
    $('coatLeft').setAttribute('aria-label', tr('向左转', 'Rotate left'));
    $('coatRight').setAttribute('aria-label', tr('向右转', 'Rotate right'));
    $('wearIt').hidden = !dressingCard && !wear;
    $('wearMix').hidden = dressingCard || !wear;
    $('wearIt').textContent = dressingCard
      ? tr('用在返校卡上', 'Use on my card')
      : tr('穿这套去合影', 'Wear for a group photo');
  }
  function coatZoomLabel() {
    const full = $('coatZoom').getAttribute('aria-pressed') === 'true';
    $('coatZoom').textContent = full ? tr('近看', 'Details') : tr('全身', 'Full length');
  }
  for (const el of $('figureChoice').querySelectorAll('button[value]')) {
    el.onclick = () => {
      model = el.value;
      remember(MODEL, model);
      renderCoat();
    };
  }
  $('coatZoom').onclick = () => {
    $('coatZoom').setAttribute('aria-pressed', String(!viewer.zoom()));
    coatZoomLabel();
  };
  $('coatLeft').onclick = () => viewer.turn(-1);
  $('coatRight').onclick = () => viewer.turn(1);
  const exitWearing = (mode) => {
    book.close();
    $('atlas').close();
    wear?.(mode, model, mode === 'mix' ? null : studio.choose(model));
  };
  $('cardLook').onclick = () => {
    dressingCard = true;
    if (uniform !== 'black' && trim) uniform = trim;
    switchPane('uniform');
    $('returnTabs').querySelector('[data-tab=uniform]').focus({ preventScroll: true });
  };
  $('wearIt').onclick = () => {
    remember(OUTFIT, uniform);
    if (!dressingCard) return exitWearing(uniform);
    switchPane('card');
    $('cardLook').focus({ preventScroll: true });
  };
  $('wearMix').onclick = () => exitWearing('mix');
  function visit(number) {
    if (!goToClass || !validClass(number) || number > 24) return;
    book.close();
    $('atlas').close();
    goToClass(number);
  }
  function arrivalLine({number,total,sessions}) {
    const line=$('arrivalLine');
    line.hidden=!total;
    line.title=tr('来访人数按浏览器去重。同一浏览器 30 分钟内重复进校计 1 人次。','Visitors count browsers. Repeat entries within 30 minutes count as one visit.');
    if(!total)return;
    const n=number.toLocaleString('en-US'), t=total.toLocaleString('en-US');
    line.querySelector('b').textContent=number?tr('你是第 '+n+' 位回来的同学','You’re visitor #'+n):tr('欢迎回到云附','Welcome back');
    const c=sessions.toLocaleString('en-US');
    line.querySelector('span').textContent=tr('已有 '+t+' 位来过',t+' visitors')+
      (sessions ? tr(' · 累计访问 '+c+' 人次',' · '+c+' visits') : '');
    if(book.open&&tab==='card')refresh();
  }
  onArrival(info => {
    arrivalLine(info);
    onVisitorCount?.(info);
  });
  rankings.observe(hit => {
    const count = $('rollCount');
    count.hidden = !online || !hit?.stats.total;
    $('rankDoor').title=hit?tr('已有 '+hit.stats.total+' 人加入返校榜',hit.stats.total+' on the roll call'):'';
    count.textContent = online && hit ? (hit.stats.total > 9999 ? '9999+' : String(hit.stats.total)) : '';
  });
  const showBoard = returnBoard({
    tr,
    rankings,
    online,
    own: () => entry,
    onCard: () => switchPane('card'),
    visit: goToClass ? visit : null,
  });
  const dismissCardShare=classShare({
    button:$('copyCohort'), panel:$('cardChannels'), field:$('shareCohort'), tr,
    poster:(year,classNo)=>openClassPoster(year,classNo,tr),
    getData() {
      if(!entry)return null;
      const {year,classNo}=entry;
      const url=classInviteURL(year,classNo);
      if(!url)return null;
      $('shareCohort').value=url;
      const label=tr(year+'届 '+classNo+'班',year+' · Class '+classNo);
      return {
        year,classNo,title:tr('云大附中 · ','YUSS · ')+label,
        text:tr(label+'的老同学，一起回云附看看吧！点开就能找到我们班。',
          label+', come back to YUSS with me! Our class is already selected.')
      };
    },
  });
  function clearClassSharing() {
    dismissCardShare();
    showBoard.dismiss();
  }
  book.addEventListener('close',clearClassSharing);
  // Escape/back dismisses the innermost surface. It must not throw away
  // the selected board tab or jump the visitor back into the 3D world.
  book.addEventListener('cancel',e=>{
    const button=book.querySelector('#shareClass[aria-expanded="true"],#copyCohort[aria-expanded="true"]');
    const previous=book.querySelector('.roll-invite:not([hidden]) .roll-text');
    if(!button && !previous)return;
    e.preventDefault();
    (button || previous).click();
    button?.focus({preventScroll:true});
  });
  function switchPane(next, rank) {
    clearClassSharing();
    if (next !== 'uniform' && studio.active) studio.exit();
    if (next !== 'uniform') {
      if (tab === 'uniform' && dressingCard) remember(OUTFIT, uniform);
      dressingCard = false;
    }
    tab = next;
    book.querySelectorAll('[data-pane]').forEach((p) => (p.hidden = p.dataset.pane !== next));
    book
      .querySelectorAll('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === next)));
    if (next === 'board') showBoard(false, rank);
    if (next === 'card') refresh();
    if (next === 'uniform') renderCoat();
    book.scrollTop = 0;
  }
  for (const b of $('returnTabs').children) b.onclick = () => switchPane(b.dataset.tab);
  function options(select, placeholder, values) {
    const prior = select.value;
    select.replaceChildren(new Option(placeholder, ''));
    for (const [value, label] of values) select.add(new Option(label, String(value)));
    if ([...select.options].some((o) => o.value === prior)) select.value = prior;
  }
  function translate() {
    $('returnTabs').setAttribute('aria-label', tr('返校簿', 'Alumni book'));
    name.placeholder = tr('昵称也可以', 'Nickname');
    custom.placeholder = tr('输入班号', 'Class number');
    options(
      year,
      tr('选择年份', 'Year'),
      Array.from({ length: thisYear() - firstYear + 1 }, (_, i) => [
        thisYear() - i,
        tr(thisYear() - i + ' 届', String(thisYear() - i)),
      ]),
    );
    options(grade, tr('选择班级', 'Class'), [
      ...Array.from({ length: 24 }, (_, i) => [i + 1, tr(i + 1 + ' 班', 'Class ' + (i + 1))]),
      ['more', tr('其他班号', 'Other')],
    ]);
    choose($('alTrim').querySelector('.swatches'), Object.keys(trimNames), (c) => {
      // An explicit opt-out is also a choice. Keep it on later year changes.
      updateTrim(trim === c ? '' : c, false);
      refresh();
    });
    choose($('wearChoice'), [...Object.keys(trimNames), 'black'], (c) => {
      uniform = c;
      if (editing && dressingCard && c !== 'black') updateTrim(c, false);
      if (!dressingCard) remember(OUTFIT, uniform);
      renderCoat();
    });
    $('returnNotice').textContent = online
      ? tr(
          '点下方按钮，班级就能上榜。届别、班级、袖标和选填学号存入私有飞书表，只公开人数。昵称和形象只留在本机。',
          'Join with your year and class. These, optional trim and student no. go to a private Feishu table. Only totals are public. Name and avatar stay here.',
        )
      : tr(
          '离线版可以在本机制作返校卡。在线登记才会计入返校榜。',
          'Make a card offline. Only online check-ins count toward the roll call.',
        );
  }
  function resetFields() {
    name.value = entry?.name || '';
    student.value = '';
    // Older records have no autoTrim flag. Preserve even an empty trim
    // until the visitor explicitly chooses one or withdraws the check-in.
    updateTrim(entry?.trim || '', !entry || entry.autoTrim === true);
    year.value = String(entry?.year || '');
    grade.value = entry?.classNo > 24 ? 'more' : String(entry?.classNo || '');
    custom.value = entry?.classNo > 24 ? entry.classNo : '';
    removeNumber = false;
    refresh();
  }
  function mode(kind) {
    editing = kind === 'form';
    dismissCardShare();
    message(status, '');
    $('returnDone').hidden = kind !== 'done';
    $('confirmRemove').hidden = kind !== 'remove';
    form.hidden = !editing;
    $('cancelEdit').hidden = !entry;
    $('returnSubmit').textContent = online
      ? entry
        ? tr('保存修改', 'Save changes')
        : tr('我回来了', 'I’m back')
      : tr('保存本机返校卡', 'Save offline card');
    if(editing)$('extraFields').open=Boolean(entry && (entry.name || entry.last));
    if (kind === 'done') {
      $('returnDone').querySelector('h3').textContent = tr(
        '欢迎回来，' + (entry.name || '同学') + '。',
        'Welcome back' + (entry.name ? ', ' + entry.name : '') + '!',
      );
      $('returnDone').querySelector('p').textContent =
        tr(
          '你已加入 ' + entry.year + ' 届初三（' + entry.classNo + '）班。',
          'You checked in for ' + entry.year + ', Class ' + entry.classNo + '.',
        ) + (entry.last ? tr('返校卡上的学号已遮挡。', ' Your student number is masked on the card.') : '');
      $('returnBook').setAttribute('aria-pressed', 'true');
    } else if (!entry) $('returnBook').setAttribute('aria-pressed', 'false');
  }
  function startBook(initial = 'card', rank) {
    if (book.open || feedback.open) return;
    enterMenu();
    translate();
    arrivalLine(arrivalInfo());
    if (!editing && !pending) {
      entry = ownCard();
      mode(entry ? 'done' : 'form');
      resetFields();
      // A class link may suggest a cohort, never a name or student number,
      // and never changes a saved check-in without a deliberate edit.
      const y = Number(query.get('year')),
        c = Number(query.get('group'));
      if (!entry && validYear(y) && validClass(c)) {
        year.value = y;
        grade.value = c <= 24 ? c : 'more';
        custom.value = c > 24 ? c : '';
        matchYear();
      }
    } else refresh();
    const chosen = currentWear?.();
    const preview = query.get('uniform');
    dressingCard = false;
    const savedOutfit = recall(OUTFIT);
    uniform = [preview, savedOutfit, chosen, trim].find(isOutfit) || 'blue';
    if (initial !== 'uniform' && uniform !== 'black' && trim) uniform = trim;
    book.showModal();
    switchPane(initial, rank);
    $('returnTabs').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  $('returnBook').onclick = () => startBook();
  $('mapReturn').onclick = $('rankDoor').onclick = () => startBook('board');
  $('visitDesk').onclick = () => visit(classValue());
  $('viewBoard').onclick = () => switchPane('board');
  $('removeCard').onclick = () => {
    mode('remove');
    $('keepEntry').focus();
  };
  $('keepEntry').onclick = () => mode('done');
  $('changeCard').onclick = () => {
    resetFields();
    mode('form');
  };
  $('cancelEdit').onclick = () => {
    resetFields();
    mode('done');
  };
  $('forgetNumber').onclick = () => {
    removeNumber = !removeNumber;
    refresh();
  };
  grade.onchange = () => {
    refresh();
    if (grade.value === 'more') custom.focus();
  };
  form.oninput = () => {
    message(status, '');
    refresh();
  };
  year.onchange = matchYear;
  $('cardPrint').addEventListener('close', () => $('cardImage').removeAttribute('src'));
  function saveCard() {
    refresh();
    const src = $('passCanvas').toDataURL('image/png');
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      // iPhone WeChat can save an actual image on long press. Never send
      // this personalised PNG to the public invitation image service.
      $('cardImage').src = src;
      $('cardImage').alt = tr('返校纪念卡', 'My alumni card');
      $('cardPrint').showModal();
      return;
    }
    const link = document.createElement('a');
    link.download = tr('云大附中-返校纪念卡', 'YUSS-alumni-card') + '.png';
    link.href = src;
    document.body.append(link);
    link.click();
    link.remove();
  }
  $('keepCard').onclick = saveCard;
  const problem = (e) =>
    e.kind === 'offline'
      ? tr('服务暂未接通，内容保留在本页。', 'This service is offline. Your draft stays on this page.')
      : e.status === 429
        ? tr('操作有些频繁，请稍等一分钟再试。', 'Too many requests. Try again in a minute.')
        : e.status === 400
          ? tr('请检查填写的内容，再试一次。', 'Please check the form and try again.')
          : tr(
              '暂时没能确认提交结果，内容已保留。可稍后重试，不会重复计数。',
              'We could not confirm delivery. Your draft is here. It is safe to retry.',
            );

  async function submit(withdraw) {
    if (pending) return;
    const info = data();
    const wrong = (field, zh, en) => {
      if(field===student)$('extraFields').open=true;
      field.focus();
      message(status, tr(zh, en), true);
    };
    if (!online && !withdraw) {
      saveCard();
      message(status, tr('已在本机生成，不计入线上统计。', 'Saved on this device. Not counted online.'));
      return;
    }
    if (!withdraw) {
      if (!validYear(info.year)) return wrong(year, '请选择毕业年份。', 'Choose a graduation year.');
      if (!validClass(info.classNo))
        return wrong(grade.value === 'more' ? custom : grade, '请选择初三班级。', 'Choose a class number.');
      const num = currentStudent();
      if (!validNumber(num) || num.startsWith('-') || num.endsWith('-') || num.includes('--'))
        return wrong(
          student,
          '请填当年的校内学号，记不清可以留空。',
          'Use your school number or leave it blank.',
        );
    }
    // Never infer receipt ownership from an identifier supplied in a URL.
    const key = entry ? recall(RECEIPT) : keyOfVisit();
    if (!key)
      return message(
        status,
        tr(
          '浏览器无法保存撤回凭证，未提交。仍可保存本机卡片。',
          'Browser storage unavailable. Nothing sent. You can still save a card.',
        ),
        true,
      );
    const number = currentStudent() || (!removeNumber && entry?.last ? null : '');
    const request = withdraw
      ? { action: 'withdraw', key }
      : { action: 'register', key, year: info.year, classNo: info.classNo, trim: info.trim, student: number };
    pending = true;
    const controls = book.querySelectorAll('button:not(.close),input,select');
    controls.forEach((el) => (el.disabled = true));
    message(status, tr('正在保存…', 'Saving…'));
    try {
      await api(request);
      rankings.invalidate();
      // Refill the anonymous cache without attaching another pair of
      // visit-count listeners on every edit or withdrawal.
      loadVisibleRankings();
      if (withdraw) {
        entry = null;
        remember(CARD, null);
        remember(RECEIPT, null);
        resetFields();
        mode('form');
        message(status, tr('已撤回。登记信息已清空。', 'Withdrawn. Your check-in details were cleared.'));
      } else {
        remember(OUTFIT, uniform);
        // Keep only a masked hint for the card, not the student number.
        const last = number === null ? entry.last : number ? (number.length >= 4 ? number.slice(-2) : '••') : '';
        entry = { name: info.name, year: info.year, classNo: info.classNo, trim: info.trim, autoTrim, last };
        const saved = remember(CARD, JSON.stringify(entry));
        resetFields();
        mode('done');
        if (!saved)
          message(
            status,
            tr('已登记。本机无法保存卡片，请先下载。', 'Checked in. Download the card before leaving.'),
            true,
          );
      }
      if (book.open) book.scrollTop = 0;
    } catch (e) {
      if (e.kind === 'missing') {
        removeNumber = true;
        refresh();
      }
      message(status, problem(e), true);
    } finally {
      pending = false;
      controls.forEach((el) => (el.disabled = false));
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    submit(false);
  };
  $('confirmWithdraw').onclick = () => submit(true);

  const note = $('noteText'),
    emailField = $('noteEmail'),
    btn = $('noteSubmit'),
    attach = $('noteAttach');
  let draftScene = null,
    posting = false,
    retry = null;
  const pickPhoto=$('noteFile'), pickVideo=$('noteVideoFile');
  const picture=$('notePreview'), player=$('noteVideo');
  const photoButton=$('addPhoto'), videoButton=$('addVideo'), remove=$('clearPhoto');
  let media=null, preparing=null;
  function discard(){
    if(media?.url){
      player.pause();
      player.removeAttribute('src');
      player.load();
      URL.revokeObjectURL(media.url);
    }
    media=null;
    picture.removeAttribute('src');
    retry=null;
  }
  function paintMedia(){
    const clip=media?.kind==='video';
    picture.hidden=!media||clip;
    player.hidden=!clip;
    remove.hidden=!media&&!preparing;
    remove.setAttribute('aria-label',preparing?tr('取消处理','Cancel'):tr('移除附件','Remove attachment'));
    if(clip && player.src!==media.url)player.src=media.url;
    else if(media&&!clip&&!picture.hasAttribute('src'))picture.src='data:image/jpeg;base64,'+media.bytes;
    photoButton.querySelector('span').textContent=media?tr('换照片','Use photo'):tr('添加照片','Add photo');
    videoButton.querySelector('span').textContent=media?tr('换视频','Use video'):tr('添加视频','Add video');
    if(!preparing){
      $('photoInfo').textContent=media ?
        [(clip && media.seconds?media.seconds+' s':null),media.width+' × '+media.height,Math.ceil(media.size/1024)+' KB',
          media.compressed?tr('已压缩','Compressed'):null].filter(Boolean).join(' · ') :
        tr('可选一项。照片最大 24 MB。视频支持 MP4、MOV、WebM，超过 4 MB 时可在本机尝试压缩 60 秒以内的片段。',
          'Add one photo (24 MB) or MP4, MOV or WebM clip. Clips over 4 MB can be compressed here if up to 60 seconds long.');
    }
    count();
  }
  async function addMedia(file){
    if(posting||preparing||!file)return;
    player.pause();
    const control=new AbortController(),clip=isClip(file);
    preparing=control;
    paintMedia();
    $('photoInfo').textContent=clip?tr('正在读取视频…','Checking clip…'):tr('处理照片…','Preparing photo…');
    message(noteStatus,'');
    try{
      let last=-1;
      const item=clip ? await processClip(file,control.signal,percent=>{
        if(last===percent||control.signal.aborted)return;
        last=percent;
        $('photoInfo').textContent=tr('正在本机压缩视频，请留在此页 ','Compressing here. Keep this tab open. ')+percent+'%';
      }) : {...await processPhoto(file),kind:'photo',mime:'image/jpeg'};
      if(control.signal.aborted){
        if(item.url)URL.revokeObjectURL(item.url);
        return;
      }
      discard();
      media=item;
    }catch(e){
      if(control.signal.aborted)return;
      const error=clip
        ? e.message==='play'?tr('无法播放这个视频，请选可播放的 MP4、MOV 或 WebM 文件。','Choose a playable MP4, MOV or WebM.')
          :e.message==='duration'?tr('较大的视频请剪到 60 秒以内，或选择 4 MB 以内的视频。','Trim to 60 seconds or choose a clip under 4 MB.')
          :tr('此视频未能压到 4 MB 以内，请换一个更短的片段。','Please choose a shorter clip under 4 MB.')
        :e.message==='size'?tr('请选择不超过 24 MB 的照片。','Choose a photo up to 24 MB.')
          :tr('无法读取照片，请换一张 JPG、PNG 或 WebP。','Try a readable JPG, PNG or WebP image.');
      message(noteStatus,error+(media?tr(' 已保留原附件。',' Previous attachment kept.'):''),true);
    }finally{
      if(preparing===control){
        preparing=null;paintMedia();
      }
    }
  }
  for(const [input,button]of [[pickPhoto,photoButton],[pickVideo,videoButton]]){
    button.onclick=()=>input.click();
    input.onchange=()=>{
      const file=input.files[0];
      input.value='';
      addMedia(file);
    };
  }
  remove.onclick=()=>{
    if(preparing)preparing.abort();
    else discard();
    message(noteStatus,'');
    paintMedia();
    photoButton.focus();
  };
  feedback.addEventListener('close',()=>{
    player.pause();
    preparing?.abort();
  });
  feedback.addEventListener('paste',e=>{
    const file=Array.from(e.clipboardData?.files||[]).find(f=>f.type.startsWith('image/')||isClip(f));
    if(file){e.preventDefault();addMedia(file)}
  });
  feedback.addEventListener('dragover',e=>{
    if(e.dataTransfer?.types.includes('Files'))e.preventDefault();
  });
  feedback.addEventListener('drop',e=>{
    e.preventDefault();
    addMedia(e.dataTransfer?.files?.[0]);
  });
  function count(){
    $('noteCount').textContent=note.value.length+' / '+MAX_MESSAGE;
    btn.disabled=posting||!!preparing||!note.value.trim();
    photoButton.disabled=videoButton.disabled=pickPhoto.disabled=pickVideo.disabled=posting||!!preparing;
    remove.disabled=posting;
  }
  function noteStart() {
    if (book.open || feedback.open) return;
    enterMenu();
    const keepDraft = (note.value.trim() || emailField.value.trim() || media || preparing) && draftScene;
    if (!keepDraft && !posting) {
      draftScene = context();
      attach.checked = true;
      retry = null;
      message(noteStatus, '');
    }
    note.placeholder = tr(
      '哪里和你记忆里不一样？也可以告诉我们遇到的问题。',
      'What do you remember differently? You can also report a problem.',
    );
    note.setAttribute('aria-label', tr('反馈内容', 'Feedback'));
    $('noteForm').hidden = false;
    $('noteDone').hidden = true;
    $('feedbackTitle').textContent = tr('反馈', 'Feedback');
    $('noteLocation').textContent = draftScene?.label || '';
    $('withSpot').hidden = !draftScene;
    btn.querySelector('b').textContent = online
      ? tr('发送反馈', 'Send feedback')
      : tr('保存反馈草稿', 'Save a draft');
    if (!online)
      $('notePrivacy').textContent = tr(
        '离线草稿会包含填写的邮箱、留言和附件，只保存在本机。联网后请用网站提交。',
        'Offline. Save the note, email and attachment locally, then submit on the live site later.',
      );
    paintMedia();
    feedback.showModal();
    if (!matchMedia('(pointer:coarse)').matches) note.focus({ preventScroll: true });
    feedback.scrollTop = 0;
  }
  function badEmail() {
    emailField.setAttribute('aria-invalid','true');
    message(noteStatus,tr('请检查邮箱格式，或留空后发送。','Please check the address or leave it blank.'),true);
  }
  emailField.addEventListener('invalid', badEmail);
  emailField.addEventListener('input', () => {
    retry = null;
    emailField.removeAttribute('aria-invalid');
    message(noteStatus,'');
  });
  note.addEventListener('input', () => {
    retry = null;
    message(noteStatus, '');
    count();
  });
  attach.onchange = () => {
    retry = null;
    message(noteStatus, '');
  };
  $('sendNote').onclick = noteStart;
  $('authorFeedback')?.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    $('about').close();
    noteStart();
  });
  $('noteBack').onclick = () => feedback.close();
  $('noteForm').onsubmit = async (e) => {
    e.preventDefault();
    const text = note.value.trim();
    if (!text || posting || preparing) return;
    const email = feedbackEmail(emailField.value);
    if (email === null) {
      badEmail();
      emailField.focus();
      return;
    }
    const scene = attach.checked ? draftScene : null;
    player.pause();
    if (!online) {
      const link = document.createElement('a');
      const content = text + (email ? '\n' + tr('通知邮箱 ','Email ') + email : '') + (scene ? '\n' + scene.label + '\n' + viewLink(scene) : '');
      link.href = URL.createObjectURL(
        media ? mediaDraft(content, media) : new Blob([content], { type: 'text/plain;charset=utf-8' }),
      );
      link.download = media ? 'YUSS-feedback.html' : 'YUSS-feedback.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2500);
      message(noteStatus, tr('草稿已保存，未上传。', 'Draft saved locally. Nothing sent.'));
      return;
    }
    posting = true;
    count();
    note.readOnly = emailField.readOnly = true;
    attach.disabled = true;
    message(noteStatus, tr('正在发送…', 'Sending…'));
    try {
      retry ||= noteID();
      await api(
        { action: 'feedback', id: retry, message: text, scene, ...(email ? { email } : {}), ...(media ? { media: media.bytes } : {}) },
        media?.kind || '',
      );
      discard();
      paintMedia();
      note.value = emailField.value = '';
      emailField.removeAttribute('aria-invalid');
      draftScene = null;
      retry = null;
      $('noteForm').hidden = true;
      $('noteDone').hidden = false;
      if (feedback.open) $('noteBack').focus();
    } catch (err) {
      message(
        noteStatus,
        media && [413, 415].includes(err.status)
          ? tr(
              '附件的格式或大小不符合要求。可更换附件，或移除后只发文字。',
              'Replace the attachment or remove it to send just the text.',
            )
          : problem(err),
        true,
      );
    } finally {
      posting = false;
      note.readOnly = emailField.readOnly = false;
      attach.disabled = false;
      count();
    }
  };
  // Keep draft navigation and IME keystrokes away from the scene, including
  // when the book was opened on top of the atlas.
  // WebKit may still target the closed dialog while restoring focus.
  for (const d of [feedback, book]) {
    d.addEventListener('keydown', (e) => {
      if (d.open || e.isComposing) e.stopPropagation();
    });
  }
  window.addEventListener('storage', (e) => {
    if ((e.key === CARD || e.key === RECEIPT || !e.key) && !pending) {
      entry = ownCard();
      editing = false;
      if (book.open) {
        resetFields();
        mode(entry ? 'done' : 'form');
        if (tab === 'board') showBoard();
      }
    }
  });
  if (entry) $('returnBook').setAttribute('aria-pressed', 'true');
  if (tour) {
    onFirstGesture();
    const header = $('tour').querySelector('header');
    const bar = document.createElement('div');
    bar.className = 'tourActions';
    bar.append($('returnBook'), $('sendNote'), $('again'));
    header.append(bar);
  }
  return () => {
    if (query.has('feedback')) noteStart();
    else if (query.has('book')) {
      startBook(
        query.get('book') === 'face'
          ? 'uniform'
          : ['uniform', 'board'].includes(query.get('book'))
            ? query.get('book')
            : 'card',
        query.get('rank'),
      );
      if (query.get('book') === 'face') studio.edit();
    }
  };
}
