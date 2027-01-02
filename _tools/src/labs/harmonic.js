const META={back:['← חזרה לתנועה הרמונית','← Назад к гармоническим колебаниям'],
 foot:['הנתונים נוצרים באקראי לפי נוסחאות התנודות, ומתווספת להם שגיאת מדידה. זמן המחזור נמדד כזמן של 10 תנודות חלקי 10.','Данные создаются случайным образом по формулам колебаний с добавленной погрешностью. Период измеряется как время 10 колебаний, делённое на 10.']};
const EXPS={
 pendulum:{
  name:HR('מטוטלת מתמטית: מדידת g','Математический маятник: измерение g'),
  story:HR('מטוטלת עם משקולת קטנה. משנים את אורך החוט L, ובכל פעם מודדים בשעון עצר את הזמן של 10 תנודות ומחלקים ב-10 כדי לקבל את זמן המחזור T. מטרה: למצוא את תאוצת הכובד g.',
   'Маятник с небольшим грузом. Меняют длину нити L и каждый раз измеряют секундомером время 10 колебаний, деля его на 10, чтобы получить период T. Цель: найти ускорение свободного падения g.'),
  formula:'T = 2π·√(L/g)',
  ctl:[{k:'d',l:['האורך נמדד עד לראש המשקולת (שיטתית)','Длина измерена до верха груза (систематическая)'],min:0,max:4,step:1,def:0,u:'cm'},
       {k:'amp',l:['זווית ההתחלה','Начальный угол'],min:5,max:40,step:5,def:5,u:'°'}],
  xs:n=>Array.from({length:n},(_,i)=>+(0.2+0.1*i).toFixed(1)),  // m
  xdp:2,
  hidden(){return{};},
  truth(){return{g};},
  meas(x,tr,s,z){const th=s.c.amp*PI/180;return 2*PI*Math.sqrt((x+s.c.d/100)/g)*(1+th*th/16)+0.01*s.noise*z;},
  sigma:s=>({v:fix(0.01*s.noise,2),u:'s'}),
  outl:0.12,dp:3,
  cols:{x:{s:'L',u:'m'},y:{s:'T',u:'s'}},
  pairs:[
   {id:'T_L',Y:'T',X:'L',lin:false},
   {id:'T2_L',Y:'T²',X:'L',lin:true,ku:'s²/m',q:[{n:'g',key:'g',u:'m/s²',f:k=>4*PI*PI/k,ex:k=>[{v:1/k,tag:'twopi'},{v:2*PI/k,tag:'twopi'},{v:k,tag:'meaning'}]}]},
   {id:'T_sL',Y:'T',X:'√L',lin:true,ku:'s/√m',q:[{n:'g',key:'g',u:'m/s²',f:k=>4*PI*PI/(k*k),ex:k=>[{v:4*PI*PI/k,tag:'square'},{v:2*PI/k,tag:'square'}]}]},
   {id:'T_iL',Y:'T',X:'1/L',lin:false}],
  colv:{L:['x',x=>x],T:['y',y=>y],'T²':['y',y=>y*y],'√L':['x',x=>Math.sqrt(x)],'1/L':['x',x=>1/x]},
  units:{L:'m',T:'s','T²':'s²','√L':'√m','1/L':'1/m'},
  tname:{g:'g'},
  after(tr,s){const a=[];if(s.c.d>0)a.push(HR(`האורך נמדד עד לראש המשקולת, ${s.c.d} cm פחות מהאורך האמיתי (עד מרכז המשקולת). הקו של T² כפונקציה של L לא עובר בראשית, אבל השיפוע, ולכן g, כמעט לא משתנה.`,`Длину измеряли до верха груза, на ${s.c.d} cm меньше настоящей (до центра груза). Прямая T²(L) не проходит через начало координат, но наклон, а значит и g, почти не меняется.`));
   if(s.c.amp>15)a.push(HR(`בזווית התחלה של ${s.c.amp}° הנוסחה T = 2π√(L/g) כבר לא מדויקת: זמן המחזור ארוך יותר, ולכן g יוצא קטן מדי. הנוסחה נכונה רק לזוויות קטנות.`,`При начальном угле ${s.c.amp}° формула T = 2π√(L/g) уже неточна: период больше, и g получается слишком маленьким. Формула верна только для малых углов.`));
   return a.length?a.join(' '):HR('נסו למדוד את האורך עד לראש המשקולת או להגדיל את זווית ההתחלה, ולראות איזו שגיאה משנה את g.','Попробуйте измерить длину до верха груза или увеличить начальный угол и посмотрите, какая ошибка меняет g.');},
  svg(s){const th=Math.min(s.c.amp,30)*PI/180,L=110,x=180+L*Math.sin(th),y=16+L*Math.cos(th);
   return `<svg class="app" viewBox="0 0 360 160"><rect x="110" y="8" width="140" height="8" fill="#94a3b8"/><line x1="180" y1="16" x2="180" y2="${16+L}" stroke="#94a3b8" stroke-dasharray="4 3"/>
   <line x1="180" y1="16" x2="${x}" y2="${y}" stroke="currentColor" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="10" fill="#2563eb"/><text x="${(180+x)/2-18}" y="${(16+y)/2}" font-size="15" fill="currentColor" font-style="italic">L</text>
   <rect x="262" y="40" width="80" height="40" rx="6" fill="#0f172a"/><text x="302" y="66" font-size="15" fill="#4ade80" text-anchor="middle">10T</text><text x="150" y="150" font-size="13" fill="currentColor">θ₀ = ${s.c.amp}°</text></svg>`;},
 },
 spring:{
  name:HR('קפיץ ומשקולות: זמן מחזור','Пружина и грузы: период'),
  story:HR('תולים על קפיץ אנכי משקולות שמסתן m, מוציאים משיווי משקל ומודדים את הזמן של 10 תנודות. מכאן זמן המחזור T. מטרה: למצוא את קבוע הקפיץ k.',
   'На вертикальную пружину подвешивают грузы массой m, выводят из равновесия и измеряют время 10 колебаний. Отсюда период T. Цель: найти жёсткость пружины k.'),
  formula:'T = 2π·√(m/k)',
  xs:n=>Array.from({length:n},(_,i)=>+(0.05+0.05*i).toFixed(2)),  // kg
  xdp:2,
  hidden(r){return{k:10+30*r(),ms:0.02+0.04*r()};},
  truth(h){return{k:h.k,ms:h.ms};},
  meas(x,tr,s,z){return 2*PI*Math.sqrt((x+tr.ms/3)/tr.k)+0.008*s.noise*z;},
  sigma:s=>({v:fix(0.008*s.noise,3),u:'s'}),
  outl:0.07,dp:3,
  cols:{x:{s:'m',u:'kg'},y:{s:'T',u:'s'}},
  pairs:[
   {id:'T_m',Y:'T',X:'m',lin:false},
   {id:'T2_m',Y:'T²',X:'m',lin:true,ku:'s²/kg',q:[{n:'k',key:'k',u:'N/m',f:k=>4*PI*PI/k,ex:k=>[{v:1/k,tag:'twopi'},{v:k,tag:'meaning'}]}]},
   {id:'T_sm',Y:'T',X:'√m',lin:false},
   {id:'T2_im',Y:'T²',X:'1/m',lin:false}],
  colv:{m:['x',x=>x],T:['y',y=>y],'T²':['y',y=>y*y],'√m':['x',x=>Math.sqrt(x)],'1/m':['x',x=>1/x]},
  units:{m:'kg',T:'s','T²':'s²','√m':'√kg','1/m':'1/kg'},
  tname:{k:HR('קבוע הקפיץ k','жёсткости пружины k')},
  after(tr){return HR(`הקו של T² כפונקציה של m לא עובר בראשית: גם הקפיץ עצמו מתנודד. החיתוך עם הציר האנכי מתאים לשליש ממסת הקפיץ, כאן בערך ${MS(fmt(1000*tr.ms,0)+' g')}. לכן T כפונקציה של √m אינו קו ישר.`,
   `Прямая T²(m) не проходит через начало координат: колеблется и сама пружина. Пересечение с вертикальной осью соответствует трети массы пружины, здесь примерно ${MS(fmt(1000*tr.ms,0)+' g')}. Поэтому T(√m) не прямая.`);},
  svg(){return `<svg class="app" viewBox="0 0 360 160"><rect x="120" y="8" width="120" height="8" fill="#94a3b8"/>
   <path d="M180 16 l0 8 l-12 6 l24 8 l-24 8 l24 8 l-24 8 l24 8 l-24 8 l12 6 l0 8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="160" y="100" width="40" height="30" fill="#64748b"/><text x="210" y="120" font-size="15" fill="currentColor" font-style="italic">m</text>
   <rect x="262" y="40" width="80" height="40" rx="6" fill="#0f172a"/><text x="302" y="66" font-size="15" fill="#4ade80" text-anchor="middle">10T</text></svg>`;},
 },
 hooke:{
  name:HR('חוק הוק: התארכות הקפיץ','Закон Гука: удлинение пружины'),
  story:HR('תולים על קפיץ משקולות שמסתן m, ובשיווי משקל מודדים בסרגל את ההתארכות Δx של הקפיץ. מטרה: למצוא את קבוע הקפיץ k.',
   'На пружину подвешивают грузы массой m и в равновесии измеряют линейкой удлинение пружины Δx. Цель: найти жёсткость пружины k.'),
  formula:'m·g = k·Δx',
  xs:n=>Array.from({length:n},(_,i)=>50+50*i),  // g
  hidden(r){return{k:10+30*r()};},
  truth(h){return{k:h.k};},
  meas(x,tr,s,z){return x/1000*g/tr.k*100+0.15*s.noise*z;},
  sigma:s=>({v:fix(0.15*s.noise,2),u:'cm'}),
  outl:1.5,dp:1,
  cols:{x:{s:'m',u:'g'},y:{s:'Δx',u:'cm'}},
  pairs:[
   {id:'F_x',Y:'F',X:'Δx',lin:true,ku:'N/cm',q:[{n:'k',key:'k',u:'N/m',f:k=>100*k,ex:k=>[{v:k,tag:'units'}]}]},
   {id:'x_m',Y:'Δx',X:'m',lin:true,ku:'cm/g',q:[{n:'k',key:'k',u:'N/m',f:k=>g/(10*k),ex:k=>[{v:1/k,tag:'meaning'},{v:g/k,tag:'units'},{v:100/k,tag:'gfactor'}]}]},
   {id:'x_im',Y:'Δx',X:'1/m',lin:false},
   {id:'x2_m',Y:'Δx²',X:'m',lin:false}],
  colv:{m:['x',x=>x],'Δx':['y',y=>y],F:['x',x=>x/1000*g],'1/m':['x',x=>1/x],'Δx²':['y',y=>y*y]},
  units:{m:'g','Δx':'cm',F:'N','1/m':'1/g','Δx²':'cm²'},
  tname:{k:HR('קבוע הקפיץ k','жёсткости пружины k')},
  after(){return HR('בניסוי הסטטי ובניסוי של זמן המחזור מקבלים את אותו k בשתי דרכים שונות. בגרף של Δx כפונקציה של m השיפוע הוא g/k, ולכן k = g/שיפוע (אחרי המרה ליחידות SI).',
   'В статическом опыте и в опыте с периодом одно и то же k получают двумя разными способами. На графике Δx(m) наклон равен g/k, поэтому k = g/наклон (после перевода в СИ).');},
  svg(){return `<svg class="app" viewBox="0 0 360 160"><rect x="120" y="8" width="120" height="8" fill="#94a3b8"/>
   <path d="M160 16 l0 8 l-10 6 l20 8 l-20 8 l20 8 l-20 8 l20 8 l-20 8 l10 6 l0 8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="144" y="100" width="32" height="26" fill="#64748b"/>
   <rect x="230" y="16" width="14" height="130" fill="#fef3c7" stroke="#92400e"/>${[0,1,2,3,4,5,6].map(i=>`<line x1="230" y1="${26+i*18}" x2="238" y2="${26+i*18}" stroke="#92400e"/>`).join('')}
   <line x1="180" y1="100" x2="228" y2="100" stroke="#dc2626" stroke-dasharray="3 3"/><text x="190" y="94" font-size="14" fill="#dc2626">Δx</text></svg>`;},
 },
};
