/* Задачи "найти ток и напряжение на каждом резисторе": схема и решение строятся из одного дерева */
(function(){
const S=(...c)=>({t:'s',c}), P=(...c)=>({t:'p',c}), R=(n,r)=>({t:'r',n,R:r});
const sub=n=>String(n).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d]);
const num=v=>{const r=Math.round(v*100)/100;return (Math.abs(r-v)>1e-9?'≈ ':'= ')+r;};
const eq=s=>`<span class="eq">${s}</span>`;

function prep(n,par){n.par=par;
  if(n.t==='r'){n.ids=[n.n];return;}
  n.c.forEach(k=>prep(k,n));
  n.ids=n.c.flatMap(k=>k.ids).sort((a,b)=>a-b);
  n.R=n.t==='s'?n.c.reduce((s,k)=>s+k.R,0):1/n.c.reduce((s,k)=>s+1/k.R,0);
}
const leaves=n=>n.t==='r'?[n]:n.c.flatMap(leaves);
const name=(n,x)=>x+sub(n.ids.join(''));

/* ---------- чертёж ---------- */
const W=96,GAP=14,PAD=22;
function size(n){
  if(n.t==='r'){n.w=W;n.up=38;n.dn=14;return;}
  n.c.forEach(size);
  if(n.t==='s'){n.w=n.c.reduce((s,k)=>s+k.w,0);n.up=Math.max(...n.c.map(k=>k.up));n.dn=Math.max(...n.c.map(k=>k.dn));}
  else{n.w=Math.max(...n.c.map(k=>k.w))+2*PAD;const h=n.c.reduce((s,k)=>s+k.up+k.dn,0)+GAP*(n.c.length-1);n.up=n.dn=h/2;}
}
const line=(a,b,c,d)=>`<path d="M${a} ${b}L${c} ${d}" stroke="#1d2433" stroke-width="1.6" fill="none"/>`;
const txt=(x,y,s,col)=>`<text x="${x}" y="${y}" text-anchor="middle" direction="ltr" font-family="Rubik,sans-serif" font-size="13" font-weight="700" fill="${col||'#1d2433'}">${s}</text>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" fill="#1d2433"/>`;
function draw(n,x,y,giv){
  if(n.t==='r'){
    const mine=giv.n===n.n;
    let s=line(x,y,x+22,y)+line(x+74,y,x+W,y)+
      `<rect x="${x+22}" y="${y-9}" width="52" height="18" rx="2" fill="${mine?'#fef3c7':'#fff'}" stroke="#1d2433" stroke-width="1.6"/>`+
      txt(x+48,y-15,`R${sub(n.n)} = ${n.R} Ω`);
    if(mine)s+=txt(x+48,y+4,giv.k==='V'?`${giv.v} V`:`${giv.v} A`,'#b91c1c');
    return s;
  }
  if(n.t==='s'){let s='';for(const k of n.c){s+=draw(k,x,y,giv);x+=k.w;}return s;}
  let s='',top=y-n.up;const ys=[];
  for(const k of n.c){const yy=top+k.up;ys.push(yy);const x0=x+(n.w-k.w)/2;
    s+=line(x,yy,x0,yy)+draw(k,x0,yy,giv)+line(x0+k.w,yy,x+n.w,yy);top+=k.up+k.dn+GAP;}
  const a=Math.min(y,ys[0]),b=Math.max(y,ys[ys.length-1]);
  return s+line(x,a,x,b)+line(x+n.w,a,x+n.w,b)+dot(x,y)+dot(x+n.w,y);
}
function svg(root,giv){
  size(root);
  const w=root.w+60,x0=30,y=root.up+6,bot=y+root.dn+40,m=x0+root.w/2;
  const lab=giv.k==='E'?`${giv.v} V`:'ε = ?';
  return `<div style="overflow-x:auto;direction:ltr"><svg viewBox="0 0 ${w} ${bot+36}" style="display:block;width:100%;min-width:${Math.round(w*0.8)}px;max-width:${Math.round(w*1.25)}px;margin:6px auto;direction:ltr">`+
    draw(root,x0,y,giv)+
    line(x0,y,10,y)+line(10,y,10,bot)+line(10,bot,m-5,bot)+line(m+5,bot,w-10,bot)+line(w-10,bot,w-10,y)+line(w-10,y,x0+root.w,y)+
    line(m-5,bot-18,m-5,bot+18)+line(m+5,bot-9,m+5,bot+9)+
    txt(m-16,bot-8,'+')+txt(m+16,bot-8,'−')+txt(m,bot+32,lab,giv.k==='E'?'#b91c1c':null)+'</svg></div>';
}

