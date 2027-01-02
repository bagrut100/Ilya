/* Shared engine of the practice generators (*_practice_generator.html).
   A topic page loads this file, adds its templates with add(level,title,points,gen), then calls GEN_START([5 level names]).
   gen() returns {text, fig?, parts:[{q, f:[fld(name,unit,value)], sol}]}. */
'use strict';
/* ---------- helpers ---------- */
const G=10;
const R={int:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),pick:a=>a[Math.floor(Math.random()*a.length)]};
function fmt(x){if(!isFinite(x))return '?';if(Math.abs(x)<1e-9)return '0';
  const a=Math.abs(x);let s;
  if(a>=100)s=(Math.round(x*10)/10).toString();
  else if(a>=1)s=(Math.round(x*100)/100).toString();
  else s=Number(x.toPrecision(3)).toString();
  return s.replace('-','−');}
const m=s=>`<span class="m">${s}</span>`;
const P=x=>x<0?'('+fmt(x)+')':fmt(x);
const V=(n,sub)=>`<i>${n}</i>${sub!==undefined?'<sub>'+sub+'</sub>':''}`;
const deg=r=>r*180/Math.PI;
const TRIG={30:[0.5,0.866],37:[0.6,0.8],45:[0.707,0.707],53:[0.8,0.6],60:[0.866,0.5]};
const trigTxt=a=>m(`sin ${a}° = ${TRIG[a][0]}, cos ${a}° = ${TRIG[a][1]}`);
const fld=(name,unit,val,w)=>({name,unit,val,w}); // w: answers from a known wrong method [{v,tag}] (lib/mistakes.js)

