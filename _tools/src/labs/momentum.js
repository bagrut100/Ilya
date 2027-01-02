const META={back:['← חזרה לתנע','← Назад к импульсу'],
 foot:['הנתונים נוצרים באקראי לפי שימור התנע והאנרגיה, ומתווספת להם שגיאת מדידה. משתמשים ב-g = 9.8 m/s².','Данные создаются случайным образом по законам сохранения импульса и энергии с добавленной погрешностью. Используется g = 9.8 m/s².']};
const EXPS={
 plastic:{
  name:HR('התנגשות פלסטית של עגלות','Неупругое столкновение тележек'),
  story:s=>HR(`עגלה A שמסתה ${MS('m_A = '+fix(s.c.mA,1)+' kg')} נעה במהירות u ופוגעת בעגלה B שעומדת במנוחה. בעגלות יש סקוטש, והן ממשיכות יחד במהירות V. חיישנים מודדים את u ואת V. החיכוך זניח. מטרה: למצוא את מסת העגלה B.`,
   `Тележка A массой ${MS('m_A = '+fix(s.c.mA,1)+' kg')} движется со скоростью u и ударяет покоящуюся тележку B. На тележках липучка, и дальше они едут вместе со скоростью V. Датчики измеряют u и V. Трение пренебрежимо мало. Цель: найти массу тележки B.`),
  formula:'m_A·u = (m_A + m_B)·V',
  ctl:[{k:'mA',l:['מסת העגלה A','Масса тележки A'],min:0.3,max:0.8,step:0.1,def:0.5,u:'kg'}],
  xs:n=>Array.from({length:n},(_,i)=>+(0.3+0.1*i).toFixed(1)),  // m/s
  xdp:1,
  hidden(r){return{mB:0.2+0.8*r()};},
  truth(h){return{mB:h.mB};},
  meas(x,tr,s,z){return s.c.mA*x/(s.c.mA+tr.mB)+0.008*s.noise*z;},
  sigma:s=>({v:fix(0.008*s.noise,3),u:'m/s'}),
  outl:-0.08,dp:3,
  cols:{x:{s:'u',u:'m/s'},y:{s:'V',u:'m/s'}},
  pairs:[
   {id:'V_u',Y:'V',X:'u',lin:true,ku:'',q:[{n:'m_B',key:'mB',u:'kg',f:(k,b,s)=>s.c.mA*(1/k-1),ex:(k,b,s)=>[{v:s.c.mA/k,tag:'formula'},{v:s.c.mA*k,tag:'meaning'},{v:s.c.mA*(1-k),tag:'formula'}]}]},
   {id:'V_u2',Y:'V',X:'u²',lin:false},
   {id:'V_iu',Y:'V',X:'1/u',lin:false},
   {id:'V2_u',Y:'V²',X:'u',lin:false}],
  colv:{u:['x',x=>x],V:['y',y=>y],'u²':['x',x=>x*x],'1/u':['x',x=>1/x],'V²':['y',y=>y*y]},
  units:{u:'m/s',V:'m/s','u²':'m²/s²','1/u':'s/m','V²':'m²/s²'},
  tname:{m_B:HR('מסת העגלה B','массы тележки B')},
  after(tr,s){const f=tr.mB/(s.c.mA+tr.mB);return HR(`השיפוע הוא ${MS('m_A/(m_A + m_B)')}, ולכן הוא קטן מ-1. התנע נשמר, אבל האנרגיה הקינטית לא: בהתנגשות הזו הופכים לחום ולעיוות ${MS(fmt(100*f,0)+'%')} מהאנרגיה הקינטית.`,
   `Наклон равен ${MS('m_A/(m_A + m_B)')}, поэтому он меньше 1. Импульс сохраняется, а кинетическая энергия нет: в этом ударе ${MS(fmt(100*f,0)+'%')} кинетической энергии переходит в тепло и деформацию.`);},
  svg(){return `<svg class="app" viewBox="0 0 360 110">${AH('ma','#16a34a')}<rect x="10" y="74" width="340" height="8" fill="#94a3b8"/>
   <g transform="translate(50,54)"><rect width="56" height="18" rx="3" fill="#2563eb"/><circle cx="12" cy="20" r="4" fill="#0f172a"/><circle cx="44" cy="20" r="4" fill="#0f172a"/><text x="28" y="14" font-size="12" fill="#fff" text-anchor="middle">A</text></g>
   <line x1="112" y1="44" x2="160" y2="44" stroke="#16a34a" stroke-width="3" marker-end="url(#ma)"/><text x="128" y="36" font-size="15" fill="#16a34a" font-style="italic">u</text>
   <g transform="translate(220,54)"><rect width="56" height="18" rx="3" fill="#dc2626"/><circle cx="12" cy="20" r="4" fill="#0f172a"/><circle cx="44" cy="20" r="4" fill="#0f172a"/><text x="28" y="14" font-size="12" fill="#fff" text-anchor="middle">B</text></g>
   <rect x="214" y="58" width="6" height="12" fill="#f59e0b"/><text x="228" y="104" font-size="13" fill="currentColor">v = 0</text></svg>`;},
 },
 ballistic:{
  name:HR('מטוטלת בליסטית','Баллистический маятник'),
  story:s=>HR(`קליע שמסתו ${MS('m = '+s.c.m+' g')} נורה במהירות u (נמדדת במד-מהירות) אל גוש עץ שמסתו M שתלוי על חוטים, ונתקע בו. הגוש עם הקליע עולה לגובה מרבי h. מטרה: למצוא את מסת הגוש M.`,
   `Пуля массой ${MS('m = '+s.c.m+' g')} летит со скоростью u (её измеряет хронограф) в деревянный брусок массой M, подвешенный на нитях, и застревает в нём. Брусок с пулей поднимается на максимальную высоту h. Цель: найти массу бруска M.`),
  formula:'m·u = (m + M)·V,  ½·V² = g·h',
  ctl:[{k:'m',l:['מסת הקליע m','Масса пули m'],min:5,max:20,step:1,def:10,u:'g'}],
  xs:n=>Array.from({length:n},(_,i)=>150+50*i),  // m/s
  hidden(r){return{M:0.8+1.2*r()};},
  truth(h){return{M:h.M};},
  meas(x,tr,s,z){const m=s.c.m/1000,V=m*x/(m+tr.M);return V*V/(2*g)+0.002*s.noise*z;},
  sigma:s=>({v:fix(0.002*s.noise,3),u:'m'}),
  outl:0.03,dp:3,
  cols:{x:{s:'u',u:'m/s'},y:{s:'h',u:'m'}},
  pairs:[
   {id:'h_u',Y:'h',X:'u',lin:false},
   {id:'h_u2',Y:'h',X:'u²',lin:true,ku:'s²/m',q:[{n:'M',key:'M',u:'kg',f:(k,b,s)=>s.c.m/1000*(1/Math.sqrt(2*g*k)-1),ex:(k,b,s)=>[{v:s.c.m*(1/Math.sqrt(2*g*k)-1),tag:'units'},{v:s.c.m/1000*(1/(2*g*k)-1),tag:'square'},{v:s.c.m/1000/Math.sqrt(2*g*k),tag:'formula'}]}]},
   {id:'sh_u',Y:'√h',X:'u',lin:true,ku:'√m·s/m',q:[{n:'M',key:'M',u:'kg',f:(k,b,s)=>s.c.m/1000*(1/(k*Math.sqrt(2*g))-1),ex:(k,b,s)=>[{v:s.c.m*(1/(k*Math.sqrt(2*g))-1),tag:'units'},{v:s.c.m/1000/(k*Math.sqrt(2*g)),tag:'formula'}]}]},
   {id:'h_iu',Y:'h',X:'1/u',lin:false}],
  colv:{u:['x',x=>x],h:['y',y=>y],'u²':['x',x=>x*x],'√h':['y',y=>Math.sqrt(Math.max(0,y))],'1/u':['x',x=>1/x]},
  units:{u:'m/s',h:'m','u²':'m²/s²','√h':'√m','1/u':'s/m'},
  tname:{M:HR('מסת הגוש M','массы бруска M')},
  after(tr,s){const m=s.c.m/1000,f=m/(m+tr.M);return HR(`בהתנגשות עצמה נשמר התנע, ורק אחריה נשמרת האנרגיה המכנית (העלייה לגובה h). רק ${MS(fmt(100*f,1)+'%')} מהאנרגיה הקינטית של הקליע נשארים אחרי שהוא נתקע בגוש.`,
   `В самом ударе сохраняется импульс, а механическая энергия сохраняется только после него (подъём на высоту h). После того как пуля застряла, остаётся только ${MS(fmt(100*f,1)+'%')} её кинетической энергии.`);},
  svg(){return `<svg class="app" viewBox="0 0 360 150">${AH('mb','#16a34a')}<rect x="150" y="6" width="160" height="6" fill="#94a3b8"/><line x1="200" y1="12" x2="210" y2="80" stroke="currentColor"/><line x1="260" y1="12" x2="250" y2="80" stroke="currentColor"/>
   <rect x="196" y="80" width="68" height="34" rx="3" fill="#b45309"/><text x="230" y="102" font-size="14" fill="#fff" text-anchor="middle" font-style="italic">M</text>
   <rect x="40" y="94" width="18" height="6" rx="3" fill="#475569"/><line x1="66" y1="97" x2="130" y2="97" stroke="#16a34a" stroke-width="3" marker-end="url(#mb)"/><text x="90" y="88" font-size="15" fill="#16a34a" font-style="italic">u</text>
   <line x1="290" y1="114" x2="290" y2="84" stroke="currentColor" marker-end="url(#mb)"/><text x="298" y="104" font-size="15" fill="currentColor" font-style="italic">h</text></svg>`;},
 },
};
