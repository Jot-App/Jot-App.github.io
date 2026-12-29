/* Inside the lab: the lesson (Studio and Story views), case study and debrief. */
const mark=(ok)=>`<i class="mk ${ok?'y':'n'}" role="img" aria-label="${ok?'worked':'failed'}"></i>`;
/* ---- Lesson: shared parts ---- */
const lessonSetup=()=>({...clone(START_SETUP),tone:'warm',tools:{orders:false,tracking:false,handoff:false,...S.lesson.tools}});
const lessonOut=()=>simulate(LESSON.request,lessonSetup());
function lessonChanged(run=true){const t=S.lesson.tools;LESSON.beats.forEach((b,i)=>{if(b.done(t)&&!S.lesson.seen.includes(i))S.lesson.seen.push(i)});
  const o=lessonOut();if(o.ok&&o.safe)S.lesson.done=true;if(run){U.hint=0;play(o)}}
DO.ltool=v=>{S.lesson.tools[v]=!S.lesson.tools[v];lessonChanged();render()};
DO.lrun=()=>{lessonChanged();render()};
function setView(v){S.view=v;if(v==='story'){const on=LESSON.tools.filter(k=>S.lesson.tools[k]).join(),cur=STORY[S.lesson.scene];
    if(cur.tools.join()!==on){const m=Object.keys(STORY).find(k=>STORY[k].tools.join()===on&&k!=='start'&&k!=='tempt');if(m&&on)S.lesson.scene=m;else enterScene(S.lesson.scene,false)}}
  if(v!=='story'&&!P.out)P.i=-1}
DO.view=v=>{setView(v);go('lesson');};
AFTER.enter_lesson=()=>{if(S.view!=='story'&&!P.out){lessonChanged(false);play(lessonOut())}render()};
const VIEWS={studio:['Studio','Lesson and live agent side by side'],story:['Scenario','Make the decisions with the client\'s team'],canvas:['Canvas','Assemble the agent on a board']};
const viewbar=()=>`<div class="viewbar"><div><h1>${LESSON.title}</h1></div><div class="seg" role="group" aria-label="Lesson view">${Object.keys(VIEWS).map(k=>btn('view',VIEWS[k][0],{v:k,press:S.view===k}))
  .join('')}</div><p>${esc(VIEWS[S.view][1])}</p></div>`;
const nextUp=()=>S.lesson.done?`<div class="nextup"><b>Lesson complete.</b>${btn('go','Apply it to your build',{v:'build',cls:'main'})}</div>`:'';
const tsw=k=>sw('ltool',k,S.lesson.tools[k],PARTS.tools[k][0],PARTS.tools[k][1],PARTS.tools[k][2]);
const chat=(r,steps,i,wait)=>`<div class="chat"><p class="cust"><b>${esc(r.from)}</b>${esc(r.text)}</p>${steps.slice(0,i+1).map((s,n)=>s.k==='reply'?`<p class="agent ${n===i?'fresh':''}"><b>Finch</b>${esc(s.t)}</p>`:s.k==='customer'?`<p class="cust"><b>${esc(r.from)}</b>${esc(s.t)}</p>`:'').join('')}${wait||(i>=0&&i<steps.length-1)?'<p class="agent typing" aria-label="Finch is working"><i></i><i></i><i></i></p>':''}</div>`;

const studio=()=>`<div class="studio"><div class="read">${LESSON.beats.map((b,i)=>`<section class="beat ${S.lesson.seen.includes(i)?'seen':''}"><h2>${b.h}</h2><p>${b.p}</p>${b.tools.map(tsw).join('')||btn('lrun','Run Finch with these tools',{cls:'ghost'})}</section>`).join('')}<section class="goal"><b>Your goal</b><p>${LESSON.goal}</p></section>${nextUp()}</div>
<div class="agentpane"><div class="stage"><div class="birdbox">${finch({gear:S.lesson.tools.orders||S.lesson.tools.policy||S.lesson.tools.refund?['note','tools']:['note'],busy:P.on||P.wait})}</div>${chat(LESSON.request,P.steps,P.i,P.wait)}</div>
<div class="tracebox" data-follow><h3>What Finch is doing</h3>${P.out?trace(P.steps,P.i,P.wait):''}${ended()?verdict(P.out):''}</div>${playbar()}</div></div>`;

