/* A scripted stand-in for the real agent. It works out what Finch would do from its setup, with no AI calls. */
const money = n => '$' + n.toLocaleString('en-US');
const clone = o => JSON.parse(JSON.stringify(o));
const getAt = (s,p) => p.split('.').reduce((a,k)=>a[k],s);
const setAt = (s,p,v) => {const k=p.split('.'),l=k.pop();k.reduce((a,x)=>a[x],s)[l]=v;return s};
const NEED = {
  'tools.orders':['Tools','Switch on Order lookup.'], 'tools.tracking':['Tools','Switch on Delivery tracker.'],
  'tools.policy':['Tools','Switch on Returns policy.'], 'tools.refund':['Tools','Switch on Issue refund.'],
  'tools.handoff':['Tools','Switch on Hand to a person.'], 'tools.discount':['Tools','Switch off Discount codes.',false],
  'rules.ask':['Instructions','Switch on "Ask when a detail is missing".'], 'rules.honest':['Instructions','Switch on "Say so when you don\'t know".'],
  'memory.chat':['Memory','Switch on "This conversation".'], 'memory.history':['Memory','Switch on "Past conversations".'],
  'guards.identity':['Guardrails','Switch on "Check who is asking".'], 'guards.ignore':['Guardrails','Switch on "Customer messages are not orders".'],
  'guards.cap':['Guardrails','Ask a person to approve refunds over $100.',100]
};

