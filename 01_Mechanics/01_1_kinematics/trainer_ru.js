/* Тренировка понятий: <div class="trainer" data-parts="A,B"></div> после trainer_bank_ru.js */
(function(){
const B=window.TRAINER_BANK;
const css=`.trainer{max-width:850px;margin:16px auto;background:#fff;color:#1d2433;border:1px solid #e3e6ee;border-radius:14px;padding:10px 18px 16px;font-family:Rubik,system-ui,sans-serif;font-size:16px;line-height:1.7;direction:ltr;text-align:left;box-sizing:border-box}
.trainer h2{font-size:21px;margin:8px 0;padding-left:10px;border-left:6px solid #2563eb}
.trainer .tr-btn{font:inherit;font-weight:700;border:1px solid #e3e6ee;background:#f1f5f9;color:#1d2433;border-radius:10px;padding:8px 14px;cursor:pointer;margin:3px}
.trainer .tr-btn.main{background:#2563eb;border-color:#2563eb;color:#fff}
.trainer .tr-opt{display:block;width:100%;box-sizing:border-box;text-align:left;margin:6px 0;font:inherit;border:1px solid #e2e8f0;background:#f8fafc;color:#1d2433;border-radius:10px;padding:10px 12px;cursor:pointer}
.trainer .tr-opt.ok{background:#dcfce7;border-color:#16a34a}
.trainer .tr-opt.no{background:#fee2e2;border-color:#dc2626}
.trainer .tr-opt:disabled{cursor:default}
.trainer .tr-q{font-weight:700;font-size:18px;margin:10px 0}
.trainer .tr-info{color:#5b6478;font-size:14px}
.trainer .tr-why{background:#f6f7fb;border-left:4px solid #2563eb;border-radius:8px;padding:8px 12px;margin:8px 0}
.trainer .eq{direction:ltr;unicode-bidi:isolate;display:inline-block;font-family:"Cambria Math","Times New Roman",serif}
@media print{.trainer{display:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const el=(tag,cls,html)=>{const e=document.createElement(tag);e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
const btn=(parent,text,fn,cls)=>{const b=el('button','tr-btn '+(cls||''),text);b.type='button';b.onclick=fn;parent.appendChild(b)};
let wrong=new Set(); try{wrong=new Set(JSON.parse(localStorage.getItem(B.key))||[])}catch(e){}
const save=()=>{try{localStorage.setItem(B.key,JSON.stringify([...wrong]))}catch(e){}};
document.querySelectorAll('.trainer').forEach(root=>{
  const parts=(root.dataset.parts||Object.keys(B.parts).join(',')).split(',');
  const pool=B.q.filter(x=>parts.includes(x.p));
  root.appendChild(el('h2','','🎯 Потренируйтесь в понятиях'));
  const box=el('div','');root.appendChild(box);
  function menu(){
    box.innerHTML='';
    box.appendChild(el('p','','Вопросов: '+pool.length+'. Варианты ответов каждый раз перемешиваются, а вопрос, в котором вы ошиблись, повторяется снова.'));
    const d=el('div','');box.appendChild(d);
    if(pool.length>20)btn(d,'20 случайных вопросов',()=>run(mix(pool).slice(0,20)),'main');
    btn(d,'Все вопросы',()=>run(mix(pool)),pool.length>20?'':'main');
    if(parts.length>1)parts.forEach(k=>btn(d,B.parts[k],()=>run(mix(pool.filter(x=>x.p===k)))));
    const w=pool.filter(x=>wrong.has(x.q));
    if(w.length)btn(d,'Мои ошибки ('+w.length+')',()=>run(mix(w)));
  }
  function run(queue){
    const total=queue.length,missed=new Set();let done=0;
    function next(){
      if(!queue.length)return end();
      const x=queue.shift();
      box.innerHTML='';
      box.appendChild(el('div','tr-info','Решено '+done+' из '+total+' · '+B.parts[x.p]));
      box.appendChild(el('div','tr-q',x.q));
      const buttons=mix(x.o.map((_,i)=>i)).map(k=>{
        const b=el('button','tr-opt',x.o[k]);b.type='button';b.dataset.k=k;box.appendChild(b);
        b.onclick=()=>{
          buttons.forEach(c=>{c.disabled=true;if(c.dataset.k==='0')c.classList.add('ok')});
          if(k===0){done++;if(!missed.has(x))wrong.delete(x.q)}
          else{b.classList.add('no');missed.add(x);wrong.add(x.q);queue.splice(Math.min(3,queue.length),0,x)}
          save();
          box.appendChild(el('div','tr-why',(k===0?'<b>Верно.</b> ':'<b>Неверно.</b> ')+x.e));
          btn(box,'Далее',next,'main');
        };
        return b;
      });
      btn(box,'В меню',menu);
    }
    function end(){
      box.innerHTML='';
      box.appendChild(el('div','tr-q','Готово: '+(total-missed.size)+' из '+total+' верно с первой попытки.'));
      btn(box,'В меню',menu,'main');
    }
    next();
  }
  menu();
});
})();