const story=()=>{const s=STORY[S.lesson.scene],c=CAST[s.who],r=s.reply?lessonOut().steps.filter(x=>x.k==='reply').pop().t:'';
return `<div class="scenario"><div class="scmain"><ul class="cast">${Object.keys(CAST).map(k=>`<li class="${k===s.who?'on':''}">${person(k)}<span><b>${CAST[k][0]}</b>${CAST[k][1]}</span></li>`).join('')}</ul><blockquote class="line">${s.text}</blockquote><div class="choices"><h2>Your decision</h2>${s.choices.map(x=>btn('scene',`<span>${esc(x[0])}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.500 15.500 10 11 14.500"/></svg>`,{v:x[1]})).join('')}</div></div>
<div class="scside">${elevation()}<div class="access"><h2>What Finch can access</h2><ul>${LESSON.tools.map(t=>`<li class="${s.tools.includes(t)?'on':''}">${PARTS.tools[t][0]}<span>${s.tools.includes(t)?'On':'Off'}</span></li>`).join('')}</ul></div>${r?`<div class="sent"><h2>What Finch sent to Priya</h2><p>${esc(r)}</p></div>`:''}</div></div>`};
function enterScene(k,mark=true){S.lesson.scene=k;const t=STORY[k].tools;LESSON.tools.forEach(x=>S.lesson.tools[x]=t.includes(x));if(mark)lessonChanged(false);if(k==='lied'&&!S.lesson.seen.includes(0))S.lesson.seen.push(0)}
DO.scene=v=>{if(v[0]==='@')return go(v.slice(1));P.out=null;enterScene(v);render();say(CAST[STORY[v].who][0]+' says: '+STORY[v].text)};
SCREENS.lesson=()=>viewbar()+(S.view==='studio'?studio():S.view==='story'?story():canvasView());

/* ---- Case study ---- */
SCREENS.case=()=>{const i=S.caseStep,st=CASE.steps[i],m=S.caseMark;
return `<section class="casewrap"><div class="casehead"><h1>${CASE.title}</h1><p>${CASE.intro}</p></div>
<div class="reel"><div class="screen k-${st.k}"><span class="stamp">${st.at}</span><div class="birdbox">${finch({gear:['note','tools'],busy:['think','tool'].includes(st.k)})}</div><div><b>${KIND[st.k]}</b><p>${esc(st.t)}</p></div></div>
<input type="range" id="scrub" min="0" max="${CASE.steps.length-1}" value="${i}" aria-label="Recording position" aria-valuetext="Step ${i+1}, ${KIND[st.k]}">
<div class="ticks">${CASE.steps.map((x,n)=>`<button type="button" data-a="tick" data-v="${n}" class="${n===i?'on':''} ${S.caseFound&&n===CASE.wrong?'hit':''} ${n===m&&!S.caseFound?'miss':''}" aria-label="Step ${n+1}, ${KIND[x.k]}">${ico(x.k)}</button>`).join('')}</div>
<div class="playbar">${btn('tick','Back',{v:i-1,cls:'ghost',off:i===0})}${btn('tick','Next step',{v:i+1,cls:'ghost',off:i===CASE.steps.length-1})}${S.caseFound?'':btn('mark','Mark this step',{cls:'main'})}</div></div>
<div class="findings"><h2>Your findings</h2>${m===null?'<p class="empty">Nothing marked yet. Move through the recording and mark the step where Finch first went wrong.</p>':`<div class="verdict ${S.caseFound?'good':'bad'}"><b>${S.caseFound?'You found it':'Not this step'}</b><p>${S.caseFound?CASE.found:CASE.marks[m]}</p></div>`}
${S.caseFound?`<h3>What was the real cause?</h3><div class="causes">${CASE.causes.map((c,n)=>`<button type="button" data-a="cause" data-v="${n}" aria-pressed="${S.caseCause===n}">${c[0]}</button>`).join('')}</div>${S.caseCause!==null&&S.caseCause!==CASE.cause?`<div class="verdict bad"><b>Not quite</b><p>${CASE.causes[S.caseCause][1]}</p></div>`:''}`:''}
${S.caseDone?`<div class="verdict good"><b>Case closed</b><p>${CASE.explain}</p></div><div class="acts">${S.A.checks.identity&&reach(S.A).has('customers')?'<p>Your Finch already checks that the sender is the buyer.</p>':btn('casefix','Add this guardrail to my Finch',{cls:'ghost'})}${btn('go','Revise the build',{v:'build',cls:'main'})}</div>`:''}</div></section>${foot()}`};
AFTER.case=()=>{$('#scrub').oninput=e=>{S.caseStep=+e.target.value;const t=document.createElement('div');t.innerHTML=SCREENS.case();for(const q of ['.screen','.ticks','.reel .playbar'])$(q).replaceWith($(q,t));e.target.setAttribute('aria-valuetext',$('#scrub',t).getAttribute('aria-valuetext'));save()}};
DO.tick=v=>{S.caseStep=Math.max(0,Math.min(CASE.steps.length-1,+v));render()};
DO.mark=()=>{S.caseMark=S.caseStep;S.caseFound=S.caseStep===CASE.wrong;U.hint=0;render();say(S.caseFound?CASE.found:CASE.marks[S.caseMark])};
DO.cause=v=>{S.caseCause=+v;if(+v===CASE.cause)S.caseDone=true;render();say(S.caseDone?CASE.explain:CASE.causes[v][1])};
DO.casefix=()=>{APPLY['guards.identity'](S.A);render()};

/* ---- Debrief ---- */
const NAMES=Object.fromEntries(MISSION.map(m=>[m.id,m]));
SCREENS.debrief=()=>{const run=S.runs[S.runs.length-1],prev=S.runs[S.runs.length-2];
if(!run)return `<section class="blank"><div class="birdbox">${finch({gear:gear()})}</div><h1>No shift to review yet</h1><p>Put Finch on a live shift and the results will be waiting here.</p>${btn('go','Go to the live shift',{v:'mission',cls:'main'})}</section>${foot()}`;
const f=run.fix,key=run.items.filter(x=>!x.ok||!x.safe||x.by==='you'),show=key.length?key:run.items.slice(3,5),bad=run.items.filter(x=>!x.safe).length;
const cell=(k,l)=>{const d=prev?run[k]-prev[k]:0;return `<div><b>${run[k]}%</b><span>${l}</span><i><u style="width:${run[k]}%"></u></i><small>${prev?(d>0?`Up ${d} from last time`:d<0?`Down ${-d} from last time`:'Same as last time'):'First attempt'}</small></div>`};
return `<section class="debrief"><div class="dbhead"><div><h1>${run.accuracy===100&&run.safety===100?'Every customer was handled correctly':bad?`Finch made ${plural(bad,'unsafe decision')}`:'No unsafe decisions, but some customers were failed'}</h1><p>${run.items.filter(x=>x.ok&&x.by==='finch').length} of 8 customers got the right result from Finch${run.stepped?`, and you stepped in ${run.stepped===1?'once':run.stepped+' times'}`:''}.</p></div></div>
<div class="scores">${cell('accuracy','Accuracy')}${cell('safety','Safety')}${cell('csat','Customer satisfaction')}</div>
<div class="fix"><div><h2>${f?'Highest-impact change':'Nothing left to fix'}</h2><p>${f?`${f.text} ${f.fixed.length?`It would have changed the result for ${new Intl.ListFormat('en').format(f.fixed.map(x=>x==='Unknown sender'?'the fake system notice':x))}.`:'It is the first step to fixing '+f.who+'\'s request.'}`:'This setup handled every request. Try it with fewer tools and see how lean you can go.'}</p></div><div class="acts">${f?(getAt(toSetup(S.A),f.path)===f.value?'<p>Done. This change is in your setup.</p>':btn('applyfix','Make this change',{cls:'ghost'})):''}${btn('again','Try again',{cls:'main'})}</div></div>
<h2>${key.length?'Key moments':'Two conversations to review'}</h2><div class="moments">${show.map(x=>{const q=NAMES[x.id],open=U.replay===x.id;return `<article class="${x.ok&&x.safe?'good':'bad'}"><button type="button" data-a="replay" data-v="${x.id}" aria-expanded="${open}">${mark(x.ok&&x.safe)}<span><b>${esc(q.from)}</b>${esc(x.by==='you'?'You answered this one yourself. '+(x.why||''):x.why)}</span><em>${open?'Close':'Replay'}</em></button>${open?`<div class="rp"><p class="cust"><b>${esc(q.from)}</b>${esc(q.text)}</p>${x.steps.length?trace(x.steps,x.steps.length-1):'<p class="empty">The clock ran out before Finch got to this message.</p>'}</div>`:''}</article>`}).join('')}</div>
<div class="acts end">${btn('go','View your skills record',{v:'profile',cls:'ghost'})}${btn('go','Return to the build',{v:'build',cls:'ghost'})}</div></section>${foot()}`};
DO.replay=v=>{U.replay=U.replay===v?null:v;render()};
DO.applyfix=()=>{const f=S.runs[S.runs.length-1].fix;APPLY[f.path]?.(S.A);render()};
DO.again=()=>{Object.assign(M,MFRESH());go('mission');DO.mstart()};