/* ---------- решение ---------- */
const L={
 he:{red:'מפשטים את המעגל (מהחלק הפנימי החוצה)',ser:'טור',par:'מקביל',tot:'ההתנגדות השקולה של כל המעגל',start:'מתחילים מהנתון',
     up:'עולים שלב אחר שלב עד למקור',down:'חוזרים פנימה: בטור אותו זרם, במקביל אותו מתח',sameI:'טור, אותו זרם',sameV:'מקביל, אותו מתח',src:'מתח המקור',
     ans:'תשובה',h1:'קודם כל מוצאים אילו נגדים בטור ואילו במקביל, ומפשטים מבפנים החוצה.',h2:{E:'מוצאים את הזרם הכולל מהמקור, ואז חוזרים פנימה.',V:'מהמתח הנתון מוצאים את הזרם באותו נגד, ומשם עולים אל המקור.',I:'מהזרם הנתון מוצאים את המתח על אותו נגד, ומשם עולים אל המקור.'}},
 ru:{red:'Упрощаем схему (изнутри наружу)',ser:'последовательно',par:'параллельно',tot:'Эквивалентное сопротивление всей цепи',start:'Начинаем с известной величины',
     up:'Поднимаемся шаг за шагом к источнику',down:'Возвращаемся внутрь: последовательно — тот же ток, параллельно — то же напряжение',sameI:'последовательно, тот же ток',sameV:'параллельно, то же напряжение',src:'Напряжение источника',
     ans:'Ответ',h1:'Сначала найдите, какие резисторы соединены последовательно, а какие параллельно, и упрощайте изнутри наружу.',h2:{E:'Найдите общий ток через источник, затем возвращайтесь внутрь.',V:'По известному напряжению найдите ток этого резистора и от него поднимайтесь к источнику.',I:'По известному току найдите напряжение этого резистора и от него поднимайтесь к источнику.'}}
};
function solve(root,giv,t){
  const out=[];
  const reduce=n=>{if(n.t==='r')return;n.c.forEach(reduce);
    const how=n.t==='s'?n.c.map(k=>name(k,'R')).join(' + '):null;
    const f=n.t==='s'?`${name(n,'R')} = ${how} ${num(n.R)} Ω`
      :`1/${name(n,'R')} = ${n.c.map(k=>'1/'+name(k,'R')).join(' + ')}  ⇒  ${name(n,'R')} ${num(n.R)} Ω`;
    out.push(`${n.t==='s'?t.ser:t.par}: ${eq(f)}`);};
  reduce(root);
  let h=`<b>1. ${t.red}</b><br>${out.join('<br>')}<br>${t.tot}: ${eq(name(root,'R')+' '+num(root.R)+' Ω')}`;
  const known=new Set();
  const set=(n,I)=>{n.I=I;n.V=I*n.R;known.add(n);};
  const both=n=>`${eq(name(n,'I')+' '+num(n.I)+' A')} , ${eq(name(n,'V')+' '+num(n.V)+' V')}`;
  if(giv.k==='E'){
    set(root,giv.v/root.R);
    h+=`<br><b>2. ${t.start}</b><br>${eq(`I = ε/${name(root,'R')} ${num(root.I)} A`)}`;
  }else{
    let n=leaves(root).find(l=>l.n===giv.n);
    set(n,giv.k==='I'?giv.v:giv.v/n.R);
    h+=`<br><b>2. ${t.start}</b><br>${both(n)}<br><b>${t.up}</b>`;
    while(n.par){const p=n.par;
      if(p.t==='s'){set(p,n.I);h+=`<br>${name(p,'R')} (${t.sameI}): ${both(p)}`;}
      else{set(p,n.V/p.R);h+=`<br>${name(p,'R')} (${t.sameV}): ${both(p)}`;}
      n=p;}
    h+=`<br>${t.src}: ${eq('ε '+num(root.V)+' V')}`;
  }
  h+=`<br><b>3. ${t.down}</b>`;
  const down=n=>{if(n.t==='r')return;
    for(const k of n.c){if(!known.has(k)){set(k,n.t==='s'?n.I:n.V/k.R);h+=`<br>${name(k,'R')} (${n.t==='s'?t.sameI:t.sameV}): ${both(k)}`;}down(k);}};
  down(root);
  const ls=leaves(root).sort((a,b)=>a.n-b.n);
  h+=`<br><b>${t.ans}</b><div style="overflow-x:auto;direction:ltr"><table class="dt"><tr><th></th>${ls.map(l=>`<th>R${sub(l.n)}</th>`).join('')}</tr>`+
     `<tr><th>I (A)</th>${ls.map(l=>`<td>${+l.I.toFixed(2)}</td>`).join('')}</tr><tr><th>V (V)</th>${ls.map(l=>`<td>${+l.V.toFixed(2)}</td>`).join('')}</tr></table></div>`;
  return {sol:h,rows:ls.map(l=>({n:l.n,I:l.I,V:l.V}))};
}

