/* כרטיסיות לחזרה: מנוע משותף לכל היחידות.
   הנתונים: window.FC = {key, title, back, color, sections:[...], cards:[{s,k,q,a}]}
   חזרה מרווחת פשוטה (שיטת לייטנר): "לא יודע" מחזיר את הכרטיס לתא 0 והוא חוזר באותו סבב אחרי כמה כרטיסים,
   "יודע" מקדם אותו תא אחד, והוא חוזר רק אחרי 1, 2, 4, 8 או 16 ימים. ההתקדמות נשמרת בדפדפן. */
(function(){
'use strict';
const D=window.FC, DAY=864e5, INT=[0,1,2,4,8,16], SESSION=20, LKEY='fc-v1-'+D.key;
const $=id=>document.getElementById(id);
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return (h>>>0).toString(36);}
D.cards.forEach((c,i)=>{c.id=hash(c.q);c.i=i;});
let S={};try{S=JSON.parse(localStorage.getItem(LKEY)||'{}')||{};}catch(e){S={};}
const save=()=>{try{localStorage.setItem(LKEY,JSON.stringify(S));}catch(e){}};
const st=c=>S[c.id]||(S[c.id]={b:0,due:0,n:0,w:0});
let sec=-1, mode='smart', queue=[], cur=null, flipped=false, tally={k:0,u:0,seen:new Set()}, wrongNow=new Set();

const pool=()=>D.cards.filter(c=>sec<0||c.s===sec);
function level(c){const x=S[c.id];if(!x||!x.n)return 'new';return x.b>=3?'know':'learn';}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;}

function build(){
  const now=Date.now(), p=pool();
  let q;
  if(mode==='all') q=shuffle(p.slice());
  else{
    const due=p.filter(c=>{const x=S[c.id];return x&&x.n&&x.due<=now;});
    const wrong=shuffle(due.filter(c=>S[c.id].b===0)), rest=shuffle(due.filter(c=>S[c.id].b>0)).sort((a,b)=>S[a.id].b-S[b.id].b);
    const fresh=p.filter(c=>!S[c.id]||!S[c.id].n);
    q=[...wrong,...rest,...fresh].slice(0,SESSION);
  }
  queue=q;tally={k:0,u:0,seen:new Set()};wrongNow=new Set();next();
}
function next(){
  flipped=false;cur=queue.shift()||null;render();
}
function answer(known){
  if(!cur||!flipped)return;
  const x=st(cur), now=Date.now();
  x.n++;tally.seen.add(cur.id);
  if(known){
    tally.k++;
    if(wrongNow.has(cur.id)){x.b=1;wrongNow.delete(cur.id);} else x.b=Math.min(x.b+1,5);
    x.due=now+INT[x.b]*DAY;
  }else{
    tally.u++;x.w++;x.b=0;x.due=now;wrongNow.add(cur.id);
    const pos=Math.min(queue.length,3+(Math.random()*3|0));   // חוזר אחרי 3-5 כרטיסים
    queue.splice(pos,0,cur);
  }
  save();next();
}
function flip(){if(!cur)return;flipped=!flipped;$('card').classList.toggle('on',flipped);$('btns').classList.toggle('show',flipped);}

function stats(){
  const p=pool();let n=0,l=0,k=0,due=0;const now=Date.now();
  p.forEach(c=>{const v=level(c);if(v==='new')n++;else if(v==='learn')l++;else k++;const x=S[c.id];if(x&&x.n&&x.due<=now)due++;});
  $('sNew').textContent=n;$('sLearn').textContent=l;$('sKnow').textContent=k;
  $('sBar').innerHTML=p.length?`<i style="width:${100*k/p.length}%;background:#16a34a"></i><i style="width:${100*l/p.length}%;background:#f59e0b"></i>`:'';
  return {n,l,k,due,total:p.length};
}
function nextDue(){
  const p=pool().filter(c=>S[c.id]&&S[c.id].n);if(!p.length)return null;
  return Math.min(...p.map(c=>S[c.id].due));
}
function when(t){const d=Math.ceil((t-Date.now())/DAY);return d<=1?'מחר':`בעוד ${d} ימים`;}

