import { flatJacket } from '../people/uniform-pattern.js';
import { trimColors, trimNames, graduationTrim } from '../shared/return-data.mjs';
// A fictional avatar built from bounded controls. No biometric inputs or
// derived images are sent to registration, feedback or a shared URL.
const $ = (id) => document.getElementById(id);
const fields = ['jaw', 'eye', 'gap', 'brow', 'smile'];
const hair = ['short', 'part', 'tail', 'bob'];
const frames = ['none', 'round', 'square'];
const storageKey = (id) => 'yuss121.local.avatar.' + id + '.1';
const fresh = (id) => ({
  jaw: 0,
  eye: 0,
  gap: 0,
  brow: 0,
  smile: 30,
  hair: id === 'girl' ? 'tail' : 'short',
  tone: 1,
  frames: 'none',
});
export function faceFor(model) {
  const initial = fresh(model);
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(model)));
    if (!value) return initial;
    for (const k of fields) if (Number.isInteger(value[k]) && Math.abs(value[k]) <= 100) initial[k] = value[k];
    if (hair.includes(value.hair)) initial.hair = value.hair;
    if (frames.includes(value.frames)) initial.frames = value.frames;
    if ([0, 1, 2, 3].includes(value.tone)) initial.tone = value.tone;
  } catch {}
  return initial;
}
// The live draft is separate from both stored profiles. Closing the sheet
// or changing tabs never applies an unfinished face or outfit.
const hairIcons = {
  short: 'M4 14Q1 4 10 2Q22 1 20 15L17 10L16 12L14 9L10 11L8 9L5 13Z',
  part: 'M4 16Q0 4 9 3Q19 0 21 10L20 16Q18 9 15 7Q12 11 6 11Z',
  tail: 'M5 13Q3 4 11 3Q17 2 20 8Q22 6 23 10Q23 18 20 22Q21 14 18 11L16 8L14 11L10 9L7 12Z',
  bob: 'M2 19Q5 14 3 11Q2 3 11 2Q21 1 21 11Q20 15 22 18L17 21V11L14 9L13 11L8 10L6 12L7 21Z',
};
function symbol(type, value) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  if (type==='hair') {
    svg.innerHTML = '<path d="M5 12q0 8 7 10 7-2 7-10" stroke="currentColor" fill="none" stroke-width="1.5"/><path d="'+hairIcons[value]+'" fill="currentColor" stroke="none"/>';
  } else {
    const frame = value==='round' ? '<circle cx="6" cy="13" r="4.5"/><circle cx="18" cy="13" r="4.5"/>' :
      '<rect x="1.5" y="9" width="9" height="7" rx="1.5"/><rect x="13.5" y="9" width="9" height="7" rx="1.5"/>';
    svg.innerHTML = value==='none' ? '<path d="M3 12q3-4 6 0m6 0q3-4 6 0"/>' :
      frame+'<path d="M10.5 12h3M2 11l1-5m19 5-1-5"/>';
  }
  return svg;
}
export function faceStudio(tr, viewer, done) {
  const box = $('returns'), options = $('faceOptions');
  const saved = {girl:faceFor('girl'),boy:faceFor('boy')};
  let draft=null, frame=0, full=false, section='style', ready=false;
  const face=()=>draft.profiles[draft.gender];
  function populate(){
    if(ready)return;
    ready=true;
    function choices(key, values, labels){
      const row=$(key+'Options');
      values.forEach((v,i)=>{
        const b=document.createElement('button'), label=tr(...labels[i]);
        b.type='button';b.value=v;b.setAttribute('aria-label',label);
        if(key==='tone'){
          const dot=document.createElement('i');
          dot.style.background=['#efc3a2','#daa57f','#bc8763','#955e46'][i];b.append(dot);
        }else b.append(symbol(key,v),document.createTextNode(label));
        b.onclick=()=>{face()[key]=v;sync()};
        row.append(b);
      });
    }
    choices('hair',hair,[['短发','Short'],['侧分','Side'],['马尾','Ponytail'],['波波头','Bob']]);
    choices('tone',[0,1,2,3],[['浅杏色','Light'],['暖杏色','Warm'],['小麦色','Tan'],['深棕色','Brown']]);
    choices('frames',frames,[['不戴','None'],['圆框','Round'],['方框','Square']]);
    for(const code of ['orange','blue','yellow','black']){
      const button=document.createElement('button');
      button.value=code;button.type='button';
      const shirt=document.createElement('canvas');
      shirt.width=188;shirt.height=170;shirt.setAttribute('aria-hidden','true');
      button.append(shirt,document.createTextNode(code==='black'?tr('礼服','Blazer'):tr(trimNames[code]+'色',code)));
      button.onclick=()=>{draft.outfit=code;draft.outfitChanged=true;sync()};
      $('wearChoice').append(button);
    }
  }
  function render(){
    if(!draft)return;
    const figure=viewer();
    figure.show(draft.outfit,draft.gender==='girl',face(),!full);
    $('coatCanvas').dataset.figure=draft.gender;
    $('coatCanvas').dataset.outfit=draft.outfit;
    $('coatFrame').dataset.view=full?'full':'close';
    $('coatSpin').hidden=!figure.spin;
    $('coatNear').setAttribute('aria-pressed',String(!full));
    $('coatZoom').setAttribute('aria-pressed',String(full));
    $('coatCanvas').setAttribute('aria-label',tr('我的形象','My avatar')+' · '+$('coatTitle').textContent);
  }
  function sync(){
    if(!draft)return;
    for(const key of ['hair','tone','frames']){
      for(const el of $(key+'Options').children)el.setAttribute('aria-pressed',String(el.value===String(face()[key])));
    }
    for(const el of $('figureChoice').children)el.setAttribute('aria-pressed',String(el.value===draft.gender));
    for(const input of options.querySelectorAll('input[type=range]')){
      input.value=face()[input.name];
      input.style.setProperty('--progress',((100+Number(input.value))/2)+'%');
    }
    const {outfit,gender}=draft;
    for(const b of $('wearChoice').children){
      b.setAttribute('aria-pressed',String(b.value===outfit));
      const shirt=b.firstElementChild;
      if(shirt.dataset.model===gender)continue;
      const g=shirt.getContext('2d');
      g.clearRect(0,0,shirt.width,shirt.height);
      flatJacket(g,6,2,176,b.value,gender==='girl');
      shirt.dataset.model=gender;
    }
    $('coatFrame').style.setProperty('--band',trimColors[outfit]||'#19222c');
    $('coatTitle').textContent=outfit==='black'?tr('黑色礼服','Black blazer'):
      tr('运动服 · '+trimNames[outfit]+'色袖标',outfit+' trim');
    const suggested=graduationTrim(draft.year);
    $('outfitHint').textContent=suggested?
      tr(draft.year+' 届 · '+trimNames[suggested]+'色袖标','Class of '+draft.year+' · '+suggested+' trim'):
      tr('选好毕业年份，运动服会换上那一届的颜色。','Select a graduation year to match your class colours.');
    render();
  }
  function detail(key) {
    section=key;
    for(const el of options.querySelectorAll('[data-detail]'))el.setAttribute('aria-pressed',String(el.dataset.detail===key));
    for(const panel of options.querySelectorAll('[data-design]'))panel.hidden=panel.dataset.design!==key;
    full=key==='clothes';
    sync();
  }
  for(const el of $('figureChoice').children)el.onclick=()=>{draft.gender=el.value;sync()};
  for(const el of options.querySelectorAll('[data-detail]'))el.onclick=()=>detail(el.dataset.detail);
  $('coatLeft').onclick=()=>viewer().turn?.(-1);
  $('coatRight').onclick=()=>viewer().turn?.(1);
  $('coatNear').onclick=()=>{full=false;render()};
  $('coatZoom').onclick=()=>{full=true;render()};
  options.addEventListener('input',e=>{
    if(!draft||!fields.includes(e.target.name))return;
    const v=Number(e.target.value);
    face()[e.target.name]=v;
    e.target.style.setProperty('--progress',((100+v)/2)+'%');
    cancelAnimationFrame(frame);frame=requestAnimationFrame(render);
  });
  $('faceReset').onclick=()=>{
    if(section==='clothes'){
      draft.outfit=graduationTrim(draft.year)||draft.initial;
      draft.outfitChanged=true;
    }else draft.profiles[draft.gender]=fresh(draft.gender);
    sync();
  };
  $('faceShuffle').onclick=()=>{
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    if(section==='clothes'){
      draft.outfit=pick(['orange','blue','yellow','black'].filter(c=>c!==draft.outfit));
      draft.outfitChanged=true;
    }else{
      for(const k of fields)face()[k]=Math.round(Math.random()*160-80);
      face().hair=pick(hair);face().frames=pick(frames);face().tone=pick([0,1,2,3]);
    }
    sync();
  };
  function discard(){
    cancelAnimationFrame(frame);
    draft=null;
    delete box.dataset.studio;
  }
  function finish(save){
    if(!draft)return;
    const {gender,outfit,outfitChanged}=draft;
    let stored=true;
    if(save){
      saved[gender]={...face()};
      try {
        localStorage.setItem(storageKey(gender),JSON.stringify(saved[gender]));
      }catch{stored=false}
    }
    discard();
    done(save?{gender,outfit,outfitChanged,stored}:null);
  }
  $('faceSave').onclick=()=>finish(true);
  $('faceCancel').onclick=()=>finish(false);
  box.addEventListener('cancel',e=>{if(draft){e.preventDefault();finish(false)}});
  box.addEventListener('close',()=>{if(!box.open)discard()});
  return {
    profile:id=>saved[id],
    reloadProfile(key) {
      let changed=false;
      for (const id of ['girl','boy']) {
        if (key && key !== storageKey(id)) continue;
        // Never replace the copy being edited in this window.
        saved[id]=faceFor(id);
        changed=true;
      }
      return changed;
    },
    render,
    discard,
    edit(gender,outfit,year){
      if(draft)return;
      populate();
      draft={gender,outfit,year,initial:outfit,outfitChanged:false,profiles:{girl:{...saved.girl},boy:{...saved.boy}}};
      box.dataset.studio='on';
      viewer().center?.();
      detail('style');
      box.scrollTop=0;
    },
  };
}
