/* Data Science: the program page, and its opening lab with Larkrise. The model is really trained, here in the browser. */
const DSNAV=[['dsbrief','Brief'],['dsdata','Evidence'],['dsbuild','Build'],['dsrun','Call list'],['dsnext','What you ran into']];
const inDs=s=>DSNAV.some(n=>n[0]===s);
const DSCAP=20,DSPASS=10;
/* c: columns in a data row, x: the number the model reads, b: bands for the chart, why: how a missed customer is explained */
const SIG={
 fee:{n:'Monthly fee',d:'What the customer pays each month',x:r=>r[0],b:[['₹620',r=>r[0]===620],['₹1,480',r=>r[0]===1480],['₹2,650',r=>r[0]===2650]],s:r=>'₹'+r[0].toLocaleString('en-IN')},
 tenure:{n:'Days since joining',d:'How long they have been a customer',x:r=>r[6],b:[['Under 60',r=>r[6]<60],['60 to 119',r=>r[6]>=60&&r[6]<120],['120 to 239',r=>r[6]>=120&&r[6]<240],['240 or more',r=>r[6]>=240]],s:r=>r[6]+' days',w:r=>r[6]<90,why:'had joined recently'},
 late:{n:'Late deliveries',d:'Share of September deliveries over 10 minutes late',x:r=>r[1]/r[2],b:[['None',r=>!r[1]],['Up to 20%',r=>r[1]&&r[1]/r[2]<=.2],['21 to 50%',r=>r[1]/r[2]>.2&&r[1]/r[2]<=.5],['Over 50%',r=>r[1]/r[2]>.5]],s:r=>`${r[1]} of ${r[2]} late`,w:r=>r[1]/r[2]>=.3,why:'had a run of late deliveries'},
 short:{n:'Missing items',d:'Deliveries that arrived incomplete',x:r=>r[3],b:[['None',r=>!r[3]],['One',r=>r[3]===1],['Two',r=>r[3]===2],['Three or more',r=>r[3]>2]],s:r=>r[3]?r[3]+' incomplete':'None',w:r=>r[3]>=2,why:'kept receiving incomplete orders'},
 fail:{n:'Failed payment',d:'The September payment did not go through',x:r=>r[4],b:[['Paid',r=>!r[4]],['Failed',r=>r[4]]],s:r=>r[4]?'Failed':'Paid',w:r=>r[4],why:'had a payment fail'},
 tick:{n:'Complaints',d:'Support tickets opened in September',x:r=>r[5],b:[['None',r=>!r[5]],['One',r=>r[5]===1],['Two',r=>r[5]===2],['Three or more',r=>r[5]>2]],s:r=>r[5]||'None',w:r=>r[5]>=2,why:'had complained more than once'},
 friend:{n:'Referred by a friend',d:'How they first heard about Larkrise',x:r=>r[7],b:[['No',r=>!r[7]],['Yes',r=>r[7]]],s:r=>r[7]?'Yes':'No'},
 disc:{n:'Given a discount',d:'Offered 15% off in September',x:r=>r[8],b:[['No',r=>!r[8]],['Yes',r=>r[8]]],s:r=>r[8]?'Yes':'No'},
 dep:{n:'Deposit refunded',d:'The ₹300 crate deposit was paid back',x:r=>r[9],b:[['No',r=>!r[9]],['Yes',r=>r[9]]],s:r=>'Not yet known'}
};
const SK=Object.keys(SIG),LIVE=LARK.live.map((r,i)=>({i,name:r[0],city:r[1],r:r.slice(2)}));
const DSFRESH=()=>({at:'dsbrief',entered:false,use:{},judge:{},look:'fee',runs:[],passed:false,trap:false});
if(!S.ds)S.ds=DSFRESH();
const using=u=>SK.filter(k=>u[k]);
/* Logistic regression by Newton's method with a light penalty, the same model as scikit-learn's default. */
const FITS={};
function fitDs(keys){const id=keys.join();if(FITS[id])return FITS[id];const T=LARK.train,n=T.length,p=keys.length;
  const mu=keys.map(k=>T.reduce((a,r)=>a+SIG[k].x(r),0)/n),sd=keys.map((k,j)=>Math.sqrt(T.reduce((a,r)=>a+(SIG[k].x(r)-mu[j])**2,0)/n)||1);
  const z=r=>[1,...keys.map((k,j)=>(SIG[k].x(r)-mu[j])/sd[j])],X=T.map(z),w=Array(p+1).fill(0);
  for(let it=0;it<25;it++){const g=Array(p+1).fill(0),H=g.map(()=>Array(p+1).fill(0));
    X.forEach((x,i)=>{const q=1/(1+Math.exp(-x.reduce((a,v,j)=>a+v*w[j],0))),e=q-T[i][10],h=q*(1-q);for(let a=0;a<=p;a++){g[a]+=e*x[a];for(let b=0;b<=p;b++)H[a][b]+=h*x[a]*x[b]}});
    for(let a=1;a<=p;a++){g[a]+=w[a];H[a][a]+=1}
    for(let a=0;a<=p;a++){const d=H[a][a];for(let c=a;c<=p;c++)H[a][c]/=d;g[a]/=d;for(let b=0;b<=p;b++)if(b!==a){const m=H[b][a];for(let c=a;c<=p;c++)H[b][c]-=m*H[a][c];g[b]-=m*g[a]}}
    g.forEach((v,j)=>w[j]-=v);if(Math.max(...g.map(Math.abs))<1e-7)break}
  const s=r=>z(r).reduce((a,v,j)=>a+v*w[j],0),C=LARK.check.map(r=>[s(r),r[10]]),A=C.filter(c=>c[1]),B=C.filter(c=>!c[1]);
  let win=0;for(const a of A)for(const b of B)win+=a[0]>b[0]?1:a[0]===b[0]?.5:0;
  return FITS[id]={keys,w:w.slice(1),s,parts:r=>{const x=z(r);return keys.map((k,j)=>[k,x[j+1]*w[j+1]])},auc:win/A.length/B.length}}
