import { onArrival, arrivalInfo } from './arrival-count.js';
import { schoolBase, classInviteURL } from '../shared/school-address.cjs';
import { showPoster } from '../sharing/share-sheet.js';
import { classShare } from '../sharing/class-share.js';
import { byNumber, ranked, classSlots } from './roll-ranking.mjs';
import { icon } from '../ui/icons.js';
import { trimNames, trimColors, subjects } from '../shared/return-data.mjs';
import { create } from './alumni-art.js';

const $ = id => document.getElementById(id);
const num = n => n.toLocaleString('en-US');
const make = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
};

function same(k,a,b) {
  if (k==='subjects') return !!b?.subjects?.includes(a.subject);
  return !!b && (k==='classes' ? a.year===b.year && a.classNo===b.classNo :
    k==='numbers' ? a.classNo===b.classNo : k==='years' ? a.year===b.year : a.trim===b.trim);
}
const className = (c,tr) => tr(c.year+'届 '+c.classNo+'班',c.year+' · Class '+c.classNo);
const rankName = (c,tr) => tr((c.tied?'并列':'')+'第 '+c.rank+' 名',(c.tied?'Tied ':'')+'#'+c.rank);
export function invitation(c,tr) {
  const heading = c.rank===1 ? tr('当年是第一名，这次又拿到了。','First then. First again.') :
    c.gap===1 ? tr('就差一个人。你今天有空回趟云附吗？','One more to draw level. Coming back?') :
    c.rank<=3 ? tr('毕业这么多年，我们班又进前三了。','All these years later, we’re in the top three.') :
    tr('上次这么盼着全班到齐，还是拍毕业照。','Remember gathering for our class photo?');
  const info = tr(className(c,tr)+'，已有 '+num(c.count)+' 人返校，'+(c.tied?'并列':'暂列')+'全校第 '+c.rank+' 名。',
    className(c,tr)+' · '+num(c.count)+' back · '+rankName(c,tr));
  const detail = c.gap===null ? tr('老同学，一二一大街校门口见。','See you at the school gate.') :
    tr('再来 '+num(c.gap)+' 人追平，'+num(c.gap+1)+' 人反超。','Another '+num(c.gap)+' to tie, '+num(c.gap+1)+' to pass.');
  return {heading,info,detail,link:classInviteURL(c.year,c.classNo)};
}

