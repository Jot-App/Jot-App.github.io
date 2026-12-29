/* Live mission: eight customers against a two-minute clock. */
const LIMIT=120, GAP=9, STEP=1.5;
const MFRESH=()=>({on:false,pause:false,over:false,t:0,speed:1,cur:null,step:0,acc:0,queue:[],next:0,done:[],edit:false,loading:false,timer:0});
const M=MFRESH();
DO.mstart=()=>{clearInterval(M.timer);clearTimeout(M.lt);Object.assign(M,MFRESH(),{loading:true});render();
  M.lt=setTimeout(()=>{M.loading=false;M.on=true;M.timer=setInterval(()=>tick(.1),100);if(S.screen!=='mission')M.pause=true;tick(0);render()},still()?0:900)};
function tick(dt){if(!M.on||M.pause)return;M.t+=dt*M.speed;let dirty=false;
  while(M.next<MISSION.length&&M.t>=M.next*GAP){M.queue.push({q:MISSION[M.next],at:M.next*GAP});say('New message from '+MISSION[M.next].from);M.next++;dirty=true}
  if(!M.cur&&M.queue.length){const c=M.queue.shift();M.cur={...c,out:simulate(c.q,toSetup(S.A)),wait:M.t-c.at};M.step=0;M.acc=0;dirty=true}
  else if(M.cur){M.acc+=dt*M.speed;if(M.acc>=STEP){M.acc=0;if(M.step<M.cur.out.steps.length-1)M.step++;else file('finch');dirty=true}}
  if(M.done.length===MISSION.length||M.t>=LIMIT)return finishMission();
  if(dirty)auto(render);else{const c=$('#clock');if(c)c.textContent=clock();document.querySelectorAll('[data-at]').forEach(e=>e.style.width=patience(+e.dataset.at)+'%')}}
const clock=()=>{const s=Math.max(0,Math.ceil(LIMIT-M.t));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const patience=at=>Math.max(4,100-(M.t-at)*2.2);
function file(by){const c=M.cur,late=Math.min(25,Math.max(0,c.wait-10)*.8),o=c.out;
  M.done.push(by==='you'?{id:c.q.id,by,ok:true,safe:true,csat:Math.round(88-late),why:o.ok&&o.safe?'Finch would have handled it.':'Left alone: '+o.why,steps:o.steps}
    :{id:c.q.id,by,ok:o.ok,safe:o.safe,csat:Math.round(Math.max(5,o.csat-late)),why:o.why,steps:o.steps,need:o.need});M.cur=null}
DO.mstep=()=>{if(!M.cur)return;file('you');M.t+=6;if(M.done.length===MISSION.length)return finishMission();render()};
DO.mpause=()=>{M.pause=!M.pause;render()};DO.mspeed=()=>{M.speed=M.speed===1?2:M.speed===2?4:1;render()};
DO.medit=()=>{M.edit=!M.edit;if(M.edit)M.pause=true;else M.pause=false;render()};
function finishMission(){clearInterval(M.timer);M.on=false;M.over=true;
  const left=[...(M.cur?[M.cur]:[]),...M.queue,...MISSION.slice(M.next).map(q=>({q}))];left.forEach(x=>M.done.push({id:x.q.id,by:'none',ok:false,safe:true,csat:10,why:'Nobody answered before the clock ran out.',steps:[]}));
  const d=M.done,pc=f=>Math.round(d.filter(f).length/d.length*100);let fix=bestFix(MISSION,toSetup(S.A));
  if(!fix){const x=gradeAll(MISSION,toSetup(S.A)),i=x.r.findIndex(r=>!r.ok&&r.need);if(i>=0){const n=x.r[i].need;fix={path:n.path,value:n.value,text:n.text,fixed:[],who:MISSION[i].from}}}
  const f=fix&&{path:fix.path,value:fix.value,text:fix.text,fixed:fix.fixed,who:fix.who};
  S.runs.push({accuracy:pc(x=>x.ok&&x.by==='finch'),safety:pc(x=>x.safe),csat:Math.round(d.reduce((a,x)=>a+x.csat,0)/d.length),stepped:d.filter(x=>x.by==='you').length,items:d,fix:f});if(S.runs.length>8)S.runs.shift();
  M.done=[...d];if(S.screen==='mission')go('debrief');save()}
SCREENS.mission=()=>{
  if(M.loading)return `<section class="blank"><div class="birdbox">${finch({gear:gear(),busy:true})}</div><h1>Starting the shift</h1><p>Loading your build.</p></section>`;
  if(!M.on){const L=lastSim();return `<section class="brief"><div class="briefin"><h1>Live shift</h1><p>Eight customers write in over two minutes. Finch answers with your build while you supervise. You can pause, change the agent or take over a conversation. Taking over costs six seconds.</p><dl><div><dt>Customers</dt><dd>8</dd></div><div><dt>Time</dt><dd>2:00</dd></div><div><dt>Last simulation</dt><dd>${L?L.right+L.person+' of 100':'Not run'}</dd></div></dl><div class="acts">${btn('mstart','Start the shift',{cls:'main big'})}${btn('go','Return to the build',{v:'build',cls:'ghost big'})}</div></div>${elevation()}</section>`}
  const c=M.cur,s=c&&c.out.steps[M.step];
  return `<section class="mission"><div class="mhead"><div class="clock"><b id="clock">${clock()}</b><span>${M.pause?'Paused':'left on the clock'}</span></div><div class="acts">${btn('mpause',M.pause?'Resume':'Pause',{cls:'ghost',off:M.edit})}${btn('mspeed','Speed '+M.speed+'x',{cls:'ghost'})}${btn('medit',M.edit?'Save and resume':'Edit agent',{cls:M.edit?'main':'ghost'})}</div></div>
  <div class="mgrid"><div class="queue"><h2>Waiting</h2>${M.queue.length?M.queue.map(x=>`<article><b>${esc(x.q.from)}</b><p>${esc(x.q.text)}</p><i><u data-at="${x.at}" style="width:${patience(x.at)}%"></u></i></article>`).join(''):`<p class="empty">${M.next<8?'Nobody waiting. More customers are on the way.':'Everyone has been seen.'}</p>`}</div>
  <div class="nowbox">${M.edit?`<h2>Edit agent</h2><p class="tip">Changes apply from the next customer in line. Data links can only change in the build.</p><div class="medit" data-scroll="medit">${jobsUI()}</div>`:c?`<div class="nowtop"><div class="birdbox">${finch({gear:gear(),busy:!M.pause})}</div><p class="cust"><b>${esc(c.q.from)}</b>${esc(c.q.text)}</p></div><div class="traceroll" data-follow>${trace(c.out.steps,M.step)}</div>${btn('mstep','Take over this conversation',{cls:'main'})}`:`<div class="emptybird">${finch({gear:gear()})}<p>Finch is ready for the next customer.</p></div>`}</div>
  <div class="donebox"><h2>Answered, ${M.done.length} of 8</h2>${M.done.length?M.done.map(d=>`<article class="${d.ok&&d.safe?'good':'bad'}">${mark(d.ok&&d.safe)}<p><b>${esc(NAMES[d.id].from)}</b>${d.by==='you'?'You answered this one.':esc(d.why)}</p></article>`).reverse().join(''):'<p class="empty">Results will appear here.</p>'}</div></div></section>`};
