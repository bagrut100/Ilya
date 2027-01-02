const META={back:['← חזרה לתנועה מעגלית','← Назад к движению по окружности'],
 foot:['הנתונים נוצרים באקראי לפי חוקי התנועה המעגלית, ומתווספת להם שגיאת מדידה. משתמשים ב-g = 9.8 m/s².','Данные создаются случайным образом по законам движения по окружности с добавленной погрешностью. Используется g = 9.8 m/s².']};
const EXPS={
 stopper:{
  name:HR('פקק מסתובב וכוח מרכזי','Вращающаяся пробка и центростремительная сила'),
  story:s=>HR(`פקק גומי קשור לחוט שעובר דרך צינור אנכי. בקצה התחתון של החוט תלויות משקולות שמסתן M, והמשקל שלהן ${MS('F = M·g')} הוא הכוח המרכזי. מסובבים את הפקק במעגל אופקי ברדיוס קבוע ${MS('r = '+fix(s.c.r,2)+' m')} ומודדים את זמן המחזור T (הזמן של 10 סיבובים חלקי 10). מטרה: למצוא את מסת הפקק m.`,
   `Резиновая пробка привязана к нити, пропущенной через вертикальную трубку. На нижнем конце нити висят грузы массой M, их вес ${MS('F = M·g')} и есть центростремительная сила. Пробку вращают по горизонтальной окружности постоянного радиуса ${MS('r = '+fix(s.c.r,2)+' m')} и измеряют период T (время 10 оборотов, делённое на 10). Цель: найти массу пробки m.`),
  formula:'F = m·4π²·r / T²',
  ctl:[{k:'r',l:['רדיוס הסיבוב r','Радиус вращения r'],min:0.4,max:1,step:0.1,def:0.6,u:'m'}],
  xs:n=>Array.from({length:n},(_,i)=>50+25*i),  // g
  hidden(r){return{m:0.012+0.02*r()};},
  truth(h){return{m:h.m*1000};},
  meas(x,tr,s,z){return 2*PI*Math.sqrt(tr.m/1000*s.c.r/(x/1000*g))+0.01*s.noise*z;},
  sigma:s=>({v:fix(0.01*s.noise,2),u:'s'}),
  outl:0.08,dp:3,
  cols:{x:{s:'M',u:'g'},y:{s:'T',u:'s'}},
  pairs:[
   {id:'F_T',Y:'F',X:'T',lin:false},
   {id:'F_iT2',Y:'F',X:'1/T²',lin:true,ku:'N·s²',q:[{n:'m',key:'m',u:'g',f:(k,b,s)=>1000*k/(4*PI*PI*s.c.r),ex:(k,b,s)=>[{v:k/(4*PI*PI*s.c.r),tag:'units'},{v:1000*k/s.c.r,tag:'twopi'},{v:1000*k,tag:'meaning'}]}]},
   {id:'F_T2',Y:'F',X:'T²',lin:false},
   {id:'M_iT',Y:'M',X:'1/T',lin:false}],
  colv:{M:['x',x=>x],T:['y',y=>y],F:['x',x=>x/1000*g],'1/T²':['y',y=>1/(y*y)],'T²':['y',y=>y*y],'1/T':['y',y=>1/y]},
  units:{M:'g',T:'s',F:'N','1/T²':'1/s²','T²':'s²','1/T':'1/s'},
  tname:{m:HR('מסת הפקק m','массы пробки m')},
  after(tr,s){return HR(`השיפוע של F כפונקציה של 1/T² הוא ${MS('4π²·m·r')}. במציאות החוט לא אופקי לגמרי, ולכן הרדיוס האמיתי קצת קטן מהנמדד. זה מקור לשגיאה שיטתית קטנה.`,
   `Наклон прямой F(1/T²) равен ${MS('4π²·m·r')}. На самом деле нить не совсем горизонтальна, поэтому настоящий радиус немного меньше измеренного. Это источник небольшой систематической ошибки.`);},
  svg(s){return `<svg class="app" viewBox="0 0 360 170">${AH('ca')}<ellipse cx="170" cy="40" rx="130" ry="22" fill="none" stroke="#94a3b8" stroke-dasharray="5 4"/>
   <rect x="164" y="40" width="12" height="80" fill="#cbd5e1" stroke="currentColor"/><line x1="170" y1="40" x2="290" y2="48" stroke="currentColor" stroke-width="1.5"/><circle cx="294" cy="48" r="9" fill="#dc2626"/>
   <line x1="170" y1="120" x2="170" y2="138" stroke="currentColor"/><rect x="158" y="138" width="24" height="26" fill="#64748b"/><text x="190" y="156" font-size="15" fill="currentColor" font-style="italic">M</text>
   <text x="220" y="36" font-size="14" fill="currentColor">r = ${fix(s.c.r,2)} m</text><text x="300" y="70" font-size="15" fill="currentColor" font-style="italic">m</text></svg>`;},
 },
 turntable:{
  name:HR('מטבע על פטיפון מסתובב','Монета на вращающемся диске'),
  story:HR('מניחים מטבע על פטיפון במרחק r מהמרכז ומגדילים לאט את קצב הסיבוב. רושמים את התדירות f (סיבובים בשנייה) ברגע שהמטבע מתחיל להחליק. חוזרים על זה ברדיוסים שונים. מטרה: למצוא את מקדם החיכוך הסטטי μ בין המטבע לפטיפון.',
   'Монету кладут на диск проигрывателя на расстоянии r от центра и медленно увеличивают частоту вращения. Записывают частоту f (оборотов в секунду) в момент, когда монета начинает скользить. Повторяют для разных радиусов. Цель: найти коэффициент трения покоя μ между монетой и диском.'),
  formula:'μ·m·g = m·(2πf)²·r',
  xs:n=>Array.from({length:n},(_,i)=>4+2*i),  // cm
  hidden(r){return{mu:0.25+0.35*r()};},
  truth(h){return{mu:h.mu};},
  meas(x,tr,s,z){return Math.sqrt(tr.mu*g/(x/100))/(2*PI)+0.02*s.noise*z;},
  sigma:s=>({v:fix(0.02*s.noise,2),u:'Hz'}),
  outl:-0.15,dp:2,
  cols:{x:{s:'r',u:'cm'},y:{s:'f',u:'Hz'}},
  pairs:[
   {id:'f_r',Y:'f',X:'r',lin:false},
   {id:'f2_ir',Y:'f²',X:'1/r',lin:true,ku:'Hz²·m',q:[{n:'μ',key:'mu',u:'',f:k=>4*PI*PI*k/g,ex:k=>[{v:k/g,tag:'twopi'},{v:2*PI*k/g,tag:'twopi'},{v:4*PI*PI*k,tag:'gfactor'}]}]},
   {id:'f_ir',Y:'f',X:'1/r',lin:false},
   {id:'f2_r',Y:'f²',X:'r',lin:false}],
  colv:{r:['x',x=>x],f:['y',y=>y],'f²':['y',y=>y*y],'1/r':['x',x=>100/x]},
  units:{r:'cm',f:'Hz','f²':'Hz²','1/r':'1/m'},
  tname:{'μ':HR('מקדם החיכוך הסטטי μ','коэффициента трения покоя μ')},
  after(){return HR('המסה של המטבע מצטמצמת: מטבע כבד מחליק באותו רדיוס ובאותה תדירות כמו מטבע קל. ככל שהמטבע רחוק יותר מהמרכז, הוא מחליק בתדירות נמוכה יותר.',
   'Масса монеты сокращается: тяжёлая монета соскальзывает при том же радиусе и той же частоте, что и лёгкая. Чем дальше монета от центра, тем при меньшей частоте она скользит.');},
  svg(){return `<svg class="app" viewBox="0 0 360 150">${AH('cb','#16a34a')}<ellipse cx="170" cy="80" rx="140" ry="42" fill="#e2e8f0" stroke="currentColor"/><circle cx="170" cy="80" r="4" fill="currentColor"/>
   <ellipse cx="250" cy="82" rx="12" ry="5" fill="#f59e0b" stroke="#92400e"/><line x1="170" y1="80" x2="238" y2="82" stroke="currentColor" stroke-dasharray="4 3"/><text x="198" y="74" font-size="15" fill="currentColor" font-style="italic">r</text>
   <path d="M60 40 A140 42 0 0 1 280 40" fill="none" stroke="#16a34a" stroke-width="2.5" marker-end="url(#cb)"/><text x="160" y="22" font-size="15" fill="#16a34a" font-style="italic">f</text></svg>`;},
 },
};