export function returnBoard({tr,rankings,online,own,onCard,onSubjects,visit}) {
  const host=$('boardPane');
  let rev=0, selected='classes', expanded=false, dismissShare;
  function leaveInvitation(){
    dismissShare?.();
    dismissShare=null;
    inviteView.replaceChildren();
    inviteView.hidden=true;
  }
  const keys=['colors','subjects','years','numbers','classes'];
  const labels=kind=>({classes:tr('班级','Class'),numbers:tr('班号','No.'),years:tr('届别','Year'),colors:tr('袖标','Trim'),subjects:tr('课程','Subject')})[kind];
  const title=(k,r)=>k==='classes'?className(r,tr):k==='numbers'?tr(r.classNo+' 班','Class '+r.classNo):k==='years'?tr(r.year+' 届',String(r.year)):
    k==='subjects'?tr(...subjects[r.subject]):tr(trimNames[r.trim]+'色',r.trim.slice(0,1).toUpperCase()+r.trim.slice(1));
  const gate=$('ticketGate');
  const picture=()=> {
    const image=make('img','roll-photo');
    image.alt=''; image.src=gate.src; return image;
  };
  const withId=(tag,cls,id,text)=>{const el=make(tag,cls,text);el.id=id;return el};
  const action=(name,cls,fn,id)=>{const b=make('button',cls,name);if(id)b.id=id;b.onclick=fn;return b};
  const textFor = r => r.gap===null ?
    tr(r.tied?'并列第一，班里还有谁没来？':'当年是第一名，这次又拿到了。',r.tied?'Sharing first place.':'First then. First again.') :
    tr('再来 '+num(r.gap)+' 人追平，'+num(r.gap+1)+' 人反超。',num(r.gap)+' to tie · '+num(r.gap+1)+' to pass');
  const section=make('div','roll');
  const head=make('div','roll-head');
  const total=withId('div','roll-count','boardIntro');total.setAttribute('role','status');
  const stamp=make('span','roll-stamp','云附');
  const caption=make('div','roll-caption');
  caption.append(make('span','roll-years','YUSS   /   1927 — 2027'),make('h3','roll-title',tr('百年返校榜','Centenary roll call')),total);
  const refresh=action(tr('刷新','Refresh'),'roll-refresh',()=>show(true),'refreshBoard');
  head.append(picture(),caption,stamp,refresh);
  const freshness=make('div','roll-fresh');
  freshness.setAttribute('role','status');
  const visits=make('div','roll-visits');
  function visitText({number,total,sessions}){
    visits.hidden=!total;
    if(!total)return;
    const counts=make('div','visit-numbers');
    function metric(label,value,unit) {
      const el=make('div','visit-metric');
      el.append(make('span','',label),make('strong','',num(value)),make('small','',unit));
      return el;
    }
    if(sessions)counts.append(metric(tr('累计访问','Visits'),sessions,tr('人次','')));
    counts.append(metric(tr('来访人数','Visitors'),total,tr('位','')));
    if(number)counts.append(metric(tr('你是第','Your No.'),number,tr('位','')));
    const note=tr('2026.12.29 起','Since Dec 29, 2026')+(sessions
      ? tr(' · 同一浏览器 30 分钟内计 1 人次',' · One visit per browser per 30 min')
      : tr(' · 来访人数按浏览器去重',' · Visitors counted by browser'));
    visits.replaceChildren(counts,make('small','visit-note',note));
  }
  onArrival(visitText);
  const nav=withId('div','roll-nav','leaderLists');
  nav.setAttribute('role','group');
  nav.setAttribute('aria-label','返校榜分类');
  const body=withId('div','roll-body','boardQueue');
  const pinned=make('div','roll-pinned');
  const footer=make('div','roll-fine');
  const inviteView=make('div','roll-invite');inviteView.hidden=true;
  section.append(head,visits,freshness,nav,body,pinned,footer);
  host.replaceChildren(section,inviteView);
  function render(stats) {
    const user=own();
    const rows={
      classes:ranked(stats.classes), numbers:byNumber(stats.classes),
      years:ranked(stats.years), colors:ranked(stats.colors), subjects:ranked(stats.subjects||[]),
    };
    const mine=rows.classes.find(x=>same('classes',x,user));
    const myNumber=mine && rows.numbers.find(x=>same('numbers',x,user));
    // A number spans several graduating classes. Invitations always use
    // the actual class on the card, never a made-up year for this sum.
    const locateRow=({table,myEl})=>{
      if(!myEl)return;
      table.scrollTop=Math.max(0,myEl.offsetTop-table.clientHeight/2+myEl.clientHeight/2);
      table.focus({preventScroll:true});
    };
    const showMine=()=>{
      selected='classes';
      expanded=true;
      locateRow(populate());
    };
    const participating=rows.numbers.filter(r=>r.count>0).length;
    const numberTotal=rows.numbers.reduce((sum,row)=>sum+row.count,0);
    nav.hidden=false;footer.hidden=false;
    const note=withId('div','','boardFoot',tr('按自愿登记统计，同届同班同学号只计一次，未填学号按浏览器计。','Matching year, class and student number count once. Otherwise we count by browser.'));
    const card=action(user?tr('我的返校卡','My card'):tr('我回来了','I’m back'),'roll-text',onCard,'boardCard');
    footer.replaceChildren(note,card);
    function populate(){
      const numbers=selected==='numbers', courses=selected==='subjects';
      const data=rows[selected];
      const coverage=courses ? tr('最喜欢的课 · 可多选','Favorite subjects')
        : numbers
        ? '历届合计 · '+participating+' / '+classSlots+' 个班已上榜'
        : rows.years.length+' 届 · '+num(rows.classes.length)+' 个班';
      total.replaceChildren(make('strong','',num(courses?stats.subjectTotal||0:numbers?numberTotal:stats.total)),
        make('span','',courses?tr('人参与','voted'):tr('人上榜','joined')),make('span','roll-coverage',coverage));
      nav.replaceChildren();
      for(const k of keys){
        const button=action(labels(k)+tr('榜',''),'league',()=>{
          selected=k; expanded=true; populate(); nav.querySelector('[data-kind='+k+']').focus({preventScroll:true});
        });
        button.dataset.kind=k;button.setAttribute('aria-controls','rankingRows');button.setAttribute('aria-pressed',String(k===selected));nav.append(button);
      }
      const reset=action(tr('收起','Less'),'roll-reset',()=>{expanded=false;populate();nav.querySelector('[aria-pressed=true]').focus({preventScroll:true})},'backLeaders');
      reset.hidden=numbers || !expanded || data.length<=5;
      nav.append(reset);
      const shown=numbers || expanded ? data : data.slice(0,5);
      const table=withId('div','roll-table','rankingRows');
      table.tabIndex=0;
      table.setAttribute('aria-label', numbers ? '班号榜，历届同号班合计' : labels(selected)+'榜');
      const th=make('div','roll-line roll-columns');
      th.append(...[tr('排名','Rank'),selected==='classes'?'届别 · 班级':numbers?'历届班号':labels(selected),courses?tr('选择人数','Votes'):tr('返校人数','Back'),courses?tr('占比','Share'):tr('距上一名','To tie')].map(s=>make('span','',s)));
      table.append(th);
      let myEl;
      for(const r of shown) {
        const isMe=same(selected,r,user);
        const canVisit=visit && (selected==='classes' || numbers) && r.classNo<=classSlots;
        const el=make(canVisit?'button':'div','rankRow roll-line'+(isMe?' roll-me':''));
        if (courses) el.dataset.subject=r.subject;
        if (numbers) {
          el.dataset.classNo=r.classNo;
          if(!r.count)el.classList.add('roll-waiting');
        }
        if(canVisit){el.onclick=()=>visit(r.classNo);el.title=tr('走进初三（'+r.classNo+'）班','Visit Grade 9, Class '+r.classNo)}
        const place=make('span','roll-no',r.rank==null?'—':String(r.rank));
        if(r.rank!=null)place.dataset.rank=r.rank;
        if(r.tied)place.setAttribute('aria-label',rankName(r,tr));
        const label=make('span','roll-label',title(selected,r));
        label.style.setProperty('--percent',(data[0].count?100*r.count/data[0].count:0)+'%');
        if(selected==='colors'){
          label.style.setProperty('--tone',trimColors[r.trim]);
          const n=rows.colors.reduce((s,x)=>s+x.count,0);
          label.append(make('small','roll-pct',Math.round(100*r.count/n)+'%'));
        }
        if(courses) label.style.setProperty('--percent', (100*r.count/stats.subjectTotal)+'%');
        if(isMe){label.append(make('small','roll-badge',tr('我','Me')));myEl=el}
        const dist=make('span','roll-distance',courses?Math.round(100*r.count/stats.subjectTotal)+'%':r.rank==null?'待上榜':r.gap==null?(r.tied?tr('并列第一','Tied'):'—'):tr('差 '+num(r.gap)+' 人',num(r.gap)));
        el.append(place,label,make('strong','roll-n',num(r.count)),dist);table.append(el);
      }
      if(!data.length)table.append(make('div','roll-empty boardEmpty',courses?tr('还没有人选课，来投第一票吧。','Be the first to vote for a favorite subject.'):selected==='colors'?tr('还没有人选择袖标颜色。','No trims selected yet.'):tr('你们班还缺第一个人。','Be the first to check in.')));
      if(!numbers && !expanded && data.length>5)table.append(action(tr('查看全部 '+num(data.length)+(courses?' 门课':selected==='classes'?' 个班':' 届')+'  ↓','View all '+num(data.length)+' ↓'),'roll-more',()=>{expanded=true;populate(); $('rankingRows').focus({preventScroll:true})}));
      body.replaceChildren(table);
      if(numbers)note.textContent='1 至 24 班按班号合并各届返校人数。'+(visit?'点班号进教室。':'');
      else if(courses)note.textContent=tr('每人每门课只计一次。占比按选过课的人数计算，合计可超过 100%。','Each subject counts once per voter. Multiple choices can add up to more than 100%.');
      else if(selected==='colors')note.textContent=tr('榜单含早期登记。袖标占比只统计选过颜色的同学。','Includes earlier check-ins. Percentages exclude unselected trims.');
      else note.textContent=tr('榜单含早期登记。来访按浏览器计。上榜按届别、班级和学号去重，未填学号按浏览器计。','Rankings include earlier check-ins. Visits count browsers. Rankings count year, class and student no., or browser.');
      pinned.replaceChildren();
      if(courses){
        const picks=user?.subjects||[];
        const prompt=picks.length
          ? tr('我选了','My picks · ')+picks.map(key=>tr(...subjects[key])).join(tr('、',', '))
          : user ? tr('你还没选喜欢的课','You have no picks yet') : tr('选好后，和返校卡一起保存','Save your picks with your card');
        pinned.append(make('span','roll-welcome',prompt),
          action(picks.length?tr('修改选择','Edit picks'):tr('去选课','Choose'),'roll-cta',onSubjects,'pickSubjects'));
      } else if(numbers && user && user.classNo>classSlots) {
        pinned.append(make('span','roll-welcome',user.classNo+' 班保留在按届统计的班级榜中。'),
          action('看班级榜','roll-cta',()=>nav.querySelector('[data-kind=classes]').click()));
      } else if(mine) {
        const ownRow=numbers ? myNumber : mine;
        const locate=action('','roll-locate',()=>{
          if(myEl && (selected==='classes'||numbers)) locateRow({table,myEl});
          else showMine();
        });
        locate.setAttribute('aria-label',numbers?'定位我的班号':tr('定位我的班级','Find my class'));
        const top=make('span','roll-own');
        top.append(make('b','',title(numbers?'numbers':'classes',ownRow)),
          make('span','',rankName(ownRow,tr)+' · '+num(ownRow.count)+tr(' 人',' back')));
        const goal=numbers && ownRow.rank===1 ? '点击定位 '+ownRow.classNo+' 班' : textFor(ownRow);
        locate.append(top,make('span','roll-goal',goal));
        pinned.append(locate,numbers ? action('看本班','roll-cta',showMine) :
          action(tr('邀请同学','Invite'),'roll-cta',()=>openInvite(mine)));
      } else {
        pinned.append(make('span','roll-welcome',user?tr('刚加入？稍后刷新查看本班名次。','Refresh shortly to see the latest ranks.'):numbers?'你当年是几班的？':tr('你们班来了几个人？','How many classmates are back?')),
          action(user?tr('刷新榜单','Refresh'):tr('我回来了','I’m back'),'roll-cta',user?()=>show(true):onCard));
        if(!user){card.remove();pinned.lastChild.id='boardCard';}
      }
      return {table,myEl};
    }
    populate();
  }
  function openInvite(row) {
    leaveInvitation();
    const data=invitation(row,tr);
    section.hidden=true;inviteView.hidden=false;
    const back=action(tr('‹  返回榜单','‹  Back to rankings'),'roll-text',()=>{
      leaveInvitation();
      section.hidden=false;
      const origin=pinned.querySelector('.roll-cta');
      origin?.focus({preventScroll:true});
      origin?.scrollIntoView({block:'nearest'});
    });
    host.closest('dialog')?.scrollTo(0,0);
    const preview=make('img','roll-poster');
    preview.alt=data.heading+' '+data.info+' '+data.detail;
    const group=make('div','roll-inviteinfo');
    const str=[data.heading,data.info,data.detail,data.link].join('\n');
    const share=action('','roll-cta',null,'shareClass');
    share.innerHTML=icon('share');
    share.append(document.createTextNode(tr('分享','Share')));
    const field=make('textarea','roll-field');field.value=str;
    const panel=withId('div','','classChannels');
    const enlarge=()=>showPoster(preview.src,preview.alt,tr('云附百年返校邀请.png','YUSS-invitation.png'),tr);
    const download=action('','roll-download',enlarge);
    download.innerHTML=icon('postcard');
    download.append(document.createTextNode(tr('海报分享','Poster')));
    download.setAttribute('aria-haspopup','dialog');
    preview.tabIndex=0;
    preview.setAttribute('role','button');
    preview.setAttribute('aria-label',tr('放大同班邀请图','Enlarge class invitation'));
    preview.setAttribute('aria-haspopup','dialog');
    preview.onclick=enlarge;
    preview.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();preview.click()}};
    const safe=make('div','roll-safe',tr('链接只预填届别和班级。','Only year and class are prefilled.'));
    const actions=make('div','roll-share-actions');
    actions.append(download,share);
    group.append(make('small','roll-tag',tr('同班邀请','CLASS INVITATION')),make('h3','',data.heading),
      make('p','',data.info+' '+data.detail),actions,panel,safe);
    dismissShare=classShare({button:share,panel,field,tr,poster:enlarge,getData:()=>({
      year:row.year,classNo:row.classNo,
      title:tr('云大附中 · ','YUSS · ')+className(row,tr),
      text:[data.heading,data.info,data.detail].join('\n'),
    })});
    const inner=make('div','roll-share');inner.append(preview,group);
    inviteView.replaceChildren(back,inner);back.focus({preventScroll:true});
    const renderPhoto=()=>{if(!preview.isConnected)return;preview.src=poster(data,row,gate,tr)};
    renderPhoto();
    if(!gate.complete)gate.addEventListener('load',renderPhoto,{once:true});
  }
  async function show(keep=false,initial){
    leaveInvitation();
    visitText(arrivalInfo());
    section.querySelector('.roll-title').textContent=tr('百年返校榜','Centenary roll call');
    refresh.textContent=tr('刷新','Refresh');
    const call=++rev;if(!keep){selected=keys.includes(initial)?initial:'classes';expanded=selected!=='classes'}
    section.hidden=false;inviteView.hidden=true;
    refresh.hidden=!online;refresh.disabled=true;
    const hit=online && rankings.peek();
    const time = saved => new Date(saved).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',hour12:false});
    freshness.textContent='';
    if(hit){
      render(hit.stats);
      if(!keep&&!hit.stale){refresh.disabled=false;return}
      freshness.textContent=tr('正在更新…','Updating…');
    }else{
      nav.hidden=footer.hidden=true;body.replaceChildren();pinned.replaceChildren();
      total.textContent=online?tr('正在读取…','Loading…'):tr('离线版','Offline');
    }
    try{
      if(!online){
        const link=make('a','roll-cta',tr('打开线上返校榜','Open live rankings'));
        link.href=schoolBase()+'?book=board'+(selected==='classes'?'':'&rank='+selected);link.target='_blank';link.rel='noopener noreferrer';
        pinned.append(action(tr('制作返校卡','Make a card'),'roll-text',onCard,'boardCard'),link);return;
      }
      const next=await rankings.load(keep);
      if(call!==rev)return;
      if(!hit||next.stats!==hit.stats){
        const last=$('rankingRows')?.scrollTop||0;
        render(next.stats);
        if($('rankingRows'))$('rankingRows').scrollTop=last;
      }
      if(next.failed)freshness.textContent=tr('目前无法更新，显示上次保存的榜单。','Offline · showing saved rankings.');
      else if(keep||hit?.stale)freshness.textContent=next.reused?tr('刚刚更新过，稍后再刷新。','Just updated. Try again shortly.'):tr('已更新 · ','Updated · ')+time(next.saved);
      else freshness.textContent='';
    } catch{
      if(call!==rev)return;
      freshness.textContent='';
      if(hit){freshness.textContent=tr('显示上次保存的榜单。','Showing saved rankings.');return}
      total.textContent=tr('暂时无法读取人数','Totals unavailable');
      pinned.replaceChildren(make('span','',tr('稍后再试，登记不会丢失。','Please try again later.')),action(tr('重新加载','Try again'),'roll-cta',()=>show(true)));
    } finally{if(call===rev)refresh.disabled=false}
  }
  show.dismiss=()=>{
    rev++;
    leaveInvitation();
  };
  return show;
}