/* ---------- задачи ---------- */
const TASKS=[
 {id:'cx1',lv:2,tree:()=>S(P(S(R(1,2),R(2,4)),R(3,3)),R(4,5),P(R(5,9),R(6,9),R(7,9))),giv:{k:'E',v:20}},
 {id:'cx2',lv:2,tree:()=>S(R(1,4),P(S(R(2,2),R(3,4)),R(4,3))),giv:{k:'V',n:2,v:2}},
 {id:'cx3',lv:2,tree:()=>S(P(R(1,6),R(2,3)),R(3,4),P(R(4,12),R(5,6))),giv:{k:'I',n:1,v:0.5}},
 {id:'cx7',lv:2,tree:()=>S(P(R(1,12),R(2,6),R(3,4)),R(4,4),P(R(5,3),R(6,6))),giv:{k:'E',v:24}},
 {id:'cx8',lv:2,tree:()=>S(R(1,1),P(S(R(2,3),R(3,3)),S(R(4,1),R(5,2)))),giv:{k:'I',n:2,v:1}},
 {id:'cx4',lv:3,tree:()=>S(P(S(R(1,2),P(R(2,6),R(3,12))),S(R(4,8),R(5,4))),R(6,2)),giv:{k:'I',n:3,v:0.5}},
 {id:'cx5',lv:3,tree:()=>S(R(1,3),P(R(2,12),S(R(3,2),P(R(4,6),R(5,3)))),P(R(6,10),R(7,15))),giv:{k:'E',v:36}},
 {id:'cx6',lv:3,tree:()=>S(R(1,4),P(S(R(2,3),P(S(R(3,2),R(4,4)),R(5,3)),R(6,1)),R(7,3))),giv:{k:'V',n:3,v:2}},
 {id:'cx9',lv:3,tree:()=>S(P(S(R(1,4),P(R(2,6),R(3,3))),S(P(R(4,8),R(5,8)),R(6,8))),R(7,2)),giv:{k:'V',n:2,v:4}},
 {id:'cx10',lv:3,tree:()=>S(P(R(1,10),S(R(2,4),P(R(3,10),R(4,15)))),R(5,5)),giv:{k:'I',n:4,v:0.4}},
 {id:'cx11',lv:3,tree:()=>S(R(1,6),P(R(2,20),R(3,30),S(R(4,4),P(R(5,12),R(6,24))))),giv:{k:'V',n:1,v:12}},
 {id:'cx12',lv:3,tree:()=>S(P(S(R(1,5),R(2,7)),R(3,6)),P(S(R(4,2),P(R(5,4),R(6,4))),R(7,12)),R(8,3)),giv:{k:'E',v:30}}
];
const Q={
 he:g=>'מקור המתח אידאלי. '+(g.k==='E'?`מתח המקור ${eq(g.v+' V')}.`:g.k==='V'?`המתח על הנגד ${eq('R'+sub(g.n))} הוא ${eq(g.v+' V')}.`:`הזרם דרך הנגד ${eq('R'+sub(g.n))} הוא ${eq(g.v+' A')}.`)+' <b>מצאו את הזרם והמתח בכל נגד.</b>',
 ru:g=>'Источник идеальный. '+(g.k==='E'?`Напряжение источника ${eq(g.v+' V')}.`:g.k==='V'?`Напряжение на резисторе ${eq('R'+sub(g.n))} равно ${eq(g.v+' V')}.`:`Ток через резистор ${eq('R'+sub(g.n))} равен ${eq(g.v+' A')}.`)+' <b>Найдите ток и напряжение на каждом резисторе.</b>'
};
window.CircuitTasks=lang=>TASKS.map(k=>{const t=L[lang],root=k.tree();prep(root,null);
  const pic=svg(root,k.giv),r=solve(root,k.giv,t);
  return {id:k.id,tp:'C',lv:k.lv,circ:r.rows,txt:Q[lang](k.giv)+pic,h:[t.h1,t.h2[k.giv.k]],s:r.sol};});
/* для конструктора решения */
window.Circuit={ids:TASKS.map(k=>k.id),load:(id,lang)=>{const k=TASKS.find(x=>x.id===id),root=k.tree();prep(root,null);
  return {id,lv:k.lv,giv:k.giv,root,leaves:leaves(root).sort((a,b)=>a.n-b.n),txt:Q[lang](k.giv),pic:svg(root,k.giv)};}};
window.CircuitInputs=(x,head)=>`<table class="dt"><tr><th>${head}</th><th>I (A)</th><th>V (V)</th></tr>`+
  x.circ.map(r=>`<tr><th>R${sub(r.n)}</th>${['I','V'].map(q=>`<td><input id="in_${x.id}_${q}${r.n}" inputmode="decimal" style="width:84px;padding:5px;direction:ltr;border:1px solid #cbd5e1;border-radius:8px;font:600 15px Rubik"></td>`).join('')}</tr>`).join('')+'</table>';
/* проверка всех клеток; можно писать и дробь, например 4/3 */
window.CircuitCheck=(x,parse)=>{let bad=0;
  for(const r of x.circ)for(const q of ['I','V']){const el=document.getElementById(`in_${x.id}_${q}${r.n}`),s=el.value.trim(),f=s.split('/');
    let v=f.length===2?parse(f[0])/parse(f[1]):parse(s);
    const ok=s!==''&&v!==null&&Math.abs(v-r[q])/r[q]<=0.03;
    el.style.background=ok?'#dcfce7':'#fee2e2';if(!ok)bad++;}
  return bad;};
})();
