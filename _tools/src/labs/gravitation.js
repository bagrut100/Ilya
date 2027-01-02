const META={back:['← חזרה לכבידה','← Назад к тяготению'],
 foot:['הנתונים נוצרים באקראי לפי חוק הכבידה וחוקי קפלר, ומתווספת להם שגיאת מדידה. G = 6.67·10⁻¹¹ N·m²/kg².','Данные создаются случайным образом по закону тяготения и законам Кеплера с добавленной погрешностью. G = 6.67·10⁻¹¹ N·m²/kg².']};
const EXPS={
 kepler:{
  name:HR('ירחים של כוכב לכת: החוק השלישי של קפלר','Спутники планеты: третий закон Кеплера'),
  story:HR('אסטרונומים מצאו כוכב לכת חדש עם כמה ירחים. לכל ירח מדדו את רדיוס המסלול r (ביחידות של 10⁸ m) ואת זמן המחזור T בשעות. המסלולים כמעט מעגליים. מטרה: למצוא את מסת כוכב הלכת M.',
   'Астрономы открыли новую планету с несколькими спутниками. Для каждого спутника измерили радиус орбиты r (в единицах 10⁸ m) и период обращения T в часах. Орбиты почти круговые. Цель: найти массу планеты M.'),
  formula:'T² = (4π² / (G·M))·r³',
  xs:n=>Array.from({length:n},(_,i)=>3+i),  // 10⁸ m
  hidden(r){return{M:(1+2*r())*1e27};},
  truth(h){return{M:h.M};},
  meas(x,tr,s,z){const r=x*1e8;return 2*PI*Math.sqrt(r*r*r/(GG*tr.M))/3600*(1+0.004*s.noise*z);},
  sigma:s=>({v:fix(0.4*s.noise,1),u:'%'}),
  outl:6,dp:1,
  cols:{x:{s:'r',u:'10⁸ m'},y:{s:'T',u:'h'}},
  pairs:[
   {id:'T_r',Y:'T',X:'r',lin:false},
   {id:'T2_r3',Y:'T²',X:'r³',lin:true,ku:'h²/(10²⁴ m³)',q:[{n:'M',key:'M',u:'kg',f:k=>4*PI*PI/(GG*k*3600*3600/1e24),ex:k=>[{v:4*PI*PI/(GG*k),tag:'units'},{v:4*PI*PI/(GG*k*3600/1e24),tag:'units'},{v:1/(GG*k*3600*3600/1e24),tag:'twopi'}]}]},
   {id:'T_r15',Y:'T',X:'r³ᐟ²',lin:true,ku:'h/(10¹² m³ᐟ²)',q:[{n:'M',key:'M',u:'kg',f:k=>4*PI*PI/(GG*k*k*3600*3600/1e24),ex:k=>[{v:4*PI*PI/(GG*k*3600*3600/1e24),tag:'square'},{v:4*PI*PI/(GG*k*k),tag:'units'}]}]},
   {id:'T2_r2',Y:'T²',X:'r²',lin:false}],
  colv:{r:['x',x=>x],T:['y',y=>y],'T²':['y',y=>y*y],'r³':['x',x=>x*x*x],'r³ᐟ²':['x',x=>Math.pow(x,1.5)],'r²':['x',x=>x*x]},
  units:{r:'10⁸ m',T:'h','T²':'h²','r³':'10²⁴ m³','r³ᐟ²':'10¹² m³ᐟ²','r²':'10¹⁶ m²'},
  tname:{M:HR('מסת כוכב הלכת M','массы планеты M')},
  after(tr){return HR(`לשם השוואה: מסת צדק היא בערך ${MS('1.9·10²⁷ kg')}. כדי לחשב M צריך להמיר את השיפוע ליחידות SI: שעה = 3600 s, ו-${MS('(10⁸ m)³ = 10²⁴ m³')}. זה המקום שבו רוב הטעויות קורות.`,
   `Для сравнения: масса Юпитера примерно ${MS('1.9·10²⁷ kg')}. Чтобы найти M, наклон нужно перевести в СИ: час = 3600 s и ${MS('(10⁸ m)³ = 10²⁴ m³')}. Именно здесь случается большинство ошибок.`);},
  svg(){return `<svg class="app" viewBox="0 0 360 160"><circle cx="180" cy="80" r="22" fill="#f59e0b"/><text x="180" y="86" font-size="15" fill="#fff" text-anchor="middle" font-style="italic">M</text>
   ${[40,62,84].map((r,i)=>`<ellipse cx="180" cy="80" rx="${r*1.7}" ry="${r*0.8}" fill="none" stroke="#94a3b8" stroke-dasharray="4 3"/><circle cx="${180+r*1.7*Math.cos(1+i)}" cy="${80+r*0.8*Math.sin(1+i)}" r="5" fill="#2563eb"/>`).join('')}
   <text x="20" y="150" font-size="13" fill="currentColor">r, T</text></svg>`;},
 },
 probe:{
  name:HR('גשושית מודדת את g','Зонд измеряет g'),
  story:HR('גשושית חלל מתקרבת לכוכב לכת ומודדת בכל פעם את המרחק שלה r ממרכז כוכב הלכת (ביחידות של 10⁶ m) ואת תאוצת הכובד g באותה נקודה. מטרה: למצוא את מסת כוכב הלכת M.',
   'Космический зонд приближается к планете и каждый раз измеряет своё расстояние r от центра планеты (в единицах 10⁶ m) и ускорение свободного падения g в этой точке. Цель: найти массу планеты M.'),
  formula:'g = G·M / r²',
  xs:n=>Array.from({length:n},(_,i)=>7+i),  // 10⁶ m
  hidden(r){return{M:(3+5*r())*1e24};},
  truth(h){return{M:h.M};},
  meas(x,tr,s,z){const r=x*1e6;return GG*tr.M/(r*r)+0.03*s.noise*z;},
  sigma:s=>({v:fix(0.03*s.noise,2),u:'m/s²'}),
  outl:0.6,dp:2,
  cols:{x:{s:'r',u:'10⁶ m'},y:{s:'g',u:'m/s²'}},
  pairs:[
   {id:'g_r',Y:'g',X:'r',lin:false},
   {id:'g_ir2',Y:'g',X:'1/r²',lin:true,ku:'m/s²·10¹² m²',q:[{n:'M',key:'M',u:'kg',f:k=>k*1e12/GG,ex:k=>[{v:k/GG,tag:'units'},{v:k*1e6/GG,tag:'units'},{v:k*1e12,tag:'meaning'}]}]},
   {id:'g_ir',Y:'g',X:'1/r',lin:false},
   {id:'sg_ir',Y:'√g',X:'1/r',lin:true,ku:'√(m/s²)·10⁶ m',q:[{n:'M',key:'M',u:'kg',f:k=>k*k*1e12/GG,ex:k=>[{v:k*1e6/GG,tag:'square'},{v:k*k/GG,tag:'units'}]}]}],
  colv:{r:['x',x=>x],g:['y',y=>y],'1/r²':['x',x=>1/(x*x)],'1/r':['x',x=>1/x],'√g':['y',y=>Math.sqrt(Math.max(0,y))]},
  units:{r:'10⁶ m',g:'m/s²','1/r²':'10⁻¹² m⁻²','1/r':'10⁻⁶ m⁻¹','√g':'√(m/s²)'},
  tname:{M:HR('מסת כוכב הלכת M','массы планеты M')},
  after(){return HR(`לשם השוואה: מסת כדור הארץ היא בערך ${MS('6.0·10²⁴ kg')}. g קטנה פי 4 כשהמרחק ממרכז כוכב הלכת גדל פי 2. שימו לב: r נמדד מהמרכז, לא מפני השטח.`,
   `Для сравнения: масса Земли примерно ${MS('6.0·10²⁴ kg')}. g уменьшается в 4 раза, когда расстояние от центра планеты растёт в 2 раза. Обратите внимание: r отсчитывается от центра, а не от поверхности.`);},
  svg(){return `<svg class="app" viewBox="0 0 360 140">${AH('ga')}<circle cx="70" cy="70" r="52" fill="#60a5fa"/><path d="M40 50 q20 -10 30 10 t30 0" fill="none" stroke="#1e3a8a"/>
   <g transform="translate(270,62)"><rect x="-10" y="-8" width="20" height="16" fill="#475569"/><rect x="-34" y="-3" width="22" height="6" fill="#2563eb"/><rect x="12" y="-3" width="22" height="6" fill="#2563eb"/></g>
   <line x1="70" y1="70" x2="256" y2="70" stroke="currentColor" stroke-dasharray="4 3" marker-end="url(#ga)"/><text x="160" y="62" font-size="15" fill="currentColor" font-style="italic">r</text>
   <line x1="270" y1="80" x2="270" y2="120" stroke="#dc2626" stroke-width="2" marker-end="url(#ga)" transform="rotate(90 270 80)"/><text x="232" y="100" font-size="15" fill="#dc2626" font-style="italic">g</text></svg>`;},
 },
};
