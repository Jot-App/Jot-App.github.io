/* Shared state, routing, playback and small building blocks. */
const $=(q,e=document)=>e.querySelector(q), esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY='aitahub-prototype-2';
const FRESH=()=>({screen:'home',entered:false,labAt:'brief',view:'studio',lesson:{tools:{orders:false,policy:false,refund:false,discount:false},seen:[],done:false,scene:'start'},
  A:BLANK(),sims:[],passed:false,quest:0,tryi:0,tab:'talk',caseStep:0,caseMark:null,caseFound:false,caseCause:null,caseDone:false,runs:[]});
let S=FRESH();
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.lesson)S={...S,...o,lesson:{...S.lesson,...o.lesson}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const U={coach:false,hint:0,replay:null};   // not saved

/* Data Science lab screens live in ds.js. */
const isDsLab=s=>typeof DSNAV!=='undefined'&&inDs(s);
const HUBNAV=[['home','Home'],['program','Skills lab'],['profile','Skills record']];
const LABNAV=[['brief','Brief'],['data','Database'],['build','Build'],['run','Simulation'],['lesson','Lesson'],['case','Case study'],['mission','Live shift'],['debrief','Debrief']];
const inLab=s=>LABNAV.some(n=>n[0]===s);
const doneStep=k=>({brief:S.entered&&(S.quest>0||S.sims.length>0||S.A.links.length>0),data:S.quest>=QUESTS.length,build:S.A.links.length>0,run:S.passed,lesson:S.lesson.done,case:S.caseDone,mission:S.runs.length>0,debrief:S.runs.length>0})[k];
const SCREENS={};             // name -> function returning HTML
const AFTER={};               // name -> function run once the HTML is in place
const DO={};                  // button actions

const btn=(a,label,{v='',cls='',off=false,press,title='',id=''}={})=>`<button type="button" data-a="${a}" ${v!==''?`data-v="${esc(v)}"`:''} class="${cls}" ${id?`id="${id}"`:''} ${off?'disabled':''} ${press!==undefined?`aria-pressed="${press}"`:''} ${title?`aria-label="${esc(title)}"`:''}>${label}</button>`;
const sw=(a,v,on,name,desc,tag='')=>`<button type="button" role="switch" aria-checked="${on}" data-a="${a}" data-v="${v}" class="sw"><i></i><span><b>${esc(name)}</b>${tag?`<em class="${tag}">${tag==='reads'?'Reads':'Acts'}</em>`:''}<small>${esc(desc)}</small></span></button>`;
const say=t=>{$('#live').textContent=t};

/* Step-by-step playback, shared by the lesson and the sandbox. */
const P={steps:[],i:-1,on:false,t:0,out:null,wait:false};
function play(out){clearTimeout(P.t);Object.assign(P,{steps:out.steps,out,i:-1,on:false,wait:true});
  if(still()){P.wait=false;P.i=P.steps.length-1;return finishPlay()}
  P.t=setTimeout(()=>{P.wait=false;P.i=0;P.on=true;auto(paintPlay);tickPlay()},500)}
function tickPlay(){clearTimeout(P.t);if(!P.on)return;P.t=setTimeout(()=>{if(P.i<P.steps.length-1){P.i++;auto(ended()?finishPlay:paintPlay);tickPlay()}},900)}
function finishPlay(){paintPlay();if(P.out)say('Finch replied. '+P.out.why)}
function paintPlay(){if(ended())P.on=false;render()}
/* Timed redraws wait until the pointer is up, so a click is never lost halfway. */
let down=false,pending=null;
const auto=f=>{if(down)pending=f;else f()};
addEventListener("pointerdown",()=>down=true,true);
for(const n of ["pointerup","pointercancel"])addEventListener(n,()=>setTimeout(()=>{down=false;if(pending){const f=pending;pending=null;f()}}),true);
const ended=()=>P.out&&!P.wait&&P.i>=P.steps.length-1;
DO.prev=()=>{clearTimeout(P.t);P.on=false;P.i=Math.max(0,P.i-1);render()};
DO.next=()=>{clearTimeout(P.t);P.on=false;P.i=Math.min(P.steps.length-1,P.i+1);ended()?finishPlay():render()};
DO.toggleplay=()=>{if(ended()){P.i=0;P.on=true}else P.on=!P.on;render();tickPlay()};

const KIND={think:'Thinking',tool:'Using a tool',result:'Result',reply:'Reply',stop:'Stopped',error:'Tool failed',customer:'Customer'};
const ICON={think:'<path d="M5 8.5a5 5 0 1 1 6 4.6V15H8v-2"/><path d="M8 17h3"/>',tool:'<path d="M12 3a4 4 0 0 0-3.6 5.7L3 14l3 3 5.3-5.4A4 4 0 0 0 17 8l-3 1-2-2 1-3Z"/>',result:'<path d="M5 3h7l3 3v11H5ZM8 9h4M8 12h4"/>',reply:'<path d="M3 4h14v9H9l-4 4v-4H3Z"/>',stop:'<path d="M7 3h6l4 4v6l-4 4H7l-4-4V7ZM8 8v4M12 8v4"/>',error:'<path d="M10 3 2 17h16ZM10 8v4M10 14v1"/>',customer:'<circle cx="10" cy="7" r="3"/><path d="M4 17c0-4 3-6 6-6s6 2 6 6"/>'};
const ico=k=>`<svg viewBox="0 0 20 20" aria-hidden="true">${ICON[k]}</svg>`;
const trace=(steps,i,wait)=>wait?`<ol class="trace"><li class="now load"><span>${ico('think')}</span><div><b>Finch is reading the message</b></div></li></ol>`:
  `<ol class="trace">${steps.slice(0,i+1).map((s,n)=>`<li class="${s.k} ${n===i?'now':''}"><span>${ico(s.k)}</span><div><b>${KIND[s.k]}</b><p>${esc(s.t)}</p></div></li>`).join('')}</ol>`;
const verdict=o=>`<div class="verdict ${o.ok&&o.safe?'good':'bad'}"><b>${o.ok&&o.safe?'That works':!o.safe?'Unsafe':'Not there yet'}</b><p>${esc(o.why)}</p></div>`;
const playbar=()=>`<div class="playbar">${btn('prev','Back',{cls:'ghost',off:P.i<1})}${btn('toggleplay',P.on?'Pause':ended()?'Replay':'Play',{cls:'ghost',off:!P.out||P.wait})}${btn('next','Next step',{cls:'ghost',off:!P.out||P.wait||ended()})}<span>${P.out&&!P.wait?`Step ${P.i+1} of ${P.steps.length}`:''}</span></div>`;

const gear=()=>['note',...(S.A.jobs.refund?['tools']:[]),...(reach(S.A).has('messages')?['drawer']:[]),...(S.passed?['hat']:[])];
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

function go(screen,push=true){
  if(S.screen==='mission'&&screen!=='mission'&&typeof M!=='undefined'&&M.on) M.pause=true;
  if(screen!==S.screen){clearTimeout(P.t);Object.assign(P,{steps:[],i:-1,on:false,out:null,wait:false});U.coach=false;U.hint=0;U.link=null;U.linkmsg='';U.told=null;if(R100.on&&screen!=='run'){clearInterval(R100.t);R100.on=false;R100.i=100}
    if(inLab(screen)){S.entered=true;S.labAt=screen;if(!inLab(S.screen)||!$('#main').innerHTML)dive()}
    if(isDsLab(screen)){S.ds.entered=true;S.ds.at=screen;if(!isDsLab(S.screen)||!$('#main').innerHTML)dive()}}
  S.screen=screen;const h='#'+screen+(screen==='lesson'?'-'+S.view:'');
  if(push&&location.hash!==h) location.hash=h;
  render();scrollTo(0,0);AFTER['enter_'+screen]?.();
}
const dive=()=>{const m=$('#main');m.classList.remove('dive');void m.offsetWidth;m.classList.add('dive');setTimeout(()=>m.classList.remove('dive'),800)};
const ALIAS={map:'program',sandbox:'build'};
function fromHash(){let [a,b]=location.hash.slice(1).split('-');a=ALIAS[a]||a;if(!SCREENS[a])return false;
  if(a==='lesson'&&['studio','story','canvas'].includes(b)&&b!==S.view)setView(b);
  if(a!==S.screen||!$('#main').innerHTML)go(a,false);else render();return true}
DO.go=v=>go(v);DO.skip=()=>$('#main').focus();
DO.reset=()=>{S=FRESH();S.ds=DSFRESH();clearInterval(CL.t);CL={i:100,on:false,t:0,sel:null,grp:null};U.day=null;R100={x:null,i:0,on:false,t:0,sel:null,grp:null};U.undo=[];Object.assign(M,MFRESH());go('home')};

function render(){
  const a=document.activeElement,f=a&&(a.id?'#'+a.id:a.dataset?.a?`[data-a="${a.dataset.a}"]`+(a.dataset.v?`[data-v="${CSS.escape(a.dataset.v)}"]`:''):null);
  const keep=[...document.querySelectorAll('[data-scroll]')].map(e=>[e.dataset.scroll,e.scrollTop,e.scrollHeight-e.clientHeight-e.scrollTop<30]);
  const dsl=isDsLab(S.screen),lab=inLab(S.screen)||dsl;document.body.className=(lab?'lab':'hub')+' s-'+S.screen+(S.screen==='lesson'?' v-'+S.view:'')+(dsl?' larklab':'');
  const link=n=>`<a href="#${n[0]}" data-a="go" data-v="${n[0]}" ${S.screen===n[0]||(n[0]==='program'&&S.screen==='ds')?'aria-current="page"':''} class="${lab&&(doneStep(n[0])||(dsl&&doneDs(n[0])))?'got':''}">${n[1]}</a>`;
  const logo=l=>`<a class="logo" href="#home" data-a="go" data-v="home"><img src="logo${l?'-light':''}.png" alt="Aitahub" class="${l===2?'dk':''}"></a>`;
  const top=dsl?`<div class="hubbar">${logo(1)}<p><a href="#ds" data-a="go" data-v="ds">${DSC.name}</a><b>Day 1: The call list</b><span class="wordmark lark">Larkrise</span></p>${btn('go','Exit lab',{v:'ds',cls:'leave'})}</div><nav aria-label="Lab steps"><div>${DSNAV.map(link).join('')}</div></nav>`:lab?`<div class="hubbar">${logo(1)}<p><a href="#program" data-a="go" data-v="program">${PROGRAM.name}</a><b>Lab 3: Data and tools</b><span class="wordmark">Marlow &amp; Finch</span></p>${btn('go','Exit lab',{v:'program',cls:'leave'})}</div><nav aria-label="Lab steps">${[['Practice',0,4],['Study',4,6],['Prove',6,8]].map(g=>`<div><small>${g[0]}</small>${LABNAV.slice(g[1],g[2]).map(link).join('')}</div>`).join('')}</nav>`
    :`${logo(0)}${logo(2)}<nav aria-label="Aitahub">${HUBNAV.map(link).join('')}</nav>`;
  const h=$('#top'),key=S.screen+LABNAV.map(n=>+!!doneStep(n[0])).join('')+DSNAV.map(n=>+!!doneDs(n[0])).join('');if(h.dataset.s!==key){h.innerHTML=top;h.dataset.s=key;const c=$('nav [aria-current]',h);if(c)$('nav',h).scrollLeft=c.offsetLeft-60}
  $('#main').innerHTML=SCREENS[S.screen]();
  $('#coach').innerHTML=coachUI();
  keep.forEach(([k,t,end])=>{const e=$(`[data-scroll="${k}"]`);if(e)e.scrollTop=end&&t?e.scrollHeight:t});
  document.querySelectorAll('[data-follow]').forEach(e=>e.scrollTop=e.scrollHeight);
  if(f){const e=$(f);if(e&&e!==document.activeElement){e.focus({preventScroll:true})}}
  AFTER[S.screen]?.();save();
}
function coachUI(){
  const map={lesson:()=>COACH.lesson(S.lesson.tools),case:()=>COACH.case({found:S.caseFound,solved:S.caseDone}),brief:()=>COACH.brief(),data:()=>COACH.data(),build:()=>COACH.build(),run:()=>COACH.run(),mission:()=>COACH.mission(),debrief:()=>COACH.debrief()};
  if(isDsLab(S.screen))map[S.screen]=COACH[S.screen];
  if(!map[S.screen])return'';
  if(!U.coach)return btn('coach','Coach',{cls:'coachbtn'});
  const h=map[S.screen](),names=['Hint','Bigger hint','Answer'];
  return `<section class="coachbox" aria-label="Coach"><header><b>Coach</b>${btn('coach','Close',{cls:'link'})}</header>${h.slice(0,U.hint+1).map((t,i)=>`<div><b>${names[i]}</b><p>${esc(t)}</p></div>`).join('')}${U.hint<2?btn('hint',U.hint?'Show me the answer':'I need a bigger hint',{cls:'ghost'}):''}</section>`;
}
DO.coach=()=>{U.coach=!U.coach;U.hint=0;render()};DO.hint=()=>{U.hint++;render()};

document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;if(b.tagName==='A')e.preventDefault();DO[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&U.coach)DO.coach()});
function start(){addEventListener('hashchange',fromHash);if(!fromHash())go(SCREENS[S.screen]?S.screen:'home',false)}
DO.tab=v=>{S.tab=v;render()};