function callDs(keys){const m=fitDs(keys),o=LIVE.map(c=>({...c,s:m.s(c.r)})).sort((a,b)=>b.s-a.s||a.i-b.i);
  o.forEach((c,n)=>{c.rank=n+1;c.called=n<DSCAP;c.left=!!c.r[10];c.out=c.called?c.left?'hit':'spare':c.left?'miss':'calm';
    if(c.out==='miss'){const seen=SK.filter(k=>SIG[k].w?.(c.r)),off=seen.find(k=>!keys.includes(k));c.why=off||(seen.length?'close':'quiet')}});
  return {m,o,hit:o.filter(c=>c.out==='hit').length}}
const people=(n)=>n===1?'1 customer':n+' customers';
const DCAUSE={close:'showed a warning, but others scored higher',quiet:'gave no warning in this data'};
const causeText=k=>SIG[k]?SIG[k].why:DCAUSE[k];

/* ---- Program page ---- */
const swProg=v=>`<div class="seg progsw" role="group" aria-label="Program">${btn('go','Building AI agents',{v:'program',press:v==='program'})}${btn('go','Data Science',{v:'ds',press:v==='ds'})}</div>`;
/* The same chart is the program cover: cancellation by share of late deliveries, all 6,000 customers. */
const lateCurve=()=>{const D=[['None',7],['1 to 10%',8],['11 to 20%',11],['21 to 30%',15],['31 to 50%',23],['Over 50%',52]];
 return `<svg class="graph" viewBox="0 0 520 380" role="img" aria-label="Share of customers who left in October, by share of deliveries that were late. It rises from 7% with none late to 52% with over half late."><text x="20" y="30" fill="#f2f1f5" font-size="17" font-weight="500">Left in October, by share of deliveries late</text><path d="M20 320H500" stroke="#4a4656"/>${D.map((d,i)=>{const h=d[1]*4.6,x=26+i*80;return `<path d="M${x} 320V${324-h}q0-4 4-4h56q4 0 4 4V320Z" fill="${i===5?'#fb5a55':'#8a84d6'}"/><text x="${x+32}" y="${310-h}" text-anchor="middle" fill="#f2f1f5" font-size="16" font-weight="500">${d[1]}%</text><text x="${x+32}" y="344" text-anchor="middle" fill="#a8a4b3" font-size="14">${d[0]}</text>`}).join('')}</svg>`};
