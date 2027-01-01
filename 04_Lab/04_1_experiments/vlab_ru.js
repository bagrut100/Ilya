/* Общий код виртуальных опытов: сохранение, графики, вопросы, стрелки.
   Каждая страница определяет st (состояние), draw(keep) (рисование страницы) и TABS. */
'use strict';
const $=id=>document.getElementById(id);
/* B_E ← B с нижним индексом */
const subs=s=>s.replace(/B_([EI])/g,'B<sub>$1</sub>');
const E=s=>`<span class="eq">${subs(s)}</span>`;
const f=(x,n)=>{const s=x.toFixed(n);return /^-[0.]+$/.test(s)?s.slice(1):s.replace('-','−');};
let stKey='';
function loadState(key,def){stKey=key;try{const s=JSON.parse(localStorage.getItem(key));if(s&&typeof s==='object')return Object.assign(def,s);}catch(e){}return def;}
const save=()=>{try{localStorage.setItem(stKey,JSON.stringify(st));}catch(e){}};
function gauss(){return Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());}
function fit(p){const n=p.length,mx=p.reduce((s,q)=>s+q[0],0)/n,my=p.reduce((s,q)=>s+q[1],0)/n;
 const k=p.reduce((s,q)=>s+(q[0]-mx)*(q[1]-my),0)/p.reduce((s,q)=>s+(q[0]-mx)**2,0);return {k,b:my-k*mx};}
/* ===== График ===== */
function nice(max){const p=10**Math.floor(Math.log10(max/5));for(const s of [1,2,2.5,5,10])if(max/(s*p)<=6)return s*p;return 10*p;}
function dec(s){let n=0;while(n<6&&Math.abs(s*10**n-Math.round(s*10**n))>1e-6)n++;return n;}
function graph(p,o){
 const W=560,H=330,L=62,R=20,T=26,B=46,all=p.concat(...(o.more||[]).map(q=>q.p)),xm=o.xm||Math.max(...all.map(q=>q[0]))*1.12,ymx=Math.max(...all.map(q=>q[1]),0.0001)*1.15,fl=o.line?fit(p):null;
 const mb=o.line?Math.min(fl.b,...(o.more||[]).map(q=>fit(q.p).b)):0,y0=mb<-0.03*ymx?mb*1.3:0;
 const X=x=>L+x/xm*(W-L-R),Y=y=>T+(ymx-y)/(ymx-y0)*(H-T-B),sx=nice(xm),sy=nice(ymx-y0);
 let s=`<svg class="g" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.title}">`;
 for(let i=0;i*sx<=xm;i++)s+=`<line x1="${X(i*sx)}" x2="${X(i*sx)}" y1="${T}" y2="${H-B}" stroke="#e5e7eb"/><text x="${X(i*sx)}" y="${H-B+18}" text-anchor="middle">${(i*sx).toFixed(dec(sx))}</text>`;
 for(let i=Math.ceil(y0/sy);i*sy<=ymx;i++)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(i*sy)}" y2="${Y(i*sy)}" stroke="#e5e7eb"/><text x="${L-7}" y="${Y(i*sy)+4}" text-anchor="end">${f(i*sy,dec(sy))}</text>`;
 s+=`<line x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}" stroke="#0f172a" stroke-width="1.6"/><line x1="${L}" x2="${L}" y1="${T-8}" y2="${H-B}" stroke="#0f172a" stroke-width="1.6"/><polygon points="${W-R+2},${Y(0)} ${W-R-8},${Y(0)-4.5} ${W-R-8},${Y(0)+4.5}" fill="#0f172a"/><polygon points="${L},${T-8-2} ${L-4.5},${T-8+8} ${L+4.5},${T-8+8}" fill="#0f172a"/>`;
 s+=`<text class="ax" x="${W-R}" y="${H-8}" text-anchor="end">${o.xl}</text><text class="ax" x="${L+6}" y="${T-8}">${o.yl||'a (m/s²)'}</text>`;
 s+=`<clipPath id="gc"><rect x="${L}" y="${T-6}" width="${W-L-R}" height="${H-T-B+6}"/></clipPath><g clip-path="url(#gc)">`;
 if(o.line)s+=`<line x1="${X(0)}" y1="${Y(fl.b)}" x2="${X(xm)}" y2="${Y(fl.k*xm+fl.b)}" stroke="#dc2626" stroke-width="2.4"/>`;
 if(o.curve){let d='';for(let i=0;i<=60;i++){const x=p[0][0]+(p[p.length-1][0]-p[0][0])*i/60;d+=`${X(x)},${Y(o.curve(x))} `;}s+=`<polyline points="${d}" fill="none" stroke="#dc2626" stroke-width="2.4"/>`;}
 s+='</g>';
 (o.more||[]).forEach(q=>{const l=fit(q.p);if(o.line)s+=`<line x1="${X(0)}" y1="${Y(l.b)}" x2="${X(xm)}" y2="${Y(l.k*xm+l.b)}" stroke="${q.c}" stroke-width="2.4" clip-path="url(#gc)"/>`;q.p.forEach(z=>s+=`<circle cx="${X(z[0])}" cy="${Y(z[1])}" r="5" fill="${q.c}" stroke="#fff"/>`);});
 p.forEach(q=>s+=`<circle cx="${X(q[0])}" cy="${Y(q[1])}" r="5" fill="#1d4ed8" stroke="#fff"/>`);
 return s+'</svg>';
}
/* ===== Один вопрос с выбором ответа ===== */
function mc(id,q,opts,why){ // opts[0] Верно
 st.ord=st.ord||{};if(!st.ord[id]||st.ord[id].length!==opts.length){const a=opts.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}st.ord[id]=a;}
 const c=st.q[id];
 return `<div data-mc="${id}"><p style="margin:4px 0"><b>${subs(q)}</b></p>${st.ord[id].map(i=>`<button class="opt ${c!==undefined&&(i===0?'ok':i===c?'no':'')||''}" ${c!==undefined?'disabled':''} data-o="${i}">${subs(opts[i])}</button>`).join('')}${c!==undefined?`<div class="fb ${c===0?'ok':'no'}"><b>${c===0?'Верно.':'Неверно.'}</b> ${why}</div>`:''}</div>`;}
