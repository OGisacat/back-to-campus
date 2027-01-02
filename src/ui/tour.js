import { scopedPath } from '../shared/school-address.cjs';
import { linkedRoomId, lectureRoomId } from '../engine/directory.js';
import { spots, findSpot } from './spots.js';
import festivalViews from '../grounds/festival-views.json';
import { icon } from './icons.js';
import { homecoming } from '../alumni/homecoming.js';
const $ = (id) => document.getElementById(id);
export function photoTour(english, query, forced, welcome) {
  const translations = (zh, en) => (english ? en : zh);
  const room=linkedRoomId(query.get('room')) || '';
  const minRoom=/^mn-[2-6]0([478])$/.exec(room);
  const roomView = room===lectureRoomId ? 'lecture'
    : room==='cm-201' ? 'mediahall'
    : minRoom && {4:'desk',7:'minoffice',8:'officeb'}[minRoom[1]];
  let index = spots.indexOf(
    findSpot(
      query.get('walk') === 'wenhua' ? 'wenhua' : query.get('walk') === 'wenchang'
        ? 'wenchang'
        : query.get('walk') === 'west'
          ? 'westwalk'
          : query.get('walk') === 'landing' ? 'minfoyer'
          : query.get('walk') === 'staff' ? 'minoffice'
          : ['weststore','westmotor'].includes(query.get('walk')) ? 'westentry'
          : query.get('walk') === 'ramp' ? 'access' : query.get('walk') === 'tower'
            ? 'baysteps'
            : query.get('walk') === 'third' ? 'westbike' : query.get('walk') === 'minfloor' ? 'minwest' : query.get('walk') === 'gallery'
              ? 'gallerygate'
              : ['second', 'cycle'].includes(query.get('walk'))
                ? 'parkstairs'
                : query.get('walk') === 'parking'
                  ? 'bikes'
                  : query.get('walk') === 'min'
                    ? 'corner'
                    : query.get('walk') === 'arrival'
                      ? 'bridgewalk'
                      : query.get('walk') === 'break'
                        ? 'volley'
                        : query.get('walk') === 'north'
                          ? 'court'
                          : query.has('class')
                            ? (query.get('class')==='305'?'minfive':query.get('class')==='310'?'desk':'classroom')
                            : roomView || query.get('spot') || room,
    ) || spots[0],
  );
  if(query.get('event')==='1' && !query.has('walk') && !query.has('spot') && !query.has('class') && !roomView)
    index=spots.indexOf(findSpot('anniversary'));
  const files = JSON.parse($('tour-images').textContent);
  const festival = query.get('event') === '1';
  document
    .querySelectorAll('#loading,#hud,#main,.shade,#transit,#flash,#blink')
    .forEach((n) => (n.hidden = true));
  const el = document.createElement('main');
  el.id = 'tour';
  el.innerHTML = `<section>
 <header><div><h1>${translations('云大附中', 'YUSS · 121 Campus')}</h1>
 <small>${translations('一二一校区影集', '121 Street')}</small></div>
 <a id="again">${translations(forced ? '三维漫游' : '重试三维漫游', forced ? '3D tour' : 'Retry 3D')}</a></header>
 <figure><img id="scenePhoto" alt=""><button class="back" aria-label="${translations('上一张', 'Previous')}">${icon('chevron')}</button><button class="next" aria-label="${translations('下一张', 'Next')}">${icon('chevron')}</button></figure>
 <div id="photoMeta"><b></b><span></span></div>
 <nav></nav><p></p></section>`;
  document.body.appendChild(el);
  const share = document.createElement('button');
  share.type = 'button';
  share.id = 'tourShare';
  share.innerHTML = icon('share');
  share.setAttribute('aria-label', translations('分享校园', 'Share campus'));
  share.onclick = () => $('shareCampus').click();
  el.querySelector('header').insertBefore(share, $('again'));
  const url = new URL(location.href);
  url.searchParams.delete('tour');
  url.searchParams.delete('opening');
  $('again').href = url.href;
  const recovery = window.campusBoot?.mode==='album';
  if (recovery) {
    $('again').textContent=translations('重试三维漫游','Retry 3D');
    $('again').onclick = e=>{
      e.preventDefault();
      window.campusBoot.guard.retry();
    };
  }
  const nav = el.querySelector('nav');
  function show(n) {
    index = (n + spots.length) % spots.length;
    const spot = spots[index];
    // Use the same destinations as in 3D. A holiday photo does not add
    // a duplicate entry to the gallery or a fetch during normal gameplay.
    const holiday = festival && (spot.id !== 'court' || query.get('bank') !== '0');
    const photo = (holiday && festivalViews[spot.id]?.image) || spot.id;
    const filename = photo + '.webp';
    $('scenePhoto').src = files[photo] || (location.protocol === 'file:' ? './' : scopedPath(location.pathname) + '/') + 'tour/' + filename;
    $('scenePhoto').alt = english ? spot.en : spot.zh;
    $('photoMeta').firstChild.textContent =
      String(index + 1).padStart(2, '0') + ' / ' + spots.length + '   ' + (english ? spot.en : spot.zh);
    $('photoMeta').lastChild.textContent = spot.note[Number(english)];
    [...nav.children].forEach((b, i) => b.setAttribute('aria-current', String(index === i)));
    // The list wraps below the picture. Scrolling to a destination
    // button hides its photo on small screens, including on shared links.
    el.scrollTop = 0;
  }
  for (let [i, s] of spots.entries()) {
    const button = document.createElement('button');
    button.textContent = english ? s.en : s.zh;
    button.onclick = () => show(i);
    nav.append(button);
  }
  el.querySelector('p').textContent =
    (recovery ? translations('三维漫游连续启动中断，先为你打开影集。','Opening the gallery after repeated interruptions. ') : forced
      ? ''
      : translations(
          '当前浏览器未能启动 WebGL 2，已切换到静态影集。',
          'WebGL 2 is unavailable. Showing the photo tour. ',
        )) + translations('非官方示意重建，仅供浏览。', 'Unofficial reconstruction for viewing only.');
  el.querySelector('.next').onclick = () => show(index + 1);
  el.querySelector('.back').onclick = () => show(index - 1);
  window.addEventListener('keydown', (e) => {
    if (el.inert || document.querySelector('dialog[open]')) return;
    if (e.code === 'ArrowRight') show(index + 1);
    else if (e.code === 'ArrowLeft') show(index - 1);
  });
  show(index);
  function enterTour() {
    el.inert = false;
    document.body.dataset.ready = 'tour';
    homecoming({
      tr: translations,
      tour: true,
      context: () => ({ label: spots[index].zh, tour: spots[index].id }),
    })();
  }
  if (welcome) {
    el.inert = true;
    $('loading').hidden = false;
    welcome(enterTour);
  } else enterTour();
}