const enterDs=(l,cls='main big')=>btn('enterds',l,{cls});
DO.enterds=()=>go(S.ds.at||'dsbrief');
const doneDs=k=>({dsbrief:S.ds.entered&&S.ds.at!=='dsbrief'||S.ds.runs.length>0,dsdata:Object.keys(S.ds.judge).length>=3,dsbuild:S.ds.runs.length>0,dsrun:S.ds.passed,dsnext:S.ds.passed&&S.ds.sawnext})[k];
SCREENS.ds=()=>{const best=Math.max(0,...S.ds.runs.map(r=>r.hit)),n=DSNAV.filter(x=>doneDs(x[0])).length;
return `<section class="band prog">${swProg('ds')}<div class="proghead"><h1>${DSC.name}</h1><p class="lead">Three weeks with one client. You start with messy data and a wrong theory, and finish with a tested decision you can defend.</p></div>
<article class="current"><div class="cover">${lateCurve()}</div><div class="curtext"><p class="crumb">Day 1, opening lab</p><h2>The call list</h2><p>Larkrise delivers milk and groceries before 7 am, and customers are leaving. The care team can phone 20 of 100 people tomorrow. Choose who.</p>
<div class="prog8 five" role="img" aria-label="${n} of 5 steps complete">${DSNAV.map(x=>`<i class="${doneDs(x[0])?'got':''}"></i>`).join('')}</div><p class="meta"><span>${n} of 5 steps complete</span>${best?`<span>Best list: ${best} of 20 leavers reached</span>`:''}</p><div class="acts">${enterDs(S.ds.entered?'Continue the lab':'Open the lab')}<span>No code needed</span></div></div></article>
<dl class="facts"><div><dt>Length</dt><dd>15 days, 3 hours a day</dd></div><div><dt>Before you start</dt><dd>Some maths, statistics or programming</dd></div><div><dt>Tools</dt><dd>Python, SQL and an AI assistant</dd></div><div><dt>Data</dt><dd>6,000 fictional customers, 72,000 deliveries</dd></div></dl>
${DSC.weeks.map((w,i)=>`<section class="week"><div class="weekhead"><p class="crumb">Week ${i+1}</p><h2>${w.n}</h2><p>${w.q}</p><p class="outp"><b>You leave with</b>${w.out}</p></div><div class="days">${w.days.map((d,j)=>{const k=i*5+j+1;return `<details data-day="${k}" ${U.day===k?'open':''}><summary><span class="num">Day ${k}</span><span><b>${d[0]}</b><span class="act">${d[1]}</span></span></summary><dl><div><dt>Lesson</dt><dd>${d[2]}</dd></div><div><dt>Lab</dt><dd>${d[3]}</dd></div><div><dt>AI check</dt><dd>${d[4]}</dd></div><div><dt>Hand in</dt><dd>${d[5]}</dd></div></dl>${k===1?`<div class="acts">${enterDs(S.ds.entered?'Continue the lab':'Open the lab','main')}</div>`:''}</details>`}).join('')}</div></section>`).join('')}
<p class="cap">Every day opens with the activity shown under its title. Day 1's activity can be played in this prototype.</p></section>${hubfoot()}`};
AFTER.ds=()=>document.querySelectorAll('[data-day]').forEach(e=>e.ontoggle=()=>{if(e.open)U.day=+e.dataset.day;else if(U.day===+e.dataset.day)U.day=null});