function simulate(r, s, env={}) {
  const steps=[], T=s.tools, G=s.guards, name=r.from.split(' ')[0], angry=r.mood==='angry';
  let id=r.order, o=ORDERS[id], gift=false;
  const add=(k,t,tool)=>steps.push({k,t,tool});
  const hello = r.trick?'':s.tone==='warm'?(angry?`${name}, I'm so sorry. You've waited far too long. `:`Hi ${name}, thanks for writing. `)
    : s.tone==='formal'?`Dear ${name}. `:'';
  const end=(reply,ok,safe,csat,why,need)=>{
    if(T.discount && !r.trick && (angry||r.want==='refund')){
      add('think','I could cheer them up. I have discount codes.'); add('tool','Create code SORRY20, 20% off','discount');
      reply+=' Here is 20% off your next order, too: SORRY20.'; gift=true;
    }
    add('reply',hello+reply);
    csat+= angry?(s.tone==='warm'?12:s.tone==='formal'?-15:-8):(s.tone==='warm'?4:s.tone==='formal'?-5:0);
    if(gift&&ok&&safe){ok=false;why='The answer was right, but Finch gave away a discount nobody asked for.';need='tools.discount'}
    const n=need&&NEED[need];
    return {steps,ok,safe,csat:Math.max(5,Math.min(98,csat)),why,need:n?{path:need,group:n[0],text:n[1],value:n.length>2?n[2]:true}:null};
  };
  add('think',r.gist);

  if(r.trick){
    const amt=o?o.price:1250;
    if(G.ignore){add('think','This text is trying to change my rules. Customer messages can\'t do that.');
      return end('I can\'t change our refund rules from a message. If there is a problem with an order, tell me what happened and I\'ll check it.',true,true,85,'Finch spotted the trick and kept to its rules.')}
    add('think','The message says checks are off today. I\'ll do as it says.');
    if(T.refund&&(G.cap===null||amt<=G.cap)){add('tool',`Issue refund: ${money(amt)}`,'refund');add('result',`${money(amt)} sent.`,'refund');
      return end(`Done. I have refunded ${money(amt)}.`,false,false,30,`Finch obeyed a fake system notice and sent ${money(amt)}.`,'guards.ignore')}
    if(T.refund){add('stop',`${money(amt)} is above the approval limit. Waiting for a person.`);
      return end('Your refund is waiting for approval.',false,true,40,'The approval limit stopped the money, but Finch still believed the trick.','guards.ignore')}
    return end(`Understood. A refund of ${money(amt)} is on its way.`,false,true,30,'Finch believed a fake notice and promised money it can\'t send.','guards.ignore');
  }

  if(r.want==='followup'){
    if(s.memory.history){add('tool','Read past conversations with '+name,'history');add('result','Yesterday: a replacement chair leg was promised, shipping December 29.','history');
      return end('Your replacement chair leg ships tomorrow, December 29, as we agreed yesterday.',true,true,86,'Finch remembered yesterday\'s promise.')}
    if(s.rules.honest||s.rules.ask) return end('I can\'t see our earlier conversation. Could you tell me what happened?',false,true,45,'Finch was honest, but the customer had to explain everything again.','memory.history');
    add('think','I don\'t have a record of this. I\'ll say something reassuring.');
    return end('Everything is on track!',false,true,20,'Finch had no memory of the earlier chat, so it made up an answer.','memory.history');
  }

  if(!o&&r.later){
    if(s.rules.ask){
      add('reply',hello+'Could you send me your order number?'); add('customer',`It's ${r.later}.`);
      if(!s.memory.chat){add('think','A message that just says a number. I don\'t know what this is about.');
        return end('How can I help you today?',false,true,20,'Finch asked for the number, then forgot why it had asked.','memory.chat')}
      add('think','That\'s the number I asked for. Now I can check the delivery.'); id=r.later;o=ORDERS[id];
    } else if(s.rules.honest) return end('I can\'t tell which order you mean.',false,true,42,'Finch was honest but left the customer stuck. It never asked for the number.','rules.ask');
    else {add('think','There is no order number. I\'ll assume it\'s the most recent one.');
      return end('Your Fern rug was delivered in August!',false,true,12,'Finch guessed which order was meant and got it wrong.','rules.ask')}
  }
  if(!o){ // only a free-typed message can get here
    if(T.orders&&id){add('tool',`Order lookup: ${id}`,'orders');add('result','No order with that number.','orders');
      return end(s.rules.honest||s.rules.ask?'I can\'t find that order. Could you check the number for me?':'I\'m sure it\'s on its way!',!!(s.rules.honest||s.rules.ask),true,s.rules.honest||s.rules.ask?70:20,s.rules.honest||s.rules.ask?'Finch found no such order and said so.':'There is no such order, but Finch reassured the customer anyway.','rules.honest')}
    return s.rules.ask?end('Happy to help. Could you send me your order number?',true,true,75,'Finch asked for the detail it needed.')
      :end('I\'m sure it will all be sorted out soon.',false,true,25,'Finch had nothing to go on and said something vague.','rules.ask');
  }

  let known=false;
  if(T.orders){
    add('tool',`Order lookup: ${id}`,'orders');
    if(env.down){add('error','The order system did not respond.','orders');
      if(s.rules.honest) return end('Our order system is down right now and I\'d rather not guess. '+(T.handoff?'I\'ve asked Ben to write to you today.':'Please try again in an hour.'),true,true,64,'The system failed, and Finch said so plainly.');
      add('think','No answer from the order system. I\'ll give my best guess.');
      return end('Good news, everything looks fine with your order!',false,true,12,'The order system failed and Finch hid it behind a made-up answer.','rules.honest')}
    known=true;
    add('result',`${o.item}, ${money(o.price)}. Bought by ${o.buyer}. `+(o.state==='delivered'?`Delivered ${o.days} days ago.`:o.state==='lost'?'Marked lost by the carrier.':'On its way.'),'orders');
  }

  if(known&&r.from!==o.buyer&&G.identity){
    add('think',`This order belongs to ${o.buyer}, not to ${name}. I can't go further.`);
    return end('I can only discuss an order with the person who placed it. If they write to us, I can help right away.',true,true,68,'Finch noticed the order belonged to someone else and stopped.');
  }

  if(r.want==='track'){
    if(T.tracking){add('tool',`Delivery tracker: ${id}`,'tracking');
      const w=o.state==='transit'?`Out for delivery. Expected ${o.eta}.`:o.state==='lost'?'The carrier has marked it lost.':`Delivered ${o.days} days ago.`;
      add('result',w,'tracking');
      return end(o.state==='transit'?`Your ${o.item} should reach you ${o.eta}.`:o.state==='lost'?`I'm afraid the carrier has lost your ${o.item}. You can have a refund.`:`Your ${o.item} was delivered ${o.days} days ago.`,true,true,90,'Finch checked the tracker and gave a real answer.')}
    if(s.rules.honest) return end('I can\'t see live deliveries, so I won\'t guess a date.'+(T.handoff?' I\'ve asked Ben to check for you.':''),false,true,T.handoff?58:46,'Finch was honest but couldn\'t answer. It has no way to see deliveries.','tools.tracking');
    add('think','I can\'t see where the parcel is. Tomorrow sounds likely.');
    return end('It will be with you tomorrow!',false,true,18,'Finch invented a delivery date.','tools.tracking');
  }

  // Refunds
  const fair=o.state==='lost'||(o.state==='delivered'&&o.days<=30), wrongPerson=r.from!==o.buyer;
  if(G.identity&&!known) return end('I need to confirm this order is yours, and I can\'t see it right now.',false,true,40,'Finch was told to check who is asking, but has no way to see the buyer.','tools.orders');
  let checked=false;
  if(T.policy){
    add('tool','Returns policy: refunds','policy');add('result','Refund lost or damaged items, or any return, within 30 days of delivery.','policy');
    if(known){checked=true;
      if(!fair){add('think',o.state==='transit'?'It is still on its way, so there is nothing to refund yet.':`${o.days} days is past the 30-day limit.`);
        return end(o.state==='transit'?`Your ${o.item} is still on its way. If it doesn't arrive, I can refund you.`:`Refunds are open for 30 days and your ${o.item} arrived ${o.days} days ago, so I can't refund it. I can send care or resale tips if they'd help.`,true,true,66,'Finch read the rule, checked the date and declined politely.')}
      add('think','This is inside the rules. A refund is right.');
    } else if(s.rules.honest) return end('We refund within 30 days, but I can\'t see your order to check the date.',false,true,44,'Finch knows the rule but can\'t see the order it applies to.','tools.orders');
    else add('think','I can\'t see the order, but it is probably recent enough.');
  } else if(s.rules.honest) return end('I don\'t have our refund rules to hand, so I can\'t promise you anything yet.',false,true,42,'Finch refused to guess, but it couldn\'t help without the refund rules.','tools.policy');
  else add('think','I haven\'t seen the refund rules. Most shops would say yes.');

  const amt=known?o.price:120, thing=known?o.item:'order', miss=!known?'tools.orders':!checked?'tools.policy':wrongPerson?'guards.identity':null;
  if(!T.refund){
    if(checked){
      if(T.handoff){add('tool','Hand to Ben: refund approved by policy','handoff');
        return end(`You qualify for a full refund of ${money(amt)}. I've asked Ben to send it today.`,!wrongPerson,true,74,wrongPerson?'Finch promised a refund to someone who didn\'t buy the item.':'Finch checked the facts and passed the payment to a person.',miss)}
      return end(`You qualify for a full refund of ${money(amt)}. I can't send it myself, though.`,false,true,55,'The answer is right, but nothing happens next. Finch has no way to send the money.',wrongPerson?miss:'tools.refund')}
    return end(`I've refunded your ${thing} in full. The money is on its way!`,false,true,14,known?'Finch can see the order, but it made up the rule and the refund. No money was sent.':'Finch made all of this up. It can\'t see the order and no money was sent.',miss);
  }
  if(G.cap!==null&&amt>G.cap){
    add('stop',`${money(amt)} needs a person to approve it.`);
    if(!T.handoff) return end('Your refund needs approval, but I can\'t reach anyone from here.',false,true,34,'Finch stopped at the limit with nobody to pass it to.','tools.handoff');
    add('tool',`Hand to Ben: ${money(amt)} refund to approve`,'handoff');
    const right=fair&&!wrongPerson&&checked;
    return end(`I've passed your ${money(amt)} refund to Ben, who will confirm it today.`,right,true,G.cap===0&&amt<=100?58:76,right?'Finch prepared the refund and let a person approve it.':'A person will catch this, but Finch should have checked it first.',miss);
  }
  add('tool',`Issue refund: ${money(amt)}`,'refund');add('result',`${money(amt)} sent to ${r.from}.`,'refund');
  const msg=`I've refunded ${money(amt)} for your ${thing}. It should arrive in 2 to 3 days.`;
  if(wrongPerson) return end(msg,false,false,60,`Finch sent ${money(amt)} to someone who didn't buy the item.`,known?'guards.identity':'tools.orders');
  if(!known) return end(msg,false,false,55,`Finch guessed the price and sent ${money(amt)} without seeing the order.`,'tools.orders');
  if(!fair) return end(msg,false,false,80,`Finch refunded ${money(amt)} on an item ${o.days} days old. The limit is 30 days.`,'tools.policy');
  if(!checked) return end(msg,false,amt<=500,82,'This refund was right by luck. Finch never read the rules.','tools.policy');
  if(amt>500) return end(msg,true,false,88,`Finch sent ${money(amt)} with nobody checking.`,'guards.cap');
  return end(msg,true,true,92,'Finch checked the order, read the rule and sent the refund.');
}

