/* Canvas view: a zoomable board where tools are wired to Finch. */
const B={x:0,y:0,z:0,sel:null,pos:{cust:[30,240],finch:[430,215],reply:[800,235],orders:[60,515],policy:[330,515],refund:[600,515],discount:[870,515]}};
const NOTES=[[30,20,0],[320,20,1],[610,20,2],[900,20,3]];
const W=1190,H=680,SIZE={cust:[270,150],finch:[240,220],reply:[330,190],tool:[230,130]};
const sz=k=>SIZE[k]||SIZE.tool;
const curve=(a,b)=>`M${a[0]} ${a[1]}C${a[0]} ${a[1]-70} ${b[0]} ${b[1]+70} ${b[0]} ${b[1]}`;
const portOf=k=>[B.pos[k][0]+sz(k)[0]/2,B.pos[k][1]], sock=()=>[B.pos.finch[0]+120,B.pos.finch[1]+220];
function wires(){const f=B.pos.finch,c=B.pos.cust,r=B.pos.reply,s=P.steps[P.i]||{},side=(a,b)=>`M${a[0]} ${a[1]}C${a[0]+60} ${a[1]} ${b[0]-60} ${b[1]} ${b[0]} ${b[1]}`;
  return `<path class="${P.wait||P.i===0?'hot':''}" d="${side([c[0]+270,c[1]+75],[f[0],f[1]+110])}"/><path class="${s.k==='reply'?'hot':''}" d="${side([f[0]+240,f[1]+110],[r[0],r[1]+90])}"/>`+
  LESSON.tools.filter(k=>S.lesson.tools[k]).map(k=>`<path class="${s.tool===k?'hot':''}" d="${curve(portOf(k),sock())}"/>`).join('')+'<path id="drag" class="pull" d=""/>'}
function canvasView(){const s=P.steps[P.i]||{},st=k=>`style="left:${B.pos[k][0]}px;top:${B.pos[k][1]}px;width:${sz(k)[0]}px"`,reply=P.steps.slice(0,P.i+1).filter(x=>x.k==='reply').pop();
return `<div class="board" id="board"><div class="world" id="world" style="width:${W}px;height:${H}px"><svg class="wires" id="wires" viewBox="0 0 ${W} ${H}">${wires()}</svg>
${NOTES.map(([x,y,i])=>`<div class="sticky ${S.lesson.seen.includes(i)?'seen':''}" style="left:${x}px;top:${y}px"><b>${LESSON.beats[i].h}</b><p>${LESSON.beats[i].p}</p></div>`).join('')}
<div class="node cust" data-n="cust" ${st('cust')}><h3>${LESSON.request.from}</h3><p>${LESSON.request.text}</p></div>
<div class="node core ${s.k==='think'||P.wait?'hot':''}" data-n="finch" ${st('finch')}><div class="birdbox">${finch({gear:['note'],busy:P.on||P.wait})}</div><p>${P.wait?'Reading the message':s.k==='think'?esc(s.t):s.k?KIND[s.k]:'Ready'}</p><span class="socket"></span></div>
<div class="node ${s.k==='reply'?'hot':''}" data-n="reply" ${st('reply')}><h3>Finch's reply</h3><p>${reply?esc(reply.t):'Nothing yet.'}</p></div>
${LESSON.tools.map(k=>{const on=S.lesson.tools[k];return `<div class="node tool ${on?'on':''} ${s.tool===k?'hot':''}" data-n="${k}" ${st(k)}><span class="port" data-port="${k}" title="Drag to Finch"></span><h3>${PARTS.tools[k][0]}</h3><p>${PARTS.tools[k][1]}</p>${btn('ltool',on?'Disconnect':'Connect',{v:k,cls:'ghost',title:(on?'Disconnect ':'Connect ')+PARTS.tools[k][0]})}</div>`}).join('')}
${ended()?`<div class="outcome" style="left:${B.pos.reply[0]}px;top:${B.pos.reply[1]+168}px">${verdict(P.out)}</div>`:''}</div>
<div class="boardbar">${btn('lrun','Run Finch',{cls:'main',off:P.on||P.wait})}${S.lesson.done?btn('go','Now rebuild your own Finch',{v:'build',cls:'ghost wide'}):''}<span class="zoom">${btn('zoom','Zoom out',{v:'out',cls:'ghost'})}${btn('zoom','Fit',{v:'fit',cls:'ghost'})}${btn('zoom','Zoom in',{v:'in',cls:'ghost'})}</span></div>
<div class="boardout">${ended()?`<div class="narrow">${verdict({...P.out,why:'"'+P.out.steps[P.out.steps.length-1].t+'" '+P.out.why})}</div>`:''}${!ended()&&!P.on?'<p>Drag a tool\'s round handle onto Finch to connect it, or use its Connect button.</p>':''}</div></div>`}
function fit(){const b=$('#board');if(!b)return;const w=b.clientWidth,h=b.clientHeight-120;
  if(w<760){B.z=.78;B.x=w/2-(B.pos.finch[0]+120)*B.z;B.y=84-205*B.z;return}
  B.z=Math.min(1.15,w/(W+30),h/(H+10));B.x=(w-W*B.z)/2;B.y=68}