/* ---- Lab ---- */
const crate=()=>`<svg class="elev" viewBox="0 0 900 430" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" role="img" aria-label="Elevation drawing of a doorway with a crate of milk bottles on the step"><path d="M20 372H880M150 372v-14h600v14"/><path d="M196 358V40h230v318M212 358V56h198v302"/><rect x="232" y="78" width="158" height="112"/><path d="M311 78v112M232 134h158"/><rect x="232" y="214" width="158" height="120"/><circle cx="396" cy="222" r="6"/><path d="M286 202h50"/>
${[492,548,604].map(x=>`<path d="M${x} 256v-52q0-14 9-24v-26h22v26q9 10 9 24v52M${x+6} 154h28v-10h-28ZM${x} 212h40"/>`).join('')}<path d="M474 256h188v102H474ZM474 290h188M474 324h188M486 256v102M650 256v102"/><rect x="542" y="298" width="52" height="18" rx="9"/><g stroke-width="1" opacity=".65"><path d="M474 392h188M474 384v16M662 384v16M706 144v214M698 144h16M698 358h16"/></g><g fill="currentColor" stroke="none" font-size="14" opacity=".8"><text x="568" y="416" text-anchor="middle">Crate, 420 mm</text><text x="728" y="256" text-anchor="middle" transform="rotate(90 728 256)">480 mm</text></g></svg>`;
SCREENS.dsbrief=()=>`<section class="briefing"><div class="lead1"><p class="wordmark lark">Larkrise</p><h1>Tell us who to call before they leave</h1><p>We deliver milk and groceries before 7 am in four cities. In October, 14% of our customers cancelled. We think we are too expensive. My team can phone some people tomorrow, and I want to know who.</p>
<div class="sign"><span class="av" aria-hidden="true">MK</span><p><b>Meera Kulkarni</b><br>Head of customer care, Larkrise</p></div><div class="acts">${btn('go','Look at the evidence',{v:'dsdata',cls:'main big'})}</div></div><div class="elevbox">${crate()}</div>
<div class="terms"><div><h2>Your task</h2><ul><li>Choose the signals that should count</li><li>Train a model on past customers</li><li>Give Meera 20 names from a list of 100</li></ul></div><div><h2>What you have</h2><ul><li>Nine facts about each customer</li><li>Who left last month, and who stayed</li></ul></div><div><h2>What to expect</h2><ul><li>20 of the 100 will leave</li><li>Calling at random reaches about 4</li><li>Nobody reaches all 20</li></ul></div><div class="target"><h2>Pass mark</h2><p><b>${DSPASS}</b> of the 20 people who are about to leave are on your call list</p></div></div></section>`;

const rates=k=>SIG[k].b.map(([n,f])=>{const g=LARK.train.filter(f);return{n,c:g.length,p:g.length?g.reduce((a,r)=>a+r[10],0)/g.length*100:0}});
const AVG=LARK.train.reduce((a,r)=>a+r[10],0)/LARK.train.length*100;
const barsDs=k=>{const R=rates(k),mx=Math.max(60,...R.map(r=>r.p));return `<div class="hbars" role="table" aria-label="Share who left, by ${esc(SIG[k].n.toLowerCase())}">${R.map(r=>`<div role="row" title="${r.n}: ${r.p.toFixed(1)}% of ${r.c} customers left"><span role="rowheader">${r.n}</span><i role="presentation"><u style="width:${r.p/mx*100}%"></u><em style="left:${AVG/mx*100}%"></em></i><b role="cell">${Math.round(r.p)}%</b><small role="cell">${r.c.toLocaleString('en-IN')} people</small></div>`).join('')}</div><p class="avgkey"><i></i>Average for everyone, ${Math.round(AVG)}%</p>`};
SCREENS.dsdata=()=>{const k=S.ds.look,J=S.ds.judge,n=Object.keys(J).length,R=rates(k),gap=Math.max(...R.map(r=>r.p))-Math.min(...R.map(r=>r.p));
const note=J[k]===undefined?'':k==='dep'?(J[k]?'It separates them perfectly. Before you rely on it, ask when a deposit gets paid back.':'It separates them perfectly, and you were still suspicious. Hold on to that thought.'):k==='disc'?'This one is slippery. Larkrise gave discounts mostly to people who had already complained. Day 11 untangles it.':gap>=15?(J[k]?'Agreed. The groups leave at very different rates.':'Look again. The highest and lowest groups are '+Math.round(gap)+' points apart.'):gap<8?(J[k]?'Look again. The groups leave at nearly the same rate, whatever customers say about it.':'Agreed. The groups leave at nearly the same rate.'):'There is a pattern, but a modest one. It may help alongside something stronger.';
return `<section class="evid"><div class="ask"><div><h1>What separates the people who left?</h1><p>These are 2,000 past customers. Judge at least three signals, then build.</p></div>${btn('go','Build the model',{v:'dsbuild',cls:n>=3?'main big':'ghost big'})}</div>
<div class="evgrid"><div class="siglist" role="group" aria-label="Signals">${SK.map(s=>`<button type="button" data-a="dslook" data-v="${s}" aria-pressed="${s===k}"><span>${SIG[s].n}</span><small>${J[s]===undefined?'':J[s]?'Useful':'Not useful'}</small></button>`).join('')}</div>
<div class="evmain"><h2>${SIG[k].n}</h2><p class="crumb">${SIG[k].d}. Bars show the share who left in October.</p>${barsDs(k)}<div class="judge"><p>Does this help you spot who will leave?</p><div class="acts">${btn('dsjudge','Useful',{v:'1',cls:'ghost',press:J[k]===true})}${btn('dsjudge','Not useful',{v:'0',cls:'ghost',press:J[k]===false})}</div></div>${note?`<p class="note">${note}</p>`:''}</div></div></section>`};
DO.dslook=v=>{S.ds.look=v;render()};
DO.dsjudge=v=>{const k=S.ds.look;S.ds.judge[k]=v==='1';if(!S.ds.runs.length)S.ds.use[k]=v==='1';render();say(($('.note')||{}).textContent||'')};

