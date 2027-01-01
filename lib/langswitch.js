/* Language switch (עב / RU): <script src="../../lib/langswitch.js" data-alt="page_ru.html" data-label="RU" defer></script> */
(function(){
  var s=document.currentScript;if(!s)return;
  if(window.self!==window.top)return; /* inside the learning unit frame: the unit page has its own switch */
  var alt=s.getAttribute('data-alt'),lab=s.getAttribute('data-label')||'RU';if(!alt)return;
  var ru=lab==='RU';
  var a=document.createElement('a');
  a.href=alt+location.search+location.hash;a.textContent=lab;a.className='lang-sw';
  a.title=ru?'Русская версия':'גרסה בעברית';a.setAttribute('aria-label',a.title);a.lang=ru?'ru':'he';
  var st=document.createElement('style');
  st.textContent='.lang-sw{position:fixed;bottom:112px;inset-inline-end:16px;z-index:60;width:38px;height:38px;border-radius:50%;'+
    'display:flex;align-items:center;justify-content:center;background:#1d4ed8;color:#fff;font:700 14px Rubik,Heebo,system-ui,sans-serif;'+
    'text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.35)}.lang-sw:hover{background:#2563eb}@media print{.lang-sw{display:none}}';
  document.head.appendChild(st);
  (document.body||document.documentElement).appendChild(a);
})();