/* ---------- SVG drawings ---------- */
const SV=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" width="${w}" xmlns="http://www.w3.org/2000/svg" font-family="Rubik,Arial" font-size="13" direction="ltr">${body}</svg>`;
const arrowDef=`<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#1b55c4"/></marker><marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#c2402f"/></marker></defs>`;
function car(x,y,col,lab){return `<g><rect x="${x-22}" y="${y-16}" width="44" height="16" rx="4" fill="${col}"/><rect x="${x-12}" y="${y-26}" width="24" height="11" rx="3" fill="${col}" opacity=".75"/><circle cx="${x-12}" cy="${y}" r="5" fill="#333"/><circle cx="${x+12}" cy="${y}" r="5" fill="#333"/>${lab?`<text x="${x}" y="${y-30}" text-anchor="middle" font-weight="700">${lab}</text>`:''}</g>`;}
function arrow(x1,y1,x2,y2,red,lab,lx,ly){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${red?'#c2402f':'#1b55c4'}" stroke-width="2.2" marker-end="url(#${red?'ahr':'ah'})"/>${lab?`<text x="${lx??(x1+x2)/2}" y="${ly??(y1+y2)/2-6}" text-anchor="middle" fill="${red?'#c2402f':'#1b55c4'}" font-weight="700">${lab}</text>`:''}`;}
function road(items,distLab){ // items: [{x,lab,col,v (+1 right / -1 left),vl}]
  let b=arrowDef+`<line x1="10" y1="92" x2="470" y2="92" stroke="#555" stroke-width="2"/>`;
  for(const it of items){b+=car(it.x,86,it.col,it.lab);if(it.v){const ay=it.lab?36:52;b+=arrow(it.x,ay,it.x+it.v*46,ay,false,it.vl,it.x+it.v*23,ay-6);}}
  if(distLab){const xs=items.map(i=>i.x);b+=`<line x1="${Math.min(...xs)}" y1="108" x2="${Math.max(...xs)}" y2="108" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="${(Math.min(...xs)+Math.max(...xs))/2}" y="124" text-anchor="middle">${distLab}</text>`;}
  return SV(480,130,b);}
function tower(o){ // o:{h:'label', v:'label', dir:'up'|'down'|null, ground:true}
  let b=arrowDef+`<line x1="10" y1="200" x2="330" y2="200" stroke="#555" stroke-width="2"/><rect x="40" y="40" width="80" height="160" fill="#cbd5e1" stroke="#64748b"/>`;
  for(let r=0;r<5;r++)for(let c=0;c<2;c++)b+=`<rect x="${55+c*30}" y="${55+r*28}" width="18" height="16" fill="#f8fafc"/>`;
  b+=`<circle cx="140" cy="32" r="8" fill="#ef4444"/>`;
  if(o.dir==='up')b+=arrow(140,22,140,-0+2,false,o.v,170,14);
  if(o.dir==='down')b+=arrow(140,44,140,84,false,o.v,172,70);
  b+=`<text x="200" y="130" font-weight="700">${o.h}</text><line x1="190" y1="40" x2="190" y2="200" stroke="#666" stroke-dasharray="4 3"/>`;
  return SV(340,210,b).replace('viewBox="0 0 340 210"','viewBox="0 -6 340 216"');}
function dropFig(hLab,vLab,up){
  let b=arrowDef+`<line x1="20" y1="200" x2="300" y2="200" stroke="#555" stroke-width="2"/><circle cx="120" cy="40" r="9" fill="#ef4444"/>`;
  if(vLab)b+=up?arrow(120,30,120,0,false,vLab,150,14):arrow(120,52,120,92,false,vLab,152,78);
  b+=`<line x1="80" y1="40" x2="80" y2="200" stroke="#666" stroke-dasharray="4 3"/><text x="72" y="124" text-anchor="end" font-weight="700">${hLab}</text>`;
  return SV(320,210,b).replace('viewBox="0 0 320 210"','viewBox="0 -6 320 216"');}
function projFig(o){ // horizontal or oblique; o:{H:lab or '', v:lab, ang:lab or null, D:lab or ''}
  const top=o.H?60:180;let b=arrowDef+`<line x1="10" y1="190" x2="470" y2="190" stroke="#555" stroke-width="2"/>`;
  if(o.H)b+=`<rect x="10" y="${top}" width="70" height="${190-top}" fill="#d6c7a1" stroke="#8b7a4f"/><line x1="92" y1="${top}" x2="92" y2="190" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="98" y="${(top+190)/2}" font-weight="700">${o.H}</text>`;
  const x0=o.H?80:40,y0=top;let path='';
  if(o.ang){path=o.H?`M${x0},${y0} Q${x0+150},${y0-110} 430,190`:`M${x0},${y0} Q${x0+170},${y0-210} 400,190`;b+=arrow(x0,y0,x0+50,y0-55,false,o.v,x0+70,y0-48)+`<path d="M${x0+28},${y0} A28,28 0 0 0 ${x0+20},${y0-20}" fill="none" stroke="#c2402f"/><text x="${x0+34}" y="${y0-6}" fill="#c2402f">${o.ang}</text>`;}
  else{path=`M${x0},${y0} Q${x0+240},${y0} 400,190`;b+=arrow(x0,y0-10,x0+60,y0-10,false,o.v,x0+30,y0-18);}
  b+=`<path d="${path}" fill="none" stroke="#ef4444" stroke-dasharray="5 4" stroke-width="2"/><circle cx="${x0}" cy="${y0}" r="7" fill="#ef4444"/>`;
  if(o.D)b+=`<line x1="${x0}" y1="204" x2="${o.ang&&!o.H?400:400}" y2="204" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="${(x0+400)/2}" y="220" text-anchor="middle" font-weight="700">${o.D}</text>`;
  return SV(480,226,b);}
function graph(o){ // o:{xmax,ymin,ymax,xstep,ystep,xl,yl,series:[{pts,col,lab}],marks:[[x,y]]}
  const W=440,H=260,L=50,Rr=20,T=16,B=36,pw=W-L-Rr,ph=H-T-B;
  const X=x=>L+x/o.xmax*pw,Y=y=>T+(o.ymax-y)/(o.ymax-o.ymin)*ph;
  let b='';
  for(let x=0;x<=o.xmax+1e-9;x+=o.xstep){b+=`<line x1="${X(x)}" y1="${T}" x2="${X(x)}" y2="${T+ph}" stroke="#e2e8f0"/><text x="${X(x)}" y="${Y(o.ymin<0?o.ymin:0)+16+(o.ymin<0?0:0)}" text-anchor="middle" font-size="12">${fmt(x)}</text>`;}
  for(let y=o.ymin;y<=o.ymax+1e-9;y+=o.ystep){b+=`<line x1="${L}" y1="${Y(y)}" x2="${L+pw}" y2="${Y(y)}" stroke="#e2e8f0"/><text x="${L-6}" y="${Y(y)+4}" text-anchor="end" font-size="12">${fmt(y)}</text>`;}
  b+=`<line x1="${L}" y1="${Y(0)}" x2="${L+pw+6}" y2="${Y(0)}" stroke="#334155" stroke-width="1.5"/><line x1="${L}" y1="${T-6}" x2="${L}" y2="${T+ph}" stroke="#334155" stroke-width="1.5"/><polygon points="${L+pw+8},${Y(0)} ${L+pw-2},${Y(0)-4.5} ${L+pw-2},${Y(0)+4.5}" fill="#334155"/><polygon points="${L},${T-10} ${L-4.5},${T} ${L+4.5},${T}" fill="#334155"/>`;
  b+=`<text x="${L+pw}" y="${Y(0)-6}" text-anchor="end" font-weight="700">${o.xl}</text><text x="${L+6}" y="${T+10}" font-weight="700">${o.yl}</text>`;
  for(const s of o.series){b+=`<polyline points="${s.pts.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${s.col||'#1b55c4'}" stroke-width="2.6"/>`;
    if(s.lab){const p=s.labStart?s.pts[0]:s.pts[s.pts.length-1];if(s.labStart){b+=`<text x="${X(p[0])+8}" y="${Y(p[1])+16}" fill="${s.col||'#1b55c4'}" font-weight="800">${s.lab}</text>`;continue;}b+=`<text x="${X(p[0])-4}" y="${Y(p[1])-8}" text-anchor="end" fill="${s.col||'#1b55c4'}" font-weight="800">${s.lab}</text>`;}}
  return SV(W,H,b);}
function curve(f,t0,t1,n=40){const a=[];for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n;a.push([t,f(t)]);}return a;}
const table=(head,rows)=>`<table class="dt"><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;


const T=[];
const add=(lvl,title,pts,gen)=>T.push({lvl,title,pts,gen});
/* ---------- UI ---------- */
function GEN_START(names){ // names: 5 level subtitles
const LEVELS=names.map((s,k)=>({n:k+1,h:'Уровень '+(k+1),s:s+' ('+(k*10+1)+'–'+(k*10+10)+')'})).concat([{n:0,h:'Все ('+T.length+')',s:'Все уровни'}]);
let level=+(new URLSearchParams(location.search).get('level'))||1;if(level<0||level>5)level=1;
const state=new Map(); // template index -> {data, solved:Set}
window.GEN_STATE=state;
function num(s){s=String(s).trim().replace(',','.').replace(/[−–]/g,'-').replace(/\s/g,'').replace(/[*·×]10\^/,'e');if(s==='')return NaN;return Number(s);}
function ok(x,v){const a=Math.abs(v);return Math.abs(x-v)<=(a>0&&a<0.05?0.025*a:Math.max(0.02*a,0.011));}
function build(i){const t=T[i];state.set(i,{d:t.gen(),solved:new Set()});}
function cardHTML(i,qn){const t=T[i],st=state.get(i),d=st.d;
 return `<div class="q" data-i="${i}"><div class="qh"><h2>Задача ${i+1}: ${t.title}</h2><span class="pts">${t.pts} баллов</span><button class="btn ghost sm" data-act="new">Новые числа</button></div>
 <div class="txt">${d.text}</div>${d.fig?`<div class="fig">${d.fig}</div>`:''}
 ${d.parts.map((p,j)=>`<div class="part" data-j="${j}"><div class="pq">${d.parts.length>1?`<b>${'абвгд'[j]}.</b> `:''}${p.q}</div>
  <div class="fields">${p.f.map((f,k)=>`<label class="f"><span class="m">${f.name} =</span><input inputmode="decimal" data-k="${k}"><span class="u">${f.unit}</span></label>`).join('')}
  <button class="btn sm" data-act="check">Проверить</button><button class="btn ghost sm" data-act="sol">Решение</button><span class="msg"></span></div>
  <div class="sol" hidden>${p.sol}</div></div>`).join('')}</div>`;}
function shown(){return T.map((t,i)=>i).filter(i=>level===0||T[i].lvl===level);}
function render(){
 document.getElementById('levels').innerHTML=LEVELS.map(l=>`<button class="lv ${l.n===level?'on':''}" data-l="${l.n}"><b>${l.h}</b><span>${l.s}</span></button>`).join('');
 const ids=shown();ids.forEach(i=>{if(!state.has(i))build(i);});
 document.getElementById('list').innerHTML=ids.map((i,qn)=>cardHTML(i,qn)).join('');score();}
function score(){const ids=shown();let tot=0,got=0,np=0,ns=0;
 ids.forEach(i=>{const t=T[i],st=state.get(i),n=st.d.parts.length;tot+=t.pts;np+=n;ns+=st.solved.size;got+=t.pts*st.solved.size/n;});
 document.getElementById('score').textContent=`Решено пунктов: ${ns} из ${np} • Баллы: ${Math.round(got)} / ${tot}`;}
document.getElementById('levels').addEventListener('click',e=>{const b=e.target.closest('.lv');if(!b)return;level=+b.dataset.l;render();});
document.getElementById('allnew').addEventListener('click',()=>{shown().forEach(build);render();});
document.getElementById('list').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const card=b.closest('.q'),i=+card.dataset.i,st=state.get(i);
 if(b.dataset.act==='new'){build(i);card.outerHTML=cardHTML(i);score();return;}
 const part=b.closest('.part'),j=+part.dataset.j,p=st.d.parts[j];
 if(b.dataset.act==='sol'){const s=part.querySelector('.sol');s.hidden=!s.hidden;b.textContent=s.hidden?'Решение':'Скрыть решение';return;}
 if(b.dataset.act==='check'){let all=true,tag=null;part.querySelectorAll('input').forEach(inp=>{const f=p.f[+inp.dataset.k],x=num(inp.value),good=!isNaN(x)&&ok(x,f.val);inp.classList.toggle('ok',good);inp.classList.toggle('no',!good);if(!good){all=false;const tg=window.Mist&&!isNaN(x)?Mist.diagnose(x,f.val,f.w):null;if(tg){Mist.record({task:T[i].title,tag:tg,given:x,correct:f.val,unit:f.unit});if(!tag)tag=tg;}}});
  const msg=part.querySelector('.msg');msg.className='msg '+(all?'ok':'no');msg.textContent=all?'Верно! Молодцы!':'Неточно, попробуйте ещё раз';let mn=part.querySelector('.mist-note');if(mn)mn.remove();if(!all&&tag)part.querySelector('.fields').insertAdjacentHTML('afterend',Mist.note(tag));
  if(all)st.solved.add(j);score();}});
document.getElementById('list').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.target.closest('.part').querySelector('[data-act="check"]').click();}});
render();
RACE_SETUP(num,ok);
WORKSHEET_SETUP(shown,()=>level);
}

/* ---------- printable worksheet: versions A/B with fresh numbers + answer key ---------- */
function WORKSHEET_SETUP(shownIds,levelNow){
const bar=document.querySelector('.bar');if(!bar)return;
const wb=document.createElement('button');wb.className='btn ghost';wb.id='wsGo';wb.textContent='🖨 Лист заданий для печати';
bar.insertBefore(wb,document.getElementById('score'));
wb.onclick=()=>{
 const ids=shownIds();const nDef=Math.min(6,ids.length);
 const n=parseInt(prompt(`Сколько задач в каждом варианте? (1–${ids.length}, из уровня, открытого сейчас)`,nDef),10);if(!n||n<1)return;
 const nv=parseInt(prompt('Сколько вариантов? (1 = только А, 2 = А и Б, 3 = А, Б, В)','2'),10)||2;
 const full=confirm('Добавить полные решения в лист ответов?\n(ОК = полные решения, Отмена = только окончательные ответы)');
 const pick=ids.slice().sort(()=>Math.random()-0.5).slice(0,Math.min(n,ids.length)).sort((a,b)=>a-b);
 const VN='АБВГД',PN='абвгд',title=(document.querySelector('h1')||{}).textContent||document.title;
 const vers=[];for(let v=0;v<Math.min(nv,5);v++)vers.push(pick.map(i=>({i,t:T[i],d:T[i].gen()})));
 const esc=s=>String(s).replace(/</g,'&lt;');
 let h='';
 vers.forEach((qs,v)=>{h+=`<section class="sheet"><div class="hd"><b>${esc(title)}</b><span>Вариант ${VN[v]}</span></div><div class="who">Имя: ____________________ &nbsp; Класс: ______ &nbsp; Дата: __________</div>`;
  qs.forEach((q,k)=>{h+=`<div class="ex"><h3>${k+1}. ${q.t.title} <small>(${q.t.pts} баллов)</small></h3><div class="txt">${q.d.text}</div>${q.d.fig?`<div class="fig">${q.d.fig}</div>`:''}`;
   q.d.parts.forEach((p,j)=>{h+=`<div class="pt">${q.d.parts.length>1?`<b>${PN[j]}.</b> `:''}${p.q}<div class="ans">${p.f.map(f=>`<span class="m">${f.name} =</span> ______________ <span class="m">${f.unit}</span>`).join(' &nbsp;&nbsp; ')}</div></div>`;});
   h+='</div>';});
  h+='</section>';});
 h+=`<section class="sheet key"><div class="hd"><b>Лист ответов</b><span>${esc(title)}</span></div>`;
 vers.forEach((qs,v)=>{h+=`<h2>Вариант ${VN[v]}</h2>`;qs.forEach((q,k)=>{h+=`<div class="ka"><b>${k+1}. ${q.t.title}</b>`;
   q.d.parts.forEach((p,j)=>{h+=`<div>${q.d.parts.length>1?PN[j]+'. ':''}${p.f.map(f=>`<span class="m">${f.name} = ${fmt(f.val)} ${f.unit}</span>`).join(' ; ')}</div>${full?`<div class="sol">${p.sol}</div>`:''}`;});
   h+='</div>';});});
 h+='</section>';
 const css=[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>`<link rel="stylesheet" href="${l.href}">`).join('');
 const w=window.open('','_blank');if(!w){alert('Браузер заблокировал новое окно. Разрешите всплывающие окна для этого сайта и попробуйте ещё раз.');return;}
 w.document.write(`<!DOCTYPE html><html lang="ru" dir="ltr"><head><meta charset="UTF-8"><title>Лист заданий – ${esc(title)}</title>${css}<style>
 body{background:#fff;font-family:Rubik,system-ui,Arial,sans-serif;max-width:820px;margin:0 auto;padding:14px;font-size:15px}.sheet{page-break-after:always;margin-bottom:30px}
 .hd{display:flex;justify-content:space-between;border-bottom:2px solid #1d2433;padding-bottom:6px;margin-bottom:8px;font-size:17px}
 .who{margin:6px 0 14px}.ex{border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;margin:10px 0;page-break-inside:avoid}
 .ex h3{margin:0 0 6px;font-size:16px}.pt{margin:8px 0}.ans{margin:10px 0 4px;line-height:2.2}
 .ka{margin:8px 0;padding:6px 0;border-bottom:1px solid #e2e8f0}.sol{font-size:13px}
 .noprint{position:sticky;top:0;background:#fff;padding:6px 0;text-align:center}
 @media print{.noprint{display:none}body{padding:0}}</style></head><body><div class="noprint"><button onclick="print()" style="font:700 16px Rubik,sans-serif;padding:8px 22px;border-radius:999px;border:0;background:#1d4ed8;color:#fff;cursor:pointer">🖨 Печать / сохранить в PDF</button></div>${h}</body></html>`);
 w.document.close();
};
}

/* ---------- race mode: 2 minutes of short one-step problems ---------- */
function RACE_SETUP(num,ok){
const DUR=120,KEY='genrace:'+location.pathname,maxL=Math.max(...T.map(t=>t.lvl));
const pool=[];T.forEach((t,i)=>{if(t.lvl>=maxL)return;try{const d=t.gen();if(d.parts[0].f.length===1)pool.push(i);}catch(e){}});
if(pool.length<5)return;
const best=()=>{try{return +(localStorage.getItem(KEY)||0);}catch(e){return 0;}};
const bar=document.querySelector('.bar');
const rb=document.createElement('button');rb.className='btn race-go';rb.id='raceGo';
const lab=()=>{rb.innerHTML='🏁 Гонка 2 минуты'+(best()?` <small>рекорд: ${best()}</small>`:'');};lab();
bar.insertBefore(rb,document.getElementById('score'));
const box=document.createElement('div');box.id='race';box.className='race';box.hidden=true;document.body.appendChild(box);
let left,timer,sc,good,streak,cnt,cur,mist,last=-1,busy=false;
function pick(){const cap=Math.min(maxL-1,1+Math.floor(cnt/4));let c=pool.filter(i=>T[i].lvl<=cap&&i!==last);if(!c.length)c=pool.filter(i=>i!==last);const i=R.pick(c);last=i;return i;}
function hud(){box.querySelector('#rT').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');box.querySelector('#rS').textContent=sc;box.querySelector('#rG').textContent=good;
 const st=box.querySelector('#rK');st.textContent=streak;st.parentNode.classList.toggle('hot',streak>=3);}
function next(){const i=pick(),d=T[i].gen(),p=d.parts[0],f=p.f[0];cur={i,d,p,f};cnt++;
 box.querySelector('#rQ').innerHTML=`<div class="rtitle">${T[i].title}</div><div class="txt">${d.text}</div>${d.fig?`<div class="fig">${d.fig}</div>`:''}<div class="pq">${p.q}</div>
 <div class="fields"><label class="f"><span class="m">${f.name} =</span><input id="rIn" inputmode="decimal" autocomplete="off"><span class="u">${f.unit}</span></label>
 <button class="btn" id="rOk">✓</button><button class="btn ghost" id="rSkip">Пропустить</button></div>`;
 const inp=box.querySelector('#rIn');inp.focus();busy=false;}
function flash(t,cls){const fb=box.querySelector('#rF');fb.className='rfb '+cls;fb.innerHTML=t;fb.hidden=false;clearTimeout(fb._t);fb._t=setTimeout(()=>fb.hidden=true,1400);}
function answer(skip){if(busy||!cur)return;const x=skip?NaN:num(box.querySelector('#rIn').value);
 if(!skip&&isNaN(x)){box.querySelector('#rIn').focus();return;}busy=true;
 if(!skip&&ok(x,cur.f.val)){streak++;good++;const b=streak===3?50:streak===5?100:streak===10?200:0;sc+=100+b;flash('Верно! +100'+(b?` <b>бонус за серию +${b}</b>`:''),'ok');}
 else{streak=0;if(!skip&&window.Mist){const tg=Mist.diagnose(x,cur.f.val,cur.f.w);if(tg)Mist.record({page:'race',task:T[cur.i].title,tag:tg,given:x,correct:cur.f.val,unit:cur.f.unit});}mist.push({c:cur,x:skip?'пропуск':box.querySelector('#rIn').value});flash(`${skip?'Пропущено.':'Неверно.'} Ответ: <span class="m">${fmt(cur.f.val)} ${cur.f.unit}</span>`,'no');}
 hud();setTimeout(next,skip?300:(box.querySelector('#rF').classList.contains('ok')?350:1300));}
function start(){left=DUR;sc=0;good=0;streak=0;cnt=0;mist=[];last=-1;
 box.innerHTML=`<div class="rin"><div class="rhud"><div><small>Время</small><b id="rT"></b></div><div><small>Очки</small><b id="rS"></b></div><div><small>Верных</small><b id="rG"></b></div><div class="rk"><small>Серия</small><b id="rK"></b></div>
 <button class="btn ghost sm" id="rStop">Закончить</button></div><div class="rbest">Ваш рекорд: ${best()}</div><div id="rF" class="rfb" hidden></div><div id="rQ" class="q"></div></div>`;
 box.hidden=false;document.body.classList.add('racing');hud();next();
 box.querySelector('#rStop').onclick=end;
 timer=setInterval(()=>{left--;hud();if(left<=0)end();},1000);}
function end(){clearInterval(timer);const rec=sc>best();if(rec){try{localStorage.setItem(KEY,String(sc));}catch(e){}}
 box.innerHTML=`<div class="rin"><div class="q rend"><h2>🏁 Гонка окончена</h2>
 <div class="rbig">${sc} <small>очков</small></div><div>Верно: ${good} из ${cnt}${rec&&sc>0?' • <b class="rnew">Новый рекорд!</b>':' • Ваш рекорд: '+best()}</div>
 <div class="rbtns"><button class="btn" id="rAgain">Новая гонка</button><button class="btn ghost" id="rBack">Назад к тренировке</button></div></div>
 ${mist.length?`<h3 class="rmh">Ваши ошибки (${mist.length})</h3>`+mist.map(o=>`<div class="q"><div class="rtitle">${T[o.c.i].title}</div><div class="txt">${o.c.d.text}</div>${o.c.d.fig?`<div class="fig">${o.c.d.fig}</div>`:''}<div class="pq">${o.c.p.q}</div>
 <div>Ваш ответ: <span class="m">${o.x||'—'}</span> • Правильный ответ: <span class="m">${fmt(o.c.f.val)} ${o.c.f.unit}</span></div><div class="sol">${o.c.p.sol}</div></div>`).join(''):''}</div>`;
 box.querySelector('#rAgain').onclick=start;box.querySelector('#rBack').onclick=()=>{box.hidden=true;document.body.classList.remove('racing');lab();};cur=null;window.scrollTo(0,0);}
rb.onclick=start;
function intro(){box.innerHTML=`<div class="rin"><div class="q rend"><h2>🏁 Гонка 2 минуты: ${document.title.replace('Генератор задач: ','')}</h2>
 <p>Короткие задачи в одно действие. Каждый верный ответ — <b>100 очков</b>. Бонус за серию: 3 подряд <b>+50</b>, 5 подряд <b>+100</b>, 10 подряд <b>+200</b>. Ошибка или пропуск обнуляют серию.</p>
 <p>Ваш рекорд на этом устройстве: <b>${best()}</b></p>
 <div class="rbtns"><button class="btn" id="rAgain">Начать гонку</button><button class="btn ghost" id="rBack">Тренировка без времени</button></div></div></div>`;
 box.hidden=false;document.body.classList.add('racing');
 box.querySelector('#rAgain').onclick=start;box.querySelector('#rBack').onclick=()=>{box.hidden=true;document.body.classList.remove('racing');lab();};}
if(new URLSearchParams(location.search).get('race'))intro();
box.addEventListener('click',e=>{if(e.target.id==='rOk')answer(false);else if(e.target.id==='rSkip')answer(true);});
box.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rIn')answer(false);});
window.GEN_RACE={pool,start,end,get cur(){return cur;}};
}

/* ---------- mechanics drawings ---------- */
function box(x,y,w,h,lab,col){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col||'#93c5fd'}" stroke="#1e3a8a" rx="3"/>${lab?`<text x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle" font-weight="700">${lab}</text>`:''}`;}
function floorFig(o){ // o:{m:'label', F:'label'|null, ang:deg|null (pull above horizontal), f:true (friction arrow), v:'label'}
  let b=arrowDef+`<line x1="20" y1="150" x2="460" y2="150" stroke="#555" stroke-width="2"/>`;
  for(let x=24;x<460;x+=14)b+=`<line x1="${x}" y1="150" x2="${x-8}" y2="160" stroke="#999"/>`;
  b+=box(190,100,90,50,o.m);
  if(o.F){const a=(o.ang||0)*Math.PI/180,x0=280,y0=125;b+=arrow(x0,y0,x0+80*Math.cos(a),y0-80*Math.sin(a),false,o.F,x0+92*Math.cos(a)+10,y0-80*Math.sin(a)-6);if(o.ang)b+=`<line x1="${x0}" y1="${y0}" x2="${x0+60}" y2="${y0}" stroke="#999" stroke-dasharray="3 3"/><text x="${x0+44}" y="${y0-4}" fill="#c2402f" font-size="12">${o.ang}°</text>`;}
  if(o.f)b+=arrow(190,140,130,140,true,'f',150,132);
  if(o.v)b+=arrow(205,86,265,86,false,o.v);
  return SV(480,170,b);}
function inclineFig(o){ // o:{ang:deg, m:'label', F:'label' (up the slope)|null, h:'label'|null, L:'label'|null}
  const a=o.ang*Math.PI/180,x0=40,y0=200,len=Math.min(o.hang?330:380,(o.hang?160:180)/Math.sin(a)),x1=x0+len*Math.cos(a),y1=y0-len*Math.sin(a);
  let b=arrowDef+`<polygon points="${x0},${y0} ${x1},${y0} ${x1},${y1}" fill="#e2e8f0" stroke="#475569"/><path d="M${x0+46},${y0} A46,46 0 0 0 ${x0+46*Math.cos(a)},${y0-46*Math.sin(a)}" fill="none" stroke="#c2402f"/><text x="${x0+54}" y="${y0-8}" fill="#c2402f">${o.ang}°</text>`;
  const s=0.55,cx=x0+len*s*Math.cos(a),cy=y0-len*s*Math.sin(a),deg_=-o.ang;
  b+=`<g transform="translate(${cx},${cy}) rotate(${deg_})">${box(-30,-36,60,36,o.m)}</g>`;
  if(o.F){const ex=cx+30*Math.cos(a)+70*Math.cos(a),ey=cy-30*Math.sin(a)-70*Math.sin(a)-18;b+=arrow(cx+30*Math.cos(a),cy-30*Math.sin(a)-18,ex,ey,false,o.F,ex+14,ey);}
  if(o.h)b+=`<line x1="${x1+16}" y1="${y0}" x2="${x1+16}" y2="${y1}" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="${x1+22}" y="${(y0+y1)/2}">${o.h}</text>`;
  if(o.L)b+=`<text x="${x0+len*0.25*Math.cos(a)-34}" y="${y0-len*0.25*Math.sin(a)-10}" font-weight="700">${o.L}</text>`;
  if(o.hang){b+=`<line x1="${cx+30*Math.cos(a)-18*Math.sin(a)}" y1="${cy-30*Math.sin(a)-18*Math.cos(a)}" x2="${x1-4}" y2="${y1-14}" stroke="#333" stroke-width="1.6"/><circle cx="${x1+6}" cy="${y1-6}" r="11" fill="#fff" stroke="#333" stroke-width="2"/><line x1="${x1+17}" y1="${y1-6}" x2="${x1+17}" y2="${y1+60}" stroke="#333" stroke-width="1.6"/>`+box(x1-5,y1+60,44,36,o.hang,'#fca5a5');}
  return SV(480,215,b).replace('viewBox="0 0 480 215"','viewBox="0 -10 480 225"');}
function pulleyTable(o){ // o:{m1,m2 labels}
  let b=arrowDef+`<rect x="20" y="80" width="300" height="12" fill="#cbd5e1" stroke="#64748b"/><rect x="30" y="92" width="10" height="110" fill="#cbd5e1"/><rect x="300" y="92" width="10" height="110" fill="#cbd5e1"/>`;
  b+=box(120,40,80,40,o.m1)+`<line x1="200" y1="58" x2="330" y2="58" stroke="#333" stroke-width="1.6"/><circle cx="332" cy="74" r="16" fill="#fff" stroke="#333" stroke-width="2"/><line x1="320" y1="86" x2="320" y2="86" /><line x1="348" y1="74" x2="348" y2="140" stroke="#333" stroke-width="1.6"/>`+box(326,140,44,40,o.m2);
  return SV(400,210,b);}
function atwoodFig(o){
  let b=`<line x1="120" y1="10" x2="280" y2="10" stroke="#555" stroke-width="3"/><line x1="200" y1="10" x2="200" y2="40" stroke="#555" stroke-width="2"/><circle cx="200" cy="58" r="22" fill="#fff" stroke="#333" stroke-width="2"/><line x1="178" y1="58" x2="178" y2="${o.y1||130}" stroke="#333" stroke-width="1.6"/><line x1="222" y1="58" x2="222" y2="${o.y2||100}" stroke="#333" stroke-width="1.6"/>`;
  b+=box(154,o.y1||130,48,40,o.m1)+box(198,o.y2||100,48,40,o.m2,'#fca5a5');
  return SV(400,200,b);}
function hangFig(o){ // two strings from ceiling at angles from the vertical
  let b=`<line x1="40" y1="20" x2="360" y2="20" stroke="#555" stroke-width="3"/>`;for(let x=46;x<360;x+=14)b+=`<line x1="${x}" y1="20" x2="${x-8}" y2="10" stroke="#999"/>`;
  const px=200,py=130;b+=`<line x1="${px}" y1="${py}" x2="${px-Math.tan(o.a1*Math.PI/180)*110}" y2="20" stroke="#333" stroke-width="2"/><line x1="${px}" y1="${py}" x2="${px+Math.tan(o.a2*Math.PI/180)*110}" y2="20" stroke="#333" stroke-width="2"/>`;
  b+=`<line x1="${px}" y1="20" x2="${px}" y2="${py}" stroke="#999" stroke-dasharray="3 3"/><text x="${px-30}" y="70" fill="#c2402f" font-size="12">${o.a1}°</text><text x="${px+12}" y="70" fill="#c2402f" font-size="12">${o.a2}°</text>`;
  b+=`<line x1="${px}" y1="${py}" x2="${px}" y2="${py+20}" stroke="#333" stroke-width="2"/>`+box(px-26,py+20,52,40,o.m);
  return SV(400,200,b);}
function elevatorFig(o){ // o:{a:'label' dir up/down, m}
  let b=arrowDef+`<rect x="120" y="10" width="160" height="190" fill="#f1f5f9" stroke="#475569" stroke-width="2"/><line x1="200" y1="0" x2="200" y2="10" stroke="#333" stroke-width="2"/>`;
  b+=`<rect x="170" y="176" width="60" height="14" fill="#334155"/><text x="200" y="187" text-anchor="middle" fill="#fff" font-size="10">весы</text><circle cx="200" cy="80" r="14" fill="#fcd34d"/><rect x="186" y="96" width="28" height="50" rx="6" fill="#60a5fa"/><line x1="192" y1="146" x2="190" y2="176" stroke="#1e3a8a" stroke-width="5"/><line x1="208" y1="146" x2="210" y2="176" stroke="#1e3a8a" stroke-width="5"/>`;
  if(o.a)b+=o.up?arrow(320,140,320,70,false,o.a,350,100):arrow(320,70,320,140,false,o.a,350,100);
  return SV(400,205,b);}
function springFig(o){ // horizontal spring with block
  let b=arrowDef+`<line x1="20" y1="150" x2="460" y2="150" stroke="#555" stroke-width="2"/><rect x="20" y="70" width="14" height="80" fill="#94a3b8"/>`;
  let p='M34,120';const n=12,x1=34,x2=o.len||220;for(let i=1;i<=n;i++){p+=` L${x1+(x2-x1)*(i-0.5)/n},${i%2?104:136}`;}p+=` L${x2},120`;
  b+=`<path d="${p}" fill="none" stroke="#334155" stroke-width="2"/>`+box(x2,100,70,50,o.m);
  if(o.v)b+=arrow(x2+80,90,x2+140,90,false,o.v);
  return SV(480,165,b);}
function collideFig(o){ // two carts with velocities; o:{m1,m2,v1,v2 labels, d2:+1/-1/0}
  let b=arrowDef+`<line x1="20" y1="150" x2="460" y2="150" stroke="#555" stroke-width="2"/>`;
  b+=box(100,104,80,40,o.m1)+`<circle cx="118" cy="146" r="6" fill="#333"/><circle cx="162" cy="146" r="6" fill="#333"/>`+box(290,104,80,40,o.m2,'#fca5a5')+`<circle cx="308" cy="146" r="6" fill="#333"/><circle cx="352" cy="146" r="6" fill="#333"/>`;
  if(o.v1)b+=arrow(110,88,170,88,false,o.v1);
  if(o.v2)b+=o.d2<0?arrow(360,88,300,88,true,o.v2):arrow(300,88,360,88,true,o.v2);
  return SV(480,165,b);}
function circleFig(o){ // horizontal circle top view: o:{r:'label', v:'label', c:'label center'}
  let b=arrowDef+`<circle cx="200" cy="110" r="80" fill="none" stroke="#94a3b8" stroke-dasharray="5 4"/><circle cx="200" cy="110" r="4" fill="#333"/><line x1="200" y1="110" x2="280" y2="110" stroke="#333" stroke-width="1.6"/><text x="235" y="104">${o.r||'r'}</text><circle cx="280" cy="110" r="10" fill="#ef4444"/>`;
  b+=arrow(280,104,280,40,false,o.v||'v',302,60);
  return SV(400,210,b);}
function conicalFig(o){ // o:{ang, L:'label'}
  const a=o.ang*Math.PI/180,L=150,px=200,py=20,bx=px+L*Math.sin(a),by=py+L*Math.cos(a);
  let b=arrowDef+`<line x1="150" y1="${py}" x2="250" y2="${py}" stroke="#555" stroke-width="3"/><line x1="${px}" y1="${py}" x2="${px}" y2="${by+20}" stroke="#999" stroke-dasharray="4 3"/><ellipse cx="${px}" cy="${by}" rx="${L*Math.sin(a)}" ry="18" fill="none" stroke="#94a3b8" stroke-dasharray="5 4"/>`;
  b+=`<line x1="${px}" y1="${py}" x2="${bx}" y2="${by}" stroke="#333" stroke-width="2"/><circle cx="${bx}" cy="${by}" r="10" fill="#ef4444"/><text x="${px+8}" y="${py+40}" fill="#c2402f" font-size="12">${o.ang}°</text>`;
  if(o.L)b+=`<text x="${(px+bx)/2+8}" y="${(py+by)/2}" font-weight="700">${o.L}</text>`;
  return SV(400,by+40,b);}
function loopFig(o){ // vertical circle; o:{r:'label', top:true/false mark, h:'label' ramp height}
  let b=arrowDef+`<line x1="10" y1="200" x2="470" y2="200" stroke="#555" stroke-width="2"/><circle cx="330" cy="130" r="70" fill="none" stroke="#475569" stroke-width="3"/><line x1="330" y1="130" x2="330" y2="60" stroke="#999" stroke-dasharray="3 3"/><text x="336" y="100">${o.r||'R'}</text>`;
  if(o.h){b+=`<path d="M30,40 Q60,200 330,200" fill="none" stroke="#475569" stroke-width="3"/><circle cx="34" cy="46" r="9" fill="#ef4444"/><line x1="20" y1="46" x2="20" y2="200" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="24" y="130" font-weight="700">${o.h}</text>`;}
  if(o.ball==='top')b+=`<circle cx="330" cy="60" r="9" fill="#ef4444"/>`;
  if(o.ball==='bottom')b+=`<circle cx="330" cy="200" r="9" fill="#ef4444"/>`;
  return SV(480,215,b).replace('viewBox="0 0 480 215"','viewBox="0 20 480 195"');}
function hillFig(o){ // car on convex (hill) or concave (dip) road
  let b=arrowDef;const path=o.dip?'M20,60 Q240,260 460,60':'M20,190 Q240,-10 460,190';
  b+=`<path d="${path}" fill="none" stroke="#475569" stroke-width="3"/>`;
  const y=o.dip?160:90;b+=car(240,y-1,'#2563eb')+arrow(220,y-40,280,y-40,false,o.v||'v');
  return SV(480,200,b);}
function bankFig(o){ // banked road cross-section, angle
  const a=o.ang*Math.PI/180,x0=60,y0=180,L=300,x1=x0+L*Math.cos(a),y1=y0-L*Math.sin(a);
  let b=`<polygon points="${x0},${y0} ${x1},${y0} ${x1},${y1}" fill="#e2e8f0" stroke="#475569"/><path d="M${x0+46},${y0} A46,46 0 0 0 ${x0+46*Math.cos(a)},${y0-46*Math.sin(a)}" fill="none" stroke="#c2402f"/><text x="${x0+54}" y="${y0-8}" fill="#c2402f">${o.ang}°</text>`;
  const cx=x0+L*0.55*Math.cos(a),cy=y0-L*0.55*Math.sin(a);b+=`<g transform="translate(${cx},${cy}) rotate(${-o.ang})"><rect x="-30" y="-26" width="60" height="22" rx="5" fill="#2563eb"/><circle cx="-16" cy="-3" r="6" fill="#333"/><circle cx="16" cy="-3" r="6" fill="#333"/></g>`;
  b+=`<text x="${x0-40}" y="${y0-30}" font-size="12">← центр вращения</text>`;
  return SV(420,200,b).replace('viewBox="0 0 420 200"','viewBox="0 -10 420 210"');}
function pendFig(o){ // pendulum released from angle o.ang (or 90)
  const a=o.ang*Math.PI/180,L=140,px=200,py=20;
  let b=`<line x1="150" y1="${py}" x2="250" y2="${py}" stroke="#555" stroke-width="3"/><line x1="${px}" y1="${py}" x2="${px}" y2="${py+L}" stroke="#999" stroke-dasharray="4 3"/><circle cx="${px}" cy="${py+L}" r="8" fill="#fca5a5"/>`;
  b+=`<line x1="${px}" y1="${py}" x2="${px+L*Math.sin(a)}" y2="${py+L*Math.cos(a)}" stroke="#333" stroke-width="2"/><circle cx="${px+L*Math.sin(a)}" cy="${py+L*Math.cos(a)}" r="10" fill="#ef4444"/><text x="${px+12}" y="${py+40}" fill="#c2402f" font-size="12">${o.ang}°</text>`;
  if(o.L)b+=`<text x="${px+L*Math.sin(a)/2+10}" y="${py+L*Math.cos(a)/2}" font-weight="700">${o.L}</text>`;
  return SV(400,py+L+20,b);}
function trackFig(o){ // curved ramp from height to floor; o:{h:'label', rough:'label' or null, spring:true, h2:'label' second hill}
  let b=arrowDef+`<path d="M30,40 Q60,190 200,190 L460,190" fill="none" stroke="#475569" stroke-width="3"/><circle cx="34" cy="44" r="9" fill="#ef4444"/>`;
  b+=`<line x1="16" y1="44" x2="16" y2="190" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="20" y="120" font-weight="700">${o.h}</text>`;
  if(o.rough)b+=`<rect x="220" y="186" width="120" height="8" fill="#a16207" opacity=".6"/><text x="280" y="210" text-anchor="middle" font-size="12">${o.rough}</text>`;
  if(o.spring){let p='M380,178';for(let i=1;i<=10;i++)p+=` L${380+70*(i-0.5)/10},${i%2?168:188}`;b+=`<path d="${p} L450,178" fill="none" stroke="#334155" stroke-width="2"/><rect x="450" y="150" width="12" height="40" fill="#94a3b8"/>`;}
  if(o.h2)b+=`<path d="M300,190 Q400,190 440,110" fill="none" stroke="#475569" stroke-width="3"/><line x1="452" y1="110" x2="452" y2="190" stroke="#666" marker-start="url(#ah)" marker-end="url(#ah)"/><text x="400" y="150" font-weight="700">${o.h2}</text>`;
  return SV(480,215,b).replace('viewBox="0 0 480 215"','viewBox="0 20 480 200"');}
function hangSpringFig(o){ // spring hanging from ceiling with block; o:{m,d}
  let b=arrowDef+`<line x1="120" y1="20" x2="280" y2="20" stroke="#555" stroke-width="3"/>`;for(let x=126;x<280;x+=14)b+=`<line x1="${x}" y1="20" x2="${x-8}" y2="10" stroke="#999"/>`;
  let p='M200,20 L200,34';for(let i=1;i<=10;i++)p+=` L${i%2?186:214},${34+90*(i-0.5)/10}`;b+=`<path d="${p} L200,124 L200,134" fill="none" stroke="#334155" stroke-width="2"/>`+box(175,134,50,40,o.m);
  if(o.d)b+=`<text x="232" y="90">${o.d}</text>`;
  return SV(400,190,b);}
function vspringFig(o){ // vertical spring with ball on top / bungee
  let b=`<line x1="120" y1="200" x2="280" y2="200" stroke="#555" stroke-width="2"/>`;let p='M200,200';for(let i=1;i<=10;i++)p+=` L${i%2?186:214},${200-80*(i-0.5)/10}`;b+=`<path d="${p} L200,120" fill="none" stroke="#334155" stroke-width="2"/><rect x="180" y="112" width="40" height="8" fill="#64748b"/><circle cx="200" cy="100" r="12" fill="#ef4444"/>`;
  if(o.x)b+=`<text x="230" y="170">${o.x}</text>`;
  return SV(400,210,b);}
function ballisticFig(o){ // bullet toward a hanging block
  let b=arrowDef+`<line x1="220" y1="10" x2="340" y2="10" stroke="#555" stroke-width="3"/><line x1="260" y1="10" x2="260" y2="120" stroke="#333" stroke-width="1.6"/><line x1="300" y1="10" x2="300" y2="120" stroke="#333" stroke-width="1.6"/>`+box(245,120,70,44,o.M||'M','#d6c7a1');
  b+=`<rect x="80" y="138" width="18" height="6" rx="3" fill="#334155"/>`+arrow(104,130,170,130,false,o.v||'v');
  if(o.h)b+=`<line x1="345" y1="120" x2="345" y2="164" stroke="#666" stroke-dasharray="3 3"/><text x="352" y="146">${o.h}</text>`;
  return SV(400,175,b);}
function wallFig(o){ // ball hitting a wall at an angle
  let b=arrowDef+`<rect x="330" y="10" width="16" height="190" fill="#94a3b8"/><line x1="330" y1="105" x2="200" y2="105" stroke="#999" stroke-dasharray="4 3"/>`;
  const a=(o.ang||0)*Math.PI/180;
  if(!o.ang)b+=arrow(180,92,326,92,false,'v',250,84)+arrow(326,120,180,120,true,"v'",250,138);
  else b+=arrow(330-150*Math.cos(a),105-150*Math.sin(a),326,105,false,'v',330-90*Math.cos(a),105-90*Math.sin(a)-8)+arrow(326,105,330-150*Math.cos(a),105+150*Math.sin(a),true,"v'",330-90*Math.cos(a),105+90*Math.sin(a)+18);
  if(o.ang)b+=`<text x="290" y="96" fill="#c2402f" font-size="12">${o.ang}°</text>`;
  return SV(400,210,b);}