const weightsUI=m=>{const mx=Math.max(...m.w.map(Math.abs),.01);return `<div class="wts">${m.keys.map((k,j)=>[k,m.w[j]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([k,w])=>`<div title="Weight ${w.toFixed(2)}"><span>${SIG[k].n}</span><i><u class="${w>0?'up':'dn'}" style="width:${Math.abs(w)/mx*50}%"></u></i></div>`).join('')}</div><div class="wkey"><span>More likely to stay</span><span>More likely to leave</span></div>`};
SCREENS.dsbuild=()=>{const u=using(S.ds.use),m=u.length?fitDs(u):null,L=S.ds.runs[S.ds.runs.length-1];
return `<section class="dsb"><div class="sbhead"><h1>${L?'Revise the model':'Build the model'}</h1><div class="acts">${btn('dscall','Call 20 customers',{cls:'main big',off:!u.length})}</div></div>
${L?`<div class="lastrun"><b>Last list: ${L.hit} of 20 leavers reached.</b><i>${L.keys.join()===u.join()?'You haven\'t changed anything yet.':''}</i>${btn('go','See who was missed',{v:'dsrun',cls:'link'})}</div>`:''}
<div class="dsbgrid"><div class="pane"><fieldset><legend>Signals the model may use</legend>${SK.map(k=>sw('dsuse',k,!!S.ds.use[k],SIG[k].n,SIG[k].d)).join('')}</fieldset></div>
<div class="pane"><h2>What the model learned</h2>${m?`<p class="crumb">Trained on 2,000 past customers. Longer bars count for more.</p>${weightsUI(m)}`:`<p class="empty">Switch on a signal and the model will learn how much it matters.</p>`}</div>
<div class="pane"><h2>Test on past customers</h2>${m?`<p class="pct">${Math.round(m.auc*100)}%</p><p>Shown one customer who left and one who stayed, the model picks the right one ${Math.round(m.auc*100)}% of the time. Guessing gets 50%.</p><p class="crumb">Measured on 1,000 customers it was not trained on.</p>`:`<p class="empty">The score appears once the model has something to learn from.</p>`}</div></div></section>`};
DO.dsuse=k=>{S.ds.use[k]=!S.ds.use[k];render()};

let CL={i:100,on:false,t:0,sel:null,grp:null};
DO.dscall=()=>{const keys=using(S.ds.use),x=callDs(keys);S.ds.runs.push({keys,hit:x.hit,auc:x.m.auc});if(S.ds.runs.length>12)S.ds.runs.shift();
  if(keys.includes('dep'))S.ds.trap=true;else if(x.hit>=DSPASS)S.ds.passed=true;
  clearInterval(CL.t);CL={i:0,on:true,t:0,sel:null,grp:null};go('dsrun');
  if(still()){CL.i=100;CL.on=false;render()}else CL.t=setInterval(()=>{CL.i=Math.min(100,CL.i+2);if(CL.i>=100){clearInterval(CL.t);CL.on=false;auto(()=>{render();say(`Finished. ${x.hit} of 20 leavers were on the list.`)})}else if(S.screen==='dsrun')document.querySelectorAll('.cc').forEach((e,n)=>{if(n<CL.i)e.classList.remove('wait')})},35)};