// The poster shared from a return card includes only the two public class
// fields. Never pass the rendered personal card, its portrait or its number.
export function openClassPoster(year,classNo,tr) {
  const row={year,classNo};
  const data={
    link:classInviteURL(year,classNo),
    heading:tr('老同学，一起回云附看看吧。','Old friends. Back to YUSS?'),
    detail:tr('扫码后，届别和班级已填好。','Your class will be prefilled.'),
  };
  if(!data.link)return;
  const src=poster(data,row,$('ticketGate'),tr);
  showPoster(src,className(row,tr)+' · '+data.heading,tr('云附同班邀请.png','YUSS-class.png'),tr);
}

function poster(d,r,gate,tr){
  const c=document.createElement('canvas');c.width=1080;c.height=1350;
  const g=c.getContext('2d'),ink='#164c42',ivory='#fff9e9',red='#b24329';
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const text=(s,x,y,font,color,max=942,align='left')=>{g.font=font;g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y,max)};
  const serif='"Songti SC","STSong",serif', sans='"PingFang SC","Microsoft YaHei",sans-serif';
  rect(0,0,1080,1350,ivory);rect(0,0,1080,19,ink);
  text('YUSS     /     1927 — 2027',66,85,'bold 36px Georgia',ink);
  text(tr('百年返校邀请','CLASS INVITATION'),1014,85,'600 32px '+sans,red,380,'right');
  rect(0,155,1080,352,ink);
  if(gate.naturalWidth)g.drawImage(gate,0,0,810,264,0,155,1080,352);
  rect(0,507,1080,8,'#c7a363');
  const phrases=d.heading.match(/[^，。？.]+[，。？.]?/g) || [d.heading];
  const breakAt=phrases.length>1?phrases.shift():d.heading;
  text(breakAt,63,625,'bold 77px '+serif,ink,956);
  text(phrases.join(''),63,725,'bold 77px '+serif,ink,956);
  rect(67,813,195,7,red);
  text(className(r,tr),65,921,'bold 54px '+sans,ink,620);
  text(r.rank ? num(r.count)+tr(' 人返校  ·  ',' back  ·  ')+rankName(r,tr) : tr('一二一大街，校门口见。','See you at the gate.'),67,1005,'600 42px '+sans,red,612);
  text(d.detail,68,1093,'500 33px '+sans,ink,610);
  const m=create(d.link,{errorCorrectionLevel:'Q'}).modules;
  const size=Math.floor(294/(m.size+8)),side=size*(m.size+8),x0=861-Math.round(side/2),y0=993-Math.round(side/2);
  rect(x0,y0,side,side,'white');
  for(let j=0;j<m.size;j++)for(let i=0;i<m.size;i++)if(m.data[j*m.size+i])rect(x0+(i+4)*size,y0+(j+4)*size,size,size,ink);
  text(tr('扫码回到我们班','Scan to join'),861,1176,'600 28px '+sans,ink,316,'center');
  rect(64,1228,952,2,'#d8cdb3');
  text(tr('一二一大街 226 号','121 Street · Kunming'),66,1283,'500 29px '+sans,ink,620);
  text(tr('校友自制 · 非官方','ALUMNI PROJECT'),1014,1283,'500 27px '+sans,'#776b54',435,'right');
  return c.toDataURL('image/png');
}