function bindMC(){document.querySelectorAll('[data-mc]').forEach(d=>d.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{st.q[d.dataset.mc]=+b.dataset.o;save();draw(true);}));}

/* ===== Числовой вопрос ===== */
function nq(id,q,unit){const v=st.comp[id];return `<div><p style="margin:4px 0"><b>${subs(q)}</b></p><div class="row"><input class="num" id="n_${id}" inputmode="decimal" value="${v?v.v:''}" aria-label="Ответ"><span class="eq">${unit}</span><button class="b" id="c_${id}">Проверить</button></div><div id="fb_${id}"></div></div>`;}
function bindNQ(id,val,tol,okT,noT){const b=$('c_'+id);if(!b)return;
 const run=first=>{const v=parseFloat($('n_'+id).value.replace(',','.'));if(isNaN(v)){if(!first)$('fb_'+id).innerHTML='<div class="fb no">Введите число.</div>';return;}
  const ok=Math.abs(v-val)/Math.abs(val)<=tol;st.comp[id]={v:$('n_'+id).value,ok};save();$('fb_'+id).innerHTML=`<div class="fb ${ok?'ok':'no'}">${ok?'<b>Верно.</b> '+okT:'<b>Пока нет.</b> '+noT}</div>`;};
 b.onclick=()=>run(false);$('n_'+id).onkeydown=e=>{if(e.key==='Enter')run(false);};if(st.comp[id])run(true);}

function arrow(c,x,y,dx,dy,col,t,tx,ty){const l=Math.hypot(dx,dy);if(l<3)return;const a=Math.atan2(dy,dx);c.strokeStyle=c.fillStyle=col;c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
 c.beginPath();c.moveTo(x+dx,y+dy);c.lineTo(x+dx-9*Math.cos(a-.45),y+dy-9*Math.sin(a-.45));c.lineTo(x+dx-9*Math.cos(a+.45),y+dy-9*Math.sin(a+.45));c.fill();c.font='700 15px Rubik';c.fillText(t,x+dx+(tx||0),y+dy+(ty||0));}

/* Строка вкладок */
function tabsBar(tabs){$('tabs').innerHTML=tabs.map(t=>`<button class="${t[0]===tab?'on':''}" data-t="${t[0]}">${t[1]}</button>`).join('');
 $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw();});}
/* Вкладка вопросов. QN = [идентификатор, вопрос, ответы (первый верный), объяснение] */
function questionsTab(QN){const n=QN.filter(q=>st.q[q[0]]===0).length;
 $('page').innerHTML=`<div class="card"><h2>Вопросы и выводы</h2>Ответьте на ${QN.length} вопросов. Такие вопросы задают и на устном экзамене. Верных: <b id="qok">${n} из ${QN.length}</b> <button class="b" id="again">Начать вопросы заново</button></div>`+QN.map((q,i)=>`<div class="card"><span class="note">Вопрос ${i+1}</span>${mc(q[0],q[1],q[2],q[3])}</div>`).join('');
 $('again').onclick=()=>{QN.forEach(q=>{delete st.q[q[0]];if(st.ord)delete st.ord[q[0]];});save();draw();};}
/* Сравнение: опыт и известное значение */
function errTable(name,exp,th,n,u,src){return `<table class="v"><tr><th></th><th>${name}</th></tr><tr><td>Из опыта</td><td>${E(f(exp,n)+' '+u)}</td></tr><tr><td>${src}</td><td>${E(f(th,n)+' '+u)}</td></tr><tr><td>Относительная погрешность</td><td>${E(f(Math.abs(exp-th)/th*100,1)+'%')}</td></tr></table>`;}
/* Кнопки отчёта */
function reportHead(){return `<div class="card np"><h2>Отчёт об опыте</h2>Отчёт строится из ваших измерений. <div class="row"><button class="b main" id="prn">🖨 Печать или сохранение в PDF</button><button class="b" id="wipe">Удалить все измерения</button><span id="wq"></span></div></div>`;}
function bindReport(reset){$('prn').onclick=()=>window.print();$('wipe').onclick=()=>{$('wq').innerHTML='Удалить всё? <button class="b" id="wy">Да, удалить</button>';$('wy').onclick=()=>{st=reset();save();draw();};};}
