'use strict';
const el = id => document.getElementById(id);
const tracks = {ucat:'Quantitative reasoning',sat:'Maths',usmle:'Research methods'};
const key = 'prooflane.web.v1';
const day = 86400000;
const banks = {};
let current = 'ucat', pending, choice, confidence, started, elapsed = 0, writable = true;
let ledger = { attempts:[], budgets:{} };
function readStored() {
  const raw=localStorage.getItem(key);
  if(!raw) return {attempts:[],budgets:{}};
  const data=JSON.parse(raw);
  if(!Array.isArray(data.attempts)||!data.budgets||typeof data.budgets!=='object'||data.attempts.some(a=>!a||typeof a.id!=='string'||!Number.isFinite(a.at)||!Number.isFinite(a.seconds)))throw Error();
  return data;
}
try { ledger=readStored(); } catch {
  writable=false;el('saveStatus').textContent='This session is temporary. Stored data is unavailable. You can clear the local record below.';
}
async function change(update) {
  const apply=()=>{
    if(writable) {
      try {ledger=readStored();} catch {writable=false;}
    }
    const applied=update(ledger);
    if(writable)try {localStorage.setItem(key,JSON.stringify(ledger));} catch{writable=false;}
    if(!writable)text('saveStatus','This session is temporary. New answers will not survive closing this tab.');
    return applied;
  };
  return navigator.locks? navigator.locks.request(key,apply):apply();
}
window.addEventListener('storage',e=>{if(e.key===key&&writable){try{ledger=readStored();if(!pending&&banks[current])home()}catch{writable=false}}});
const records=()=>ledger.attempts.filter(a=>a.track===current);
const budget=()=>Number(ledger.budgets[current])||10;
const recent=()=>records().filter(a=>new Date(a.at).toDateString()===new Date().toDateString());
const secondsLeft=()=>Math.max(0,budget()*60-recent().reduce((acc,a)=>acc+a.seconds,0));
function pick() {
  const history=records(), seen=new Set(history.map(a=>a.id)), candidates=[];
  for (const q of banks[current]||[]) {
    if (seen.has(q.id)||q.seconds>secondsLeft()) continue;
    const series=history.filter(a=>a.skill===q.skill), last=series.at(-1);
    let mode='Skill sample', rank=2;
    if(last?.correct && (last.mode==='Correction'||(last.mode!=='Delayed check'&&last.confidence==='Unsure'))) {
      if(Date.now()<last.at+day) continue;
      mode='Delayed check';rank=0;
    } else if(last&&!last.correct) { mode='Correction';rank=1; }
    const family=q.family||q.id, matched=series.filter(a=>(a.family||a.id)===family).length;
    candidates.push({q,mode,rank,count:series.length,matched});
  }
  candidates.sort((a,b)=>a.rank-b.rank||a.count-b.count||a.matched-b.matched||a.q.id.localeCompare(b.q.id));
  return candidates[0];
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function text(id,value){el(id).textContent=value;}
function home(){
  pending=null;started=null;
  el('home').hidden=false;el('exercise').hidden=true;el('minutes').value=String(budget());
  text('scope',el('track').selectedOptions[0].textContent);
  text('title',tracks[current]); const history=records(), bank=banks[current]||[], next=pick();
  text('summary',bank.length+' original questions · '+new Set(bank.map(q=>q.skill)).size+' skills');
  text('recommendation',next?next.mode+' · '+next.q.skill+' · '+Math.ceil(secondsLeft()/60)+' minutes available today.':history.length===bank.length?'Collection complete. Revisit your answer journal.':'No fresh question fits the current time budget or review window. Adjust your minutes or return tomorrow.');
  el('start').disabled=!next;
  const certain=history.filter(a=>a.confidence==='Certain'), delay=history.filter(a=>a.mode==='Delayed check');
  el('stats').replaceChildren(...['Correct answers: '+history.filter(a=>a.correct).length+' / '+history.length,'Correct when certain: '+certain.filter(a=>a.correct).length+' / '+certain.length,'Correct on delayed checks: '+delay.filter(a=>a.correct).length+' / '+delay.length].map(v=>node('p',v)));
  el('journal').replaceChildren();
  if(!history.length)el('journal').append(node('p','Answer a question to start your journal.'));
  for(const a of [...history].reverse()){
    const q=bank.find(x=>x.id===a.id);if(!q)continue;
    const item=document.createElement('details');
    item.append(node('summary',q.skill+' · '+(a.correct?'Correct':'Review')+' · '+a.seconds+' s'),node('p',q.stem),node('p','Your answer: '+q.choices[a.choice]),node('p','Key: '+q.choices[q.answer]),node('p',q.explanation));el('journal').append(item);
  }
}
function stem(s){
  const parent=el('stem');parent.replaceChildren();
  const lines=s.split('\n');let i=0;
  while(i<lines.length){
    if(!lines[i].includes('|')){const group=[];while(i<lines.length&&!lines[i].includes('|'))group.push(lines[i++]);parent.append(node('p',group.join('\n')));continue;}
    const rows=[];while(i<lines.length&&lines[i].includes('|'))rows.push(lines[i++].split('|').map(x=>x.trim()));
    if(rows.length<2||rows.some(r=>r.length!==rows[0].length)){parent.append(node('p',rows.map(r=>r.join(' | ')).join('\n')));continue}
    const table=document.createElement('table');rows.forEach((row,j)=>{const tr=table.insertRow();row.forEach(v=>{const cell=node(j===0?'th':'td',v);if(!j)cell.scope='col';tr.append(cell)})});parent.append(table);
  }
}
function sync(){
  [...el('choices').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(choice===i)));
  el('confidence').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(confidence===b.dataset.level)));
  el('check').disabled=choice===null||!confidence;
}
function open(){
  const selected=pick();if(!selected){home();return}
  pending=selected;choice=null;confidence=null;elapsed=0;started=document.hidden?null:performance.now();
  el('home').hidden=true;el('exercise').hidden=false;text('phase',pending.mode);text('skill',pending.q.skill);stem(pending.q.stem);
  el('choices').replaceChildren(...pending.q.choices.map((c,i)=>{const b=node('button',c);b.onclick=()=>{choice=i;sync()};return b}));
  el('confidence').disabled=false;el('check').hidden=false;el('feedback').hidden=true;el('next').hidden=true;sync();el('skill').focus();
}
function pause(){if(started!=null){elapsed+=performance.now()-started;started=null}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else if(pending&&!pending.done)started=performance.now()});
el('check').onclick=async()=>{
  if(!pending||pending.done||choice===null||!confidence)return;
  if(records().some(a=>a.id===pending.q.id)){home();return}
  pause();pending.done=true;const q=pending.q,correct=choice===q.answer;
  const seconds=Math.ceil(elapsed/1000);
  const result={id:q.id,family:q.family,skill:q.skill,track:current,choice,correct,confidence,mode:pending.mode,at:Date.now(),seconds};
  const active=pending;
  const saved=await change(data=>{
    if(data.attempts.some(a=>a.track===result.track&&a.id===result.id))return false;
    data.attempts.push(result);return true;
  });
  if(pending!==active||!saved){home();return;}
  el('check').hidden=true;el('confidence').disabled=true;for(const b of el('choices').children)b.disabled=true;
  text('outcome',correct?'Correct':'Review the reasoning');text('why','Answer: '+q.choices[q.answer]+'. '+q.explanation);text('trap','Common error: '+q.trap+' Active time: '+seconds+' s. Practice target: '+q.seconds+' s.');
  el('feedback').hidden=false;el('next').hidden=!pick();el('outcome').focus();
};
el('confidence').querySelectorAll('button').forEach(b=>b.onclick=()=>{confidence=b.dataset.level;sync()});
el('start').onclick=open;el('next').onclick=open;el('end').onclick=home;
el('track').onchange=()=>{current=el('track').value;home()};
el('minutes').onchange=async()=>{const t=current,value=Number(el('minutes').value);await change(data=>{data.budgets[t]=value});home()};
el('clear').onclick=async()=>{
  try {localStorage.removeItem(key);writable=true}catch{writable=false}
  ledger={attempts:[],budgets:{}};text('saveStatus',writable?'Local study record cleared.':'Persistent storage is unavailable.');home();
};
async function boot(){
  try{
    await Promise.all(Object.keys(tracks).map(async id=>{const res=await fetch(id+'.json');if(!res.ok)throw Error();banks[id]=await res.json()}));home();
    if('serviceWorker' in navigator){await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;text('offline','Offline collection ready on this browser.')}
  }catch{if(!banks[current])text('summary','The library could not load. Reopen online once or download the sampler below.');else text('offline','Offline installation is unavailable in this browser.')}
}
boot();