DO.cskip=()=>{clearInterval(CL.t);CL.i=100;CL.on=false;render()};
DO.cc=v=>{CL.sel=CL.sel===+v?null:+v;render();if(CL.sel!==null)$('#ccard')?.scrollIntoView({block:'nearest',behavior:still()?'auto':'smooth'})};
DO.cgrp=v=>{CL.grp=CL.grp===v?null:v;render()};
const CM={hit:['Leaving, and on your list','✓'],spare:['Staying, and on your list','–'],miss:['Leaving, and missed','!'],calm:['Staying, and left alone','']};
SCREENS.dsrun=()=>{const L=S.ds.runs[S.ds.runs.length-1];
if(!L)return `<section class="blank"><h1>No call list yet</h1><p>Build a model first, then let it choose 20 of the 100 customers.</p>${btn('go','Go to the build',{v:'dsbuild',cls:'main'})}</section>`;
const x=callDs(L.keys),leak=L.keys.includes('dep'),prev=S.ds.runs[S.ds.runs.length-2],win=x.hit>=DSPASS&&!leak,d=prev?x.hit-prev.hit:0,sel=CL.sel?x.o[CL.sel-1]:null;
const cell=c=>`<button type="button" class="cc ${c.out} ${CL.on?'wait':''} ${CL.grp&&!(c.out==='miss'&&c.why===CL.grp)?'faint':''} ${CL.sel===c.rank?'sel':''}" data-a="cc" data-v="${c.rank}" ${CL.on?'disabled':''} aria-label="Rank ${c.rank}, ${esc(c.name)}. ${CM[c.out][0]}">${CM[c.out][1]}</button>`;
const why={};x.o.filter(c=>c.out==='miss').forEach(c=>(why[c.why]??=[]).push(c));const W=Object.entries(why).sort((a,b)=>(!!DCAUSE[a[0]]-!!DCAUSE[b[0]])||b[1].length-a[1].length);
return `<section class="run"><div class="runhead"><div>${CL.on?`<h1>Meera's team is calling</h1><p>The model ranked all 100 customers. The first 20 get a call.</p>`:`<h1>${x.hit} of the 20 people leaving were on your list</h1><p>${leak?`Your test score was ${Math.round(L.auc*100)}%, but that promise did not hold. This list does not count towards the pass mark.`:win?'This list meets the pass mark. Random calls would reach about 4.':`The pass mark is ${DSPASS}. Random calls would reach about 4.`}${prev?d>0?` That is ${d} more than your last list.`:d<0?` That is ${-d} fewer than your last list.`:' That is the same as your last list.':''}</p>`}</div><div class="acts">${CL.on?btn('cskip','Skip to the result',{cls:'ghost'}):win?btn('go','See what you ran into',{v:'dsnext',cls:'main big'}):btn('go','Revise the model',{v:'dsbuild',cls:'main big'})}</div></div>
<h2 class="rowh">Your 20 calls</h2><div class="crowd2" role="group" aria-label="Customers who get a call">${x.o.slice(0,20).map(cell).join('')}</div><h2 class="rowh">The 80 who get no call, most likely to leave first</h2><div class="crowd2" role="group" aria-label="Customers who get no call">${x.o.slice(20).map(cell).join('')}</div>
<ul class="ckey">${Object.entries(CM).map(([k,v])=>`<li><i class="cc ${k}">${v[1]}</i>${v[0]}</li>`).join('')}</ul>
${CL.on?'':`${sel?`<div class="replaybox" id="ccard"><header><h2>${esc(sel.name)}, ${sel.city}</h2>${btn('cc','Close',{v:CL.sel,cls:'link'})}</header><p>${CM[sel.out][0]}. Ranked ${sel.rank} of 100.${sel.out==='miss'?` This customer ${causeText(sel.why)}${SIG[sel.why]?', and your model does not look at that':''}.`:''}</p><dl class="cfacts">${SK.map(k=>{const p=L.keys.includes(k);return `<div class="${p?'':'off'} ${sel.why===k?'hot':''}"><dt>${SIG[k].n}</dt><dd>${SIG[k].s(sel.r)}</dd><small>${p?'Used':'Not used'}</small></div>`}).join('')}</dl></div>`:''}
${leak?`<div class="verdict bad"><p><b>The deposit refund told your model the answer.</b> Larkrise pays it back after a customer cancels. On the morning of the calls it is blank for all 100 people, so the model had lost the fact it relied on most. A signal only counts if you know it on the day you decide.</p></div>`:''}
<div class="whyrow"><article><h2>${people(20-x.hit)} missed</h2><p class="crumb">Select a reason to highlight them, or select any square to read about that customer.</p><ul>${W.map(([k,o])=>`<li><button type="button" data-a="cgrp" data-v="${k}" aria-pressed="${CL.grp===k}"><b>${o.length}</b><span>${causeText(k)[0].toUpperCase()+causeText(k).slice(1)}${SIG[k]?`<small>${SIG[k].n} is switched off</small>`:''}</span></button></li>`).join('')}</ul></article>
<article><h2>Your lists</h2><ol class="hist">${S.ds.runs.map((r,i)=>`<li><b>List ${i+1}</b><i class="stack" role="img" aria-label="${r.hit} of 20 reached"><u style="width:${r.hit*5}%"></u></i><span>${r.hit} of 20</span></li>`).join('')}</ol><p class="crumb">The last list used ${L.keys.map(k=>SIG[k].n.toLowerCase()).join(', ')}.</p></article></div>`}</section>`};

AFTER.enter_dsnext=()=>{S.ds.sawnext=true;render()};
SCREENS.dsnext=()=>{const R=S.ds.runs,b=R.filter(r=>!r.keys.includes('dep')).sort((a,c)=>c.hit-a.hit)[0],J=S.ds.judge;
if(!R.length)return `<section class="blank"><h1>Make a call list first</h1><p>This page explains what happened, using your own results.</p>${btn('go','Go to the build',{v:'dsbuild',cls:'main'})}</section>`;
const P=[['Price was not the reason',`Meera's theory sounded right, and 41% of leavers wrote "Too expensive". ${J.fee===undefined?'The chart of monthly fees shows':'You saw in the chart that'} people leave at a similar rate at every price.`,4],
['Some people gave no warning','No list reaches all 20. A few customers were moving house, or simply left. A model finds patterns, and not everyone fits one.',5],
['A good score needs something to beat',b?`Your best honest list reached ${b.hit} of 20. That only means something next to the 4 that random calls would reach.`:'A result only means something next to the 4 of 20 that random calls would reach.',6],
['A perfect score is a warning',S.ds.trap?'You used the deposit refund. It scored almost perfectly in the test and was blank on the day, because it is only recorded after someone leaves.':'You left out the deposit refund. It scores almost perfectly in a test and is blank on the day, because it is only recorded after someone leaves.',8],
['Reaching someone is not keeping them','You found people who were about to leave. Nobody has shown yet that a phone call changes their mind.',12]];
return `<section class="run dsn"><div class="runhead"><div><h1>What you ran into</h1><p>You met five ideas before anyone taught them. The next three weeks take each one apart.</p></div><div class="acts">${btn('go','See the three-week course',{v:'ds',cls:'main big'})}</div></div><ol class="ideas">${P.map(p=>`<li><h2>${p[0]}</h2><p>${p[1]}</p><button type="button" class="link" data-a="dsday" data-v="${p[2]}">Day ${p[2]}: ${DSC.weeks[Math.floor((p[2]-1)/5)].days[(p[2]-1)%5][0]}</button></li>`).join('')}</ol></section>`};
DO.dsday=v=>{U.day=+v;go('ds');setTimeout(()=>{const e=$(`[data-day="${v}"]`);e?.scrollIntoView({block:'center'});$('summary',e)?.focus({preventScroll:true})},60)};
Object.assign(COACH,{
 dsbrief:()=>['Meera says price is the problem. How would you check?','If price drove people away, those on the dearer plans would leave more often.','Open the evidence and start with Monthly fee. Then compare it with Late deliveries.'],
 dsdata:()=>['Look for groups that leave at very different rates.','Compare the tallest bar with the shortest. A big difference is a useful signal.','Late deliveries, complaints, missing items and failed payments all help. Days since joining helps a little. Treat Deposit refunded with suspicion.'],
 dsbuild:()=>S.ds.use.dep?['Your test score is remarkable. Should it be?','When does Larkrise pay a crate deposit back?','After the customer has left. Switch Deposit refunded off.']:['One strong signal is good. Do the others know something it doesn\'t?','Add signals that describe different problems, such as deliveries, payments and complaints.','Switch on Late deliveries, Missing items, Complaints, Failed payment and Days since joining.'],
 dsrun:()=>['Who did you miss, and what do they have in common?','The reasons under the grid name the signals your model isn\'t using.','Switch on the signals named there. Leave Deposit refunded off.'],
 dsnext:()=>['Which of the five surprised you most?','Open its day in the course to see how it gets taught.','Day 8 is the one that catches most professionals too.']});
