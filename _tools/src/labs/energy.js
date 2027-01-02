const META={back:['← חזרה לעבודה ואנרגיה','← Назад к работе и энергии'],
 foot:['הנתונים נוצרים באקראי לפי שימור אנרגיה ומשפט העבודה והאנרגיה, ומתווספת להם שגיאת מדידה. משתמשים ב-g = 9.8 m/s².','Данные создаются случайным образом по закону сохранения энергии и теореме о работе и энергии с добавленной погрешностью. Используется g = 9.8 m/s².']};
const EXPS={
 spring:{
  name:HR('משגר קפיץ ושער אור','Пружинная пушка и световые ворота'),
  story:s=>HR(`עגלה שמסתה ${MS('m = '+fix(s.c.m,2)+' kg')} נדחפת אל קפיץ אופקי, מכווצת אותו במרחק x ומשוחררת. שער אור מודד את מהירות העגלה v אחרי שהיא עוזבת את הקפיץ. החיכוך זניח. מטרה: למצוא את קבוע הקפיץ k.`,
   `Тележку массой ${MS('m = '+fix(s.c.m,2)+' kg')} прижимают к горизонтальной пружине, сжимают её на x и отпускают. Световые ворота измеряют скорость тележки v после того, как она отрывается от пружины. Трение пренебрежимо мало. Цель: найти жёсткость пружины k.`),
  formula:'½·k·x² = ½·m·v²',
  ctl:[{k:'m',l:['מסת העגלה m','Масса тележки m'],min:0.2,max:0.8,step:0.1,def:0.4,u:'kg'}],
  xs:n=>Array.from({length:n},(_,i)=>+(0.02+0.01*i).toFixed(2)),  // m
  xdp:2,
  hidden(r){return{k:40+80*r()};},
  truth(h){return{k:h.k};},
  meas(x,tr,s,z){return x*Math.sqrt(tr.k/s.c.m)+0.01*s.noise*z;},
  sigma:s=>({v:fix(0.01*s.noise,2),u:'m/s'}),
  outl:0.12,dp:2,
  cols:{x:{s:'x',u:'m'},y:{s:'v',u:'m/s'}},
  pairs:[
   {id:'v2_x2',Y:'v²',X:'x²',lin:true,ku:'1/s²',q:[{n:'k',key:'k',u:'N/m',f:(k,b,s)=>k*s.c.m,ex:(k,b,s)=>[{v:k,tag:'meaning'},{v:k*s.c.m/2,tag:'half'},{v:k/s.c.m,tag:'formula'}]}]},
   {id:'v_x',Y:'v',X:'x',lin:true,ku:'1/s',q:[{n:'k',key:'k',u:'N/m',f:(k,b,s)=>k*k*s.c.m,ex:(k,b,s)=>[{v:k*s.c.m,tag:'square'},{v:k,tag:'meaning'}]}]},
   {id:'v_x2',Y:'v',X:'x²',lin:false},
   {id:'v2_x',Y:'v²',X:'x',lin:false}],
  colv:{x:['x',x=>x],v:['y',y=>y],'v²':['y',y=>y*y],'x²':['x',x=>x*x]},
  units:{x:'m',v:'m/s','v²':'m²/s²','x²':'m²'},
  tname:{k:HR('קבוע הקפיץ k','жёсткости пружины k')},
  after(){return HR('שני הגרפים ישרים: v כפונקציה של x ו-v² כפונקציה של x². המהירות יחסית לכיווץ, והאנרגיה הקינטית יחסית לריבוע הכיווץ. בגרף של v² כדאי לשים לב שהשיפוע הוא k/m ולא k.',
   'Обе зависимости прямые: v от x и v² от x². Скорость пропорциональна сжатию, а кинетическая энергия квадрату сжатия. На графике v² обратите внимание: наклон равен k/m, а не k.');},
  svg(){return `<svg class="app" viewBox="0 0 360 120">${AH('ea','#16a34a')}<rect x="10" y="82" width="340" height="8" fill="#94a3b8"/><rect x="14" y="40" width="10" height="42" fill="#475569"/>
   <path d="M24 66 l8 -10 l8 20 l8 -20 l8 20 l8 -20 l8 20 l8 -10" fill="none" stroke="currentColor" stroke-width="2"/><g transform="translate(90,58)"><rect width="50" height="18" rx="3" fill="#2563eb"/><circle cx="10" cy="20" r="4" fill="#0f172a"/><circle cx="40" cy="20" r="4" fill="#0f172a"/></g>
   <line x1="150" y1="50" x2="200" y2="50" stroke="#16a34a" stroke-width="3" marker-end="url(#ea)"/><text x="166" y="42" font-size="15" fill="#16a34a" font-style="italic">v</text>
   <line x1="250" y1="30" x2="250" y2="82" stroke="#dc2626" stroke-width="3"/><circle cx="250" cy="28" r="4" fill="#dc2626"/><text x="40" y="108" font-size="14" fill="currentColor">x = ${HR('כיווץ','сжатие')}</text></svg>`;},
 },
 ramp:{
  name:HR('עגלה במורד מסילה','Тележка на наклонной горке'),
  story:s=>HR(`עגלה משתחררת ממנוחה בגובה h על מסילה משופעת בזווית ${MS('θ = '+s.c.th+'°')}. שער אור בתחתית המסילה מודד את המהירות v. על העגלה פועל כוח חיכוך קטן. מטרה: למצוא את מקדם החיכוך הקינטי μ.`,
   `Тележку отпускают без начальной скорости с высоты h на рельсе, наклонённом под углом ${MS('θ = '+s.c.th+'°')}. Световые ворота внизу измеряют скорость v. На тележку действует небольшая сила трения. Цель: найти коэффициент трения μ.`),
  formula:'m·g·h − μ·m·g·cosθ·(h/sinθ) = ½·m·v²',
  ctl:[{k:'th',l:['זווית השיפוע θ','Угол наклона θ'],min:15,max:45,step:5,def:30,u:'°'}],
  xs:n=>Array.from({length:n},(_,i)=>+(0.1+0.1*i).toFixed(1)),  // m
  xdp:2,
  hidden(r){return{mu:0.03+0.09*r()};},
  truth(h){return{mu:h.mu};},
  meas(x,tr,s,z){const th=s.c.th*PI/180;return Math.sqrt(2*g*x*(1-tr.mu/Math.tan(th)))+0.015*s.noise*z;},
  sigma:s=>({v:fix(0.015*s.noise,3),u:'m/s'}),
  outl:0.2,dp:2,
  cols:{x:{s:'h',u:'m'},y:{s:'v',u:'m/s'}},
  pairs:[
   {id:'v_h',Y:'v',X:'h',lin:false},
   {id:'v2_h',Y:'v²',X:'h',lin:true,ku:'m/s²',q:[{n:'μ',key:'mu',u:'',f:(k,b,s)=>Math.tan(s.c.th*PI/180)*(1-k/(2*g)),ex:(k,b,s)=>[{v:1-k/(2*g),tag:'trig'},{v:Math.tan(s.c.th*PI/180)*(1-k/g),tag:'half'}]}]},
   {id:'v_sh',Y:'v',X:'√h',lin:true,ku:'√m/s',q:[{n:'μ',key:'mu',u:'',f:(k,b,s)=>Math.tan(s.c.th*PI/180)*(1-k*k/(2*g)),ex:(k,b,s)=>[{v:Math.tan(s.c.th*PI/180)*(1-k/(2*g)),tag:'square'}]}]},
   {id:'v2_ih',Y:'v²',X:'1/h',lin:false}],
  colv:{h:['x',x=>x],v:['y',y=>y],'v²':['y',y=>y*y],'√h':['x',x=>Math.sqrt(x)],'1/h':['x',x=>1/x]},
  units:{h:'m',v:'m/s','v²':'m²/s²','√h':'√m','1/h':'1/m'},
  tname:{'μ':HR('מקדם החיכוך μ','коэффициента трения μ')},
  after(tr,s){const k=2*g*(1-tr.mu/Math.tan(s.c.th*PI/180));return HR(`בלי חיכוך השיפוע של v² כפונקציה של h היה ${MS('2g = 19.6 m/s²')}. כאן הוא בערך ${MS(sig(k)+' m/s²')}: חלק מהאנרגיה הפוטנציאלית (${MS(fmt(100*(1-k/(2*g)),1)+'%')}) הופך לחום בגלל החיכוך.`,
   `Без трения наклон прямой v²(h) был бы ${MS('2g = 19.6 m/s²')}. Здесь он примерно ${MS(sig(k)+' m/s²')}: часть потенциальной энергии (${MS(fmt(100*(1-k/(2*g)),1)+'%')}) переходит в тепло из-за трения.`);},
  svg(s){const th=s.c.th*PI/180,x0=30,y0=130,L=260,x1=x0+L*Math.cos(th),y1=y0-L*Math.sin(th);
   return `<svg class="app" viewBox="0 0 360 150"><polygon points="${x0},${y0} ${x1},${y0} ${x1},${y1}" fill="#e2e8f0" stroke="currentColor"/>
   <g transform="translate(${x1-24*Math.cos(th)},${y1+24*Math.sin(th)-2}) rotate(${-s.c.th})"><rect x="-16" y="-16" width="32" height="14" rx="3" fill="#2563eb"/><circle cx="-9" cy="-1" r="4" fill="#0f172a"/><circle cx="9" cy="-1" r="4" fill="#0f172a"/></g>
   <line x1="${x0+20}" y1="${y0-4}" x2="${x0+20}" y2="${y0-40}" stroke="#dc2626" stroke-width="3"/><line x1="${x1+14}" y1="${y0}" x2="${x1+14}" y2="${y1}" stroke="currentColor"/><text x="${x1+20}" y="${(y0+y1)/2}" font-size="15" fill="currentColor" font-style="italic">h</text>
   <text x="${x0+46}" y="${y0-8}" font-size="14" fill="currentColor">θ = ${s.c.th}°</text></svg>`;},
 },
 braking:{
  name:HR('מרחק בלימה של תיבה','Тормозной путь бруска'),
  story:HR('תיבה מקבלת מכה ומחליקה על שולחן אופקי. שער אור מודד את המהירות ההתחלתית שלה v₀, ומודדים את המרחק d עד שהיא נעצרת. מטרה: למצוא את מקדם החיכוך הקינטי μ.',
   'Брусок получает толчок и скользит по горизонтальному столу. Световые ворота измеряют его начальную скорость v₀, а затем измеряют путь d до остановки. Цель: найти коэффициент трения скольжения μ.'),
  formula:'μ·m·g·d = ½·m·v₀²',
  xs:n=>Array.from({length:n},(_,i)=>+(0.6+0.2*i).toFixed(1)),  // m/s
  xdp:1,
  hidden(r){return{mu:0.15+0.25*r()};},
  truth(h){return{mu:h.mu};},
  meas(x,tr,s,z){return x*x/(2*tr.mu*g)+0.006*s.noise*z;},
  sigma:s=>({v:fix(0.006*s.noise,3),u:'m'}),
  outl:0.07,dp:3,
  cols:{x:{s:'v₀',u:'m/s'},y:{s:'d',u:'m'}},
  pairs:[
   {id:'d_v',Y:'d',X:'v₀',lin:false},
   {id:'d_v2',Y:'d',X:'v₀²',lin:true,ku:'s²/m',q:[{n:'μ',key:'mu',u:'',f:k=>1/(2*g*k),ex:k=>[{v:1/(g*k),tag:'half'},{v:k,tag:'meaning'},{v:1/(2*k),tag:'gfactor'}]}]},
   {id:'sd_v',Y:'√d',X:'v₀',lin:true,ku:'s/√m',q:[{n:'μ',key:'mu',u:'',f:k=>1/(2*g*k*k),ex:k=>[{v:1/(2*g*k),tag:'square'}]}]},
   {id:'d_iv',Y:'d',X:'1/v₀',lin:false}],
  colv:{'v₀':['x',x=>x],d:['y',y=>y],'v₀²':['x',x=>x*x],'√d':['y',y=>Math.sqrt(Math.max(0,y))],'1/v₀':['x',x=>1/x]},
  units:{'v₀':'m/s',d:'m','v₀²':'m²/s²','√d':'√m','1/v₀':'s/m'},
  tname:{'μ':HR('מקדם החיכוך μ','коэффициента трения μ')},
  after(){return HR('מרחק הבלימה יחסי לריבוע המהירות: במהירות כפולה התיבה (וגם מכונית) עוצרת במרחק פי 4. המסה מצטמצמת.',
   'Тормозной путь пропорционален квадрату скорости: при вдвое большей скорости брусок (и автомобиль) останавливается на вчетверо большем пути. Масса сокращается.');},
  svg(){return `<svg class="app" viewBox="0 0 360 110">${AH('eb','#16a34a')}<rect x="10" y="74" width="340" height="8" fill="#94a3b8"/><rect x="40" y="48" width="44" height="26" rx="3" fill="#b45309"/>
   <line x1="92" y1="58" x2="140" y2="58" stroke="#16a34a" stroke-width="3" marker-end="url(#eb)"/><text x="106" y="50" font-size="15" fill="#16a34a" font-style="italic">v₀</text>
   <rect x="260" y="48" width="44" height="26" rx="3" fill="none" stroke="#b45309" stroke-dasharray="4 3"/><line x1="62" y1="96" x2="282" y2="96" stroke="currentColor" marker-end="url(#eb)" marker-start="url(#eb)"/><text x="166" y="92" font-size="15" fill="currentColor" font-style="italic">d</text></svg>`;},
 },
};
