/* Конструктор решения по шагам для задач из circuit.js: формула -> выражение из блоков -> число и единицы */
(function(){
const lang=document.documentElement.lang==='ru'?'ru':'he';
const T=lang==='he'?{
 task:'תרגיל',step:'שלב',of:'מתוך',pickF:'בחרו את הנוסחה המתאימה',carry:'מה ידוע לנו מסוג החיבור?',build:'בנו את הביטוי מהלבנים',calc:'הציבו וחשבו, ובחרו יחידות',
 check:'בדיקה',del:'⌫ מחיקה',clear:'ניקוי',show:'הראו לי',unit:'יחידות',badF:'הנוסחה לא מתאימה. בדקו איך הנגדים מחוברים ומה מחפשים.',badC:'לא. בטור הזרם זהה, במקביל המתח זהה. הסתכלו בשרטוט.',
 badE:'הביטוי עדיין לא נכון.',badN:'המספר לא נכון.',badU:'היחידות לא נכונות.',badEmpty:'בנו ביטוי.',
 red:'מפשטים את המעגל',find:'מוצאים זרמים ומתחים',tot:'כל המעגל',done:'כל הכבוד! פתרתם את כל התרגיל.',next:'לתרגיל הבא ←',again:'מההתחלה',ans:'תשובה',
 fs:'R = R₁ + R₂ + …  (טור)',fp:'1/R = 1/R₁ + 1/R₂ + …  (מקביל)'}:{
 task:'Задача',step:'Шаг',of:'из',pickF:'Выберите подходящую формулу',carry:'Что даёт нам тип соединения?',build:'Соберите выражение из блоков',calc:'Подставьте, посчитайте и выберите единицы',
 check:'Проверить',del:'⌫ Стереть',clear:'Очистить',show:'Покажите мне',unit:'Единицы',badF:'Формула не подходит. Проверьте, как соединены резисторы и что ищем.',badC:'Нет. Последовательно одинаков ток, параллельно одинаково напряжение. Посмотрите на схему.',
 badE:'Выражение пока неверное.',badN:'Число неверное.',badU:'Единицы неверные.',badEmpty:'Соберите выражение.',
 red:'Упрощаем схему',find:'Находим токи и напряжения',tot:'вся цепь',done:'Отлично! Вы решили всю задачу.',next:'Следующая задача →',again:'Сначала',ans:'Ответ',
 fs:'R = R₁ + R₂ + …  (последовательно)',fp:'1/R = 1/R₁ + 1/R₂ + …  (параллельно)'};
const FORM=[['S',T.fs],['P',T.fp],['V','V = I·R'],['I','I = V/R']];
const sub=a=>String(a).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
const $=id=>document.getElementById(id);

/* ---------- список шагов из дерева схемы ---------- */
function steps(c){
  const out=[],root=c.root,val={},known=new Set();
  const nm=(q,n)=>q+sub(n===root&&n.t!=='r'?'ₜ':n.ids.join(''));
  const calc=(q,n,f,expr,unit)=>{const v=n.t==='r'&&q==='R'?n.R:({R:n.R,I:n.I,V:n.V})[q];const name=nm(q,n);
    out.push({k:'calc',name,f,expr,unit,v});val[name]=v;};
  c.leaves.forEach(l=>val[nm('R',l)]=l.R);
  const reduce=n=>{if(n.t==='r')return;n.c.forEach(reduce);
    const ns=n.c.map(k=>nm('R',k));
    calc('R',n,n.t==='s'?'S':'P',n.t==='s'?ns.flatMap((x,i)=>i?['+',x]:[x]):['1','/','(',...ns.flatMap((x,i)=>(i?['+']:[]).concat('1','/',x)),')'],'Ω');
    out[out.length-1].group=T.red;};
  reduce(root);
  const from=out.length;
  /* значения I и V во всех узлах */
  const leaf=c.leaves.find(l=>l.n===c.giv.n);
  const total=c.giv.k==='E'?c.giv.v/root.R:null;
  const down=(n,I)=>{n.I=I;n.V=I*n.R;if(n.t!=='r')n.c.forEach(k=>down(k,n.t==='s'?n.I:n.V/k.R));};
  if(c.giv.k==='E')down(root,total);
  else{let n=leaf,I=c.giv.k==='I'?c.giv.v:c.giv.v/n.R,V=I*n.R;
    while(n.par){const p=n.par;if(p.t==='s'){V=I*p.R;}else{I=V/p.R;}n=p;}
    down(root,I);}
  const carry=(q,n,m)=>{const a=nm(q,n),b=nm(q,m),o=q==='I'?'V':'I';
    out.push({k:'carry',name:a,ok:`${a} = ${b}`,opts:[`${a} = ${b}`,`${nm(o,n)} = ${nm(o,m)}`],v:n[q],unit:q==='I'?'A':'V'});val[a]=n[q];};
  const ohm=(q,n)=>{ if(q==='V')calc('V',n,'V',[nm('I',n),'·',nm('R',n)],'V'); else calc('I',n,'I',[nm('V',n),'/',nm('R',n)],'A'); };
  if(c.giv.k==='E'){val['ε']=c.giv.v;known.add(root);
    calc('I',root,'I',['ε','/',nm('R',root)],'A');ohm('V',root);}
  else{known.add(leaf);
    if(c.giv.k==='I'){val[nm('I',leaf)]=leaf.I;ohm('V',leaf);}else{val[nm('V',leaf)]=leaf.V;ohm('I',leaf);}
    let n=leaf;while(n.par){const p=n.par;if(p.t==='s'){carry('I',p,n);ohm('V',p);}else{carry('V',p,n);ohm('I',p);}known.add(p);n=p;}}
  const walk=n=>{if(n.t==='r')return;for(const k of n.c){if(!known.has(k)){if(n.t==='s'){carry('I',k,n);ohm('V',k);}else{carry('V',k,n);ohm('I',k);}known.add(k);}walk(k);}};
  walk(root);
  for(let i=from;i<out.length;i++)out[i].group=T.find;
  return {list:out,val};
}

/* ---------- проверка выражения: подставляем случайные числа ---------- */
function ev(tok,env){
  const js=tok.map(t=>t in env?`(${env[t]})`:t==='·'?'*':t).join('');
  try{const v=Function('return ('+js+')')();return isFinite(v)?v:null;}catch(e){return null;}
}
function same(a,b){
  const names=[...new Set([...a,...b].filter(t=>!/^[-+·/()1]$/.test(t)))];
  for(let i=0;i<3;i++){const env={};names.forEach(n=>env[n]=2+Math.random()*9);
    const x=ev(a,env),y=ev(b,env);if(x===null||y===null||Math.abs(x-y)>1e-9*Math.abs(y))return false;}
  return true;
}
function parse(s){s=String(s).trim().replace(/\s/g,'').replace(/,/g,'.');const f=s.split('/');
  const v=f.length===2?Number(f[0])/Number(f[1]):Number(s);return s!==''&&isFinite(v)?v:null;}
const show=tok=>tok.join(' ').replace(/\( /g,'(').replace(/ \)/g,')');
const r2=v=>+v.toFixed(2);

/* ---------- страница ---------- */
let c,P,i,phase,tok,msg,miss,log;
function start(id){c=Circuit.load(id,lang);P=steps(c);i=0;log=[];reset();location.hash=id;render();window.scrollTo(0,0);}
function reset(){const s=P.list[i];phase=s?(s.k==='carry'?'carry':'pick'):'end';tok=[];msg='';miss=0;}
function keys(s){
  const need=s.expr.filter(t=>!/^[-+·/()1]$/.test(t));
  const pool=Object.keys(P.val).filter(k=>!need.includes(k)&&k!==s.name&&need.some(n=>n[0]===k[0]||'RIV'.includes(k[0])));
  let h=0;for(const ch of s.name+c.id)h=(h*31+ch.charCodeAt(0))%997;
  const extra=[0,1,2].map(j=>pool[(h+j*7)%pool.length]).filter(Boolean);
  return [...new Set([...need,...extra])].sort();
}
function render(){
  const ids=Circuit.ids;
  $('nav').innerHTML=ids.map((id,n)=>`<button class="chip${id===c.id?' on':''}" data-t="${id}">${n+1}</button>`).join('');
  $('problem').innerHTML=`<h2>${T.task} ${ids.indexOf(c.id)+1}</h2><div>${c.txt}</div>${c.pic}`;
  let h='',group='';
  for(const l of log){if(l.group!==group){group=l.group;h+=`<h3>${group}</h3>`;}h+=`<div class="line">✔ <span class="m">${l.t}</span></div>`;}
  $('log').innerHTML=h;$('log').style.display=h?'':'none';
  const s=P.list[i];
  if(!s){
    $('step').innerHTML=`<div class="msg good">${T.done}</div><h3>${T.ans}</h3><div class="tw"><table><tr><th></th>${c.leaves.map(l=>`<th>R${sub(l.n)}</th>`).join('')}</tr><tr><th>I (A)</th>${c.leaves.map(l=>`<td>${r2(l.I)}</td>`).join('')}</tr><tr><th>V (V)</th>${c.leaves.map(l=>`<td>${r2(l.V)}</td>`).join('')}</tr></table></div>
      <button class="btn" data-t="${ids[(ids.indexOf(c.id)+1)%ids.length]}">${T.next}</button> <button class="btn ghost" data-t="${c.id}">${T.again}</button>`;return;}
  let b=`<div class="num">${T.step} ${i+1} ${T.of} ${P.list.length} · ${s.group}</div><h3><span class="m">${s.name} = ?</span></h3>`;
  if(phase==='carry')b+=`<p>${T.carry}</p>`+s.opts.slice().sort().map(o=>`<button class="opt m" data-carry="${o}">${o}</button>`).join('');
  if(phase==='pick')b+=`<p>${T.pickF}</p>`+FORM.map(f=>`<button class="opt" data-f="${f[0]}"><span class="m">${f[1]}</span></button>`).join('');
  if(phase==='build')b+=`<p>${T.build}</p><div class="expr">${s.name} = ${show(tok)}<span class="caret"></span></div>
    <div class="keys">${keys(s).map(k=>`<button class="key v" data-k="${k}">${k}</button>`).join('')}</div>
    <div class="keys">${['1','+','−','·','/','(',')'].map(k=>`<button class="key" data-k="${k==='−'?'-':k}">${k}</button>`).join('')}</div>
    <div class="row"><button class="btn" data-a="expr">${T.check}</button><button class="btn ghost" data-a="del">${T.del}</button><button class="btn ghost" data-a="clear">${T.clear}</button></div>`;
  if(phase==='calc')b+=`<p>${T.calc}</p><div class="expr">${s.name} = ${show(s.expr)}</div>
    <div class="row ltr"><span class="m">${s.name} =</span><input id="num" inputmode="decimal" autocomplete="off">
    <select id="unit"><option value="">${T.unit}</option><option>Ω</option><option>V</option><option>A</option><option>W</option></select><button class="btn" data-a="num">${T.check}</button></div>`;
  if(msg)b+=`<div class="msg bad">${msg}</div>`;
  if(miss>=2)b+=`<button class="btn ghost" data-a="show">${T.show}</button>`;
  $('step').innerHTML=b;
}
function fail(t){msg=t;miss++;const n=$('num'),u=$('unit'),a=n&&n.value,b=u&&u.value;render();if($('num')){$('num').value=a;$('unit').value=b;}}
function next(text){log.push({group:P.list[i].group,t:text});i++;reset();render();}
const finish=s=>next(`${s.name} = ${show(s.expr)} = ${r2(s.v)} ${s.unit}`);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=P.list[i];
  if(d.t)return start(d.t);
  if(d.carry)return d.carry===s.ok?next(`${s.ok} = ${r2(s.v)} ${s.unit}`):fail(T.badC);
  if(d.f){if(d.f!==s.f)return fail(T.badF);phase='build';msg='';miss=0;return render();}
  if(d.k){tok.push(d.k);msg='';return render();}
  if(d.a==='del'){tok.pop();return render();}
  if(d.a==='clear'){tok=[];return render();}
  if(d.a==='expr'){if(!tok.length)return fail(T.badEmpty);if(!same(tok,s.expr))return fail(T.badE);phase='calc';msg='';miss=0;return render();}
  if(d.a==='num'){const v=parse($('num').value);
    if(v===null||Math.abs(v-s.v)>0.02*Math.abs(s.v))return fail(T.badN);
    if($('unit').value!==s.unit)return fail(T.badU);return finish(s);}
  if(d.a==='show'){
    if(phase==='carry')return next(`${s.ok} = ${r2(s.v)} ${s.unit}`);
    if(phase==='pick'){phase='build';msg='';miss=0;return render();}
    if(phase==='build'){phase='calc';msg='';miss=0;return render();}
    return finish(s);}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='num')document.querySelector('[data-a="num"]').click();});
window.CircuitBuilder={steps,same};
const h=location.hash.slice(1);start(Circuit.ids.includes(h)?h:Circuit.ids[0]);
window.addEventListener('hashchange',()=>{const x=location.hash.slice(1);if(x!==c.id&&Circuit.ids.includes(x))start(x);});
})();