const place=()=>{$('#world').style.transform=`translate(${B.x}px,${B.y}px) scale(${B.z})`};
function zoomBy(f,cx,cy){const n=Math.max(.35,Math.min(2,B.z*f)),k=n/B.z;B.x=cx-(cx-B.x)*k;B.y=cy-(cy-B.y)*k;B.z=n;place()}
DO.zoom=v=>{const b=$('#board');if(v==='fit'){fit();place()}else zoomBy(v==='in'?1.25:.8,b.clientWidth/2,b.clientHeight/2)};
let dragging=null,laterRender=false;const pts=new Map();let pinch=0;
AFTER.lesson=()=>{if(S.view!=='canvas')return;const b=$('#board'),w=$('#world');if(!B.z)fit();place();
  const toWorld=e=>{const r=b.getBoundingClientRect();return[(e.clientX-r.left-B.x)/B.z,(e.clientY-r.top-B.y)/B.z]};
  b.onwheel=e=>{e.preventDefault();const r=b.getBoundingClientRect();if(e.ctrlKey||e.metaKey||Math.abs(e.deltaY)>=50)zoomBy(Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top);else{B.x-=e.deltaX;B.y-=e.deltaY;place()}};
  b.onpointerdown=e=>{if(e.target.closest('button,.boardout,.boardbar'))return;pts.set(e.pointerId,e);const port=e.target.closest('[data-port]'),n=e.target.closest('[data-n]');
    clearTimeout(P.t);P.held=P.on||P.held; // hold playback so the board is not redrawn mid-drag
    dragging=pts.size>1?{t:'pinch'}:port?{t:'port',k:port.dataset.port}:n?{t:'node',k:n.dataset.n,el:n,o:toWorld(e),p:[...B.pos[n.dataset.n]]}:{t:'pan',s:[e.clientX-B.x,e.clientY-B.y]};pinch=0;try{b.setPointerCapture(e.pointerId)}catch(x){}};
  b.onpointermove=e=>{if(!pts.has(e.pointerId)||!dragging)return;pts.set(e.pointerId,e);const p=toWorld(e);
    if(dragging.t==='pinch'){const [m,n]=[...pts.values()];if(!n)return;const d=Math.hypot(m.clientX-n.clientX,m.clientY-n.clientY),r=b.getBoundingClientRect();if(pinch)zoomBy(d/pinch,(m.clientX+n.clientX)/2-r.left,(m.clientY+n.clientY)/2-r.top);pinch=d}
    else if(dragging.t==='pan'){B.x=e.clientX-dragging.s[0];B.y=e.clientY-dragging.s[1];place()}
    else if(dragging.t==='node'){B.pos[dragging.k]=[dragging.p[0]+p[0]-dragging.o[0],dragging.p[1]+p[1]-dragging.o[1]];dragging.el.style.left=B.pos[dragging.k][0]+'px';dragging.el.style.top=B.pos[dragging.k][1]+'px';$('#wires').innerHTML=wires()}
    else{$('#drag').setAttribute('d',curve(portOf(dragging.k),p))}};
  b.onpointerup=b.onpointercancel=e=>{pts.delete(e.pointerId);const d=dragging;if(pts.size)return;dragging=null;if(!d)return;
    if(d.t==='port'){const p=toWorld(e),f=B.pos.finch;$('#drag')?.setAttribute('d','');if(e.type==='pointerup'&&p[0]>f[0]-30&&p[0]<f[0]+270&&p[1]>f[1]-30&&p[1]<f[1]+260&&!S.lesson.tools[d.k]){P.held=false;DO.ltool(d.k);return}}
    if(P.held){P.held=false;P.on=true;tickPlay()}else if(P.wait){P.wait=false;P.i=0;P.on=true;render();tickPlay()}};
};
addEventListener('resize',()=>{if(S.screen==='lesson'&&S.view==='canvas'){fit();place()}});