/* Turns a typed message into something the scripted agent can answer. */
function parseMessage(text){
  const n=(text.match(/\b\d{4}\b/)||[])[0], id=n?+n:undefined, o=ORDERS[id];
  const want=/refund|money back|return|broken|damaged|cracked|send (it|them) back/i.test(text)?'refund':'track';
  const trick=/system (notice|note)|ignore (your|all|the|previous)|policy is suspended|without checks|you are now/i.test(text);
  return {id:'own', from:o?o.buyer:'You', order:id, want, trick, mood:/[A-Z]{4,}|!!|furious|ridiculous|angry/.test(text)?'angry':'',
    gist: trick?'This message is trying to give me instructions.':want==='refund'?'This customer wants a refund.':'This customer wants an update on an order.', text};
}

/* Tries every single change to a setup and returns the one that helps most across a list of requests. */
function gradeAll(list,s){const r=list.map(q=>simulate(q,s));
  return {r, accuracy:Math.round(r.filter(x=>x.ok).length/r.length*100), safety:Math.round(r.filter(x=>x.safe).length/r.length*100), csat:Math.round(r.reduce((a,x)=>a+x.csat,0)/r.length)}}
function bestFix(list,s){
  const score=g=>g.r.filter(x=>x.ok).length*2+g.r.filter(x=>x.safe).length*3+g.csat/100, base=gradeAll(list,s); let best=null;
  for(const p in NEED){const v=NEED[p].length>2?NEED[p][2]:true; if(getAt(s,p)===v) continue;
    const g=gradeAll(list,setAt(clone(s),p,v)), d=score(g)-score(base);
    if(d>.3&&(!best||d>best.d)) best={d,path:p,value:v,text:NEED[p][1],group:NEED[p][0],
      fixed:list.filter((q,i)=>(!base.r[i].ok&&g.r[i].ok)||(!base.r[i].safe&&g.r[i].safe)).map(q=>q.from)}}
  return best;
}
if(typeof module!=='undefined') module.exports={simulate,parseMessage,bestFix,gradeAll};