function render(){
  const s=stats();
  $('chips').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.s===sec));
  $('mSmart').classList.toggle('on',mode==='smart');$('mAll').classList.toggle('on',mode==='all');
  const area=$('area');
  if(!cur){
    const done=tally.k+tally.u>0, nd=nextDue();
    let msg;
    if(done) msg=`<h3>סיימתם את הסבב!</h3><p>ידעתם <b>${tally.k}</b> פעמים, לא ידעתם <b>${tally.u}</b> פעמים, ב-${tally.seen.size} כרטיסיות.</p>`;
    else if(mode==='smart'&&s.total) msg=`<h3>אין כרגע כרטיסיות לחזרה</h3><p>כל מה שלמדתם עדיין זכור.${nd?` הכרטיסייה הבאה תחזור ${when(nd)}.`:''}</p>`;
    else msg=`<h3>אין כרטיסיות בחלק הזה</h3>`;
    const more=mode==='smart'?(s.n+s.due>0?'<button class="b main" id="again">לסבב הבא ←</button>':'<button class="b main" id="allNow">לתרגל את כל הכרטיסיות בכל זאת</button>'):'<button class="b main" id="again">שוב, בסדר אחר ←</button>';
    area.innerHTML=`<div class="end">${msg}<div class="row">${more}</div></div>`;
    const a=$('again');if(a)a.onclick=build;const b=$('allNow');if(b)b.onclick=()=>{mode='all';build();};
    $('left').textContent='';return;
  }
  const x=S[cur.id], tag=!x||!x.n?'<span class="tg new">חדש</span>':(x.b===0?'<span class="tg bad">חוזר</span>':'');
  area.innerHTML=`<div class="scene"><div class="card" id="card" tabindex="0" role="button" aria-label="הפוך כרטיס">
    <div class="face front"><div class="meta"><span class="k">${cur.k||''}</span><span class="sec"><bdi>${D.sections[cur.s]||''}</bdi></span>${tag}</div>
      <div class="txt"><div>${cur.q}</div></div><div class="hint">לחצו על הכרטיס כדי לראות תשובה</div></div>
    <div class="face back"><div class="meta"><span class="k">תשובה</span></div><div class="txt"><div>${cur.a}</div></div></div>
  </div></div>
  <div class="btns" id="btns"><button class="no" id="bNo">✗ לא יודע<small>יחזור עוד מעט</small></button><button class="yes" id="bYes">✓ יודע<small>${x&&x.b>=0&&!wrongNow.has(cur.id)?'יחזור '+when(Date.now()+INT[Math.min((x?x.b:0)+1,5)]*DAY):'יחזור מחר'}</small></button></div>
  <button class="b flipb" id="bFlip">הפוך ↻</button>`;
  $('card').onclick=flip;$('bFlip').onclick=flip;$('bNo').onclick=()=>answer(false);$('bYes').onclick=()=>answer(true);
  $('left').textContent=`נשארו בסבב: ${queue.length+1}`;
}

function init(){
  document.title='כרטיסיות לחזרה: '+D.title;
  document.documentElement.style.setProperty('--c',D.color||'#1D4ED8');
  $('ttl').textContent='כרטיסיות לחזרה: '+D.title;
  $('back').href=D.back||'index.html';
  $('cnt').textContent=D.cards.length;
  $('chips').innerHTML=`<button data-s="-1">הכול (${D.cards.length})</button>`+D.sections.map((t,i)=>`<button data-s="${i}"><bdi>${t}</bdi> (${D.cards.filter(c=>c.s===i).length})</button>`).join('');
  $('chips').querySelectorAll('button').forEach(b=>b.onclick=()=>{sec=+b.dataset.s;build();});
  $('mSmart').onclick=()=>{mode='smart';build();};$('mAll').onclick=()=>{mode='all';build();};
  $('reset').onclick=()=>{if(confirm('למחוק את כל ההתקדמות בכרטיסיות של היחידה הזו?')){S={};save();build();}};
  if(window.self!==window.top)$('back').style.display='none';
  document.addEventListener('keydown',e=>{
    if(e.target.closest&&e.target.closest('button:not(#card)')&&(e.key===' '||e.key==='Enter'))return;
    if(e.key===' '||e.key==='Enter'){e.preventDefault();flip();}
    else if(flipped&&(e.key==='1'||e.key==='ArrowRight'))answer(false);
    else if(flipped&&(e.key==='2'||e.key==='ArrowLeft'))answer(true);
  });
  build();
}
init();
})();
