// עורך השאלות שלי: sets of the teacher's own questions, with formulas ($...$) and pictures
(function () {
  const { el, txt, safe, download, LETTERS } = QuizUI;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const hostUrl = () => { const p = new URLSearchParams(location.search); p.delete('set'); p.delete('q'); const s = p.toString(); return 'host.html' + (s ? '?' + s : ''); };
  let cur = params.get('set') || '', editing = params.has('q') ? +params.get('q') : null, form = null, lastRte = null;
  const TIMES = [0, 10, 15, 20, 30, 45, 60, 90, 120];
  const SYMBOLS = '² ³ ⁻¹ ₀ ₁ ₂ ½ · × ÷ ± ≈ ≠ ≤ ≥ → ⇒ ∝ √ ∞ ° Δ Ω ω λ θ α β γ μ π ρ σ φ ε τ η ∑ ⊥ ∥'.split(' ');
  const TEMPLATES = [['שבר', '\\frac{a}{b}'], ['שורש', '\\sqrt{x}'], ['חזקה', 'x^{2}'], ['אינדקס', 'v_{0}'], ['וקטור', '\\vec{F}'], ['כפל', 'a \\cdot b'],
    ['Δ', '\\Delta '], ['ω', '\\omega '], ['λ', '\\lambda '], ['θ', '\\theta '], ['μ', '\\mu '], ['π', '\\pi '], ['ρ', '\\rho '], ['ε₀', '\\varepsilon_0'],
    ['≈', '\\approx '], ['→', '\\rightarrow '], ['°', '^{\\circ}'], ['sin', '\\sin\\theta'], ['יחידות', '\\,\\mathrm{m/s^2}']];

  function sets() { return QuizMy.list(); }
  function curSet() { return QuizMy.get(cur); }
  function back() { const a = el('a', 'btn gray small', '← למסך המורה'); a.href = hostUrl(); return a; }

  function render() {
    const all = sets();
    if (!curSet() && all.length) cur = all[0].id;
    app.textContent = '';
    const top = el('div', 'row'); top.style.justifyContent = 'space-between';
    top.append(el('h1', '', '✏️ עורך השאלות שלי'), back());
    app.append(top);
    app.append(el('p', 'muted small', 'השאלות נשמרות בדפדפן הזה. כדי לעבוד במחשב אחר: <b>⬇ גיבוי לקובץ</b> כאן, ואז <b>⬆ טעינה מקובץ</b> שם. ' +
      'נוסחאות כותבים בין שני סימני $, למשל <bdi>$v = v_0 + at$</bdi>, או בכפתור ∑. מספרים ויחידות בעברית מסתדרים לבד.'));
    // sets
    const bar = el('div', 'panel edbar');
    if (all.length) {
      const sel = el('select'); sel.className = 'edsel';
      all.forEach(s => { const o = el('option'); o.value = s.id; o.textContent = s.name + ' · ' + s.questions.length + ' שאלות'; if (s.id === cur) o.selected = true; sel.append(o); });
      sel.onchange = () => { cur = sel.value; editing = null; render(); };
      bar.append(sel);
    }
    const btn = (label, cls, fn) => { const b = el('button', 'btn small ' + cls, label); b.onclick = fn; bar.append(b); return b; };
    btn('➕ סט חדש', 'green', () => { const n = prompt('שם הסט:', 'סט חדש'); if (n == null) return; cur = QuizMy.create(n.trim() || 'סט חדש').id; editing = null; render(); });
    if (curSet()) {
      btn('✎ שינוי שם', 'gray', () => { const s = curSet(); const n = prompt('שם חדש:', s.name); if (!n) return; s.name = n.trim().slice(0, 80); store(s); render(); });
      btn('📄 שכפול', 'gray', () => { const s = curSet(); const c = QuizMy.create(s.name + ' (עותק)'); c.questions = s.questions.slice(); store(c); cur = c.id; render(); });
      btn('🗑 מחיקת הסט', 'red', () => { const s = curSet(); if (!confirm('למחוק את הסט "' + s.name + '" עם ' + s.questions.length + ' השאלות שבו?')) return; QuizMy.remove(s.id); cur = ''; editing = null; render(); });
    }
    bar.append(el('span', 'grow'));
    btn('⬇ גיבוי לקובץ', 'blue', () => download('השאלות_שלי_' + new Date().toISOString().slice(0, 10) + '.json', QuizMy.exportJSON(), 'application/json'));
    const fi = el('input'); fi.type = 'file'; fi.accept = '.json,application/json'; fi.hidden = true;
    fi.onchange = async () => {
      const f = fi.files[0]; if (!f) return;
      const text = await new Promise(res => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(''); r.readAsText(f); });
      try { const r = QuizMy.importJSON(text); alert('נטענו ' + r.added + ' סטים חדשים' + (r.replaced ? ' ועודכנו ' + r.replaced : '') + '.'); }
      catch (e) { alert('הקובץ לא נטען: ' + (e.message === 'not a question file' ? 'זה לא קובץ גיבוי של השאלות שלי.' : 'אין מספיק מקום בדפדפן או שהקובץ פגום.')); }
      render();
    };
    bar.append(fi);
    btn('⬆ טעינה מקובץ', 'blue', () => fi.click());
    btn('⬇ קובץ לאתר', 'gray', () => download('my_questions.js', QuizMy.bankJs(), 'text/javascript;charset=utf-8')).title = 'קובץ quiz/banks/my_questions.js: אם שמים אותו באתר, הסטים מופיעים בכל מחשב';
    app.append(bar);
    if (!all.length) { app.append(el('p', 'center muted', 'עוד אין סטים. לחצו על <b>➕ סט חדש</b> כדי להתחיל.')); return; }
    const s = curSet();
    if (editing != null && (editing === 'new' || s.questions[editing])) return app.append(editor(s));
    editing = null;
    list(s);
  }

  // ---------- list of questions in a set ----------
  function list(s) {
    const head = el('div', 'row'); head.style.justifyContent = 'space-between';
    head.append(el('h2', '', s.questions.length + ' שאלות בסט'));
    const add = el('button', 'btn green', '➕ שאלה חדשה'); add.onclick = () => { editing = 'new'; render(); };
    head.append(add); app.append(head);
    const box = el('div', 'edlist');
    s.questions.forEach((q, i) => {
      const it = el('div', 'edit-row');
      it.append(txt('b', 'num', (i + 1) + '.'));
      const body = el('div', 'body');
      body.append(QuizUI.fmt(el('div', 'qq', safe(q.q))));
      const ans = el('div', 'muted small');
      q.a.forEach((a, k) => { const sp = el('span', k === q.c ? 'ok' : '', (q.a.length === 2 && q.a[0] === 'נכון' ? '' : LETTERS[k] + ') ') + safe(a)); ans.append(QuizUI.fmt(sp)); });
      body.append(ans);
      if (q.img) { const im = el('img', 'thumb'); im.src = q.img; im.alt = ''; body.append(im); }
      it.append(body);
      const tools = el('div', 'tools');
      const t = (label, title, fn, dis) => { const b = el('button', 'btn small gray', label); b.title = title; b.disabled = !!dis; b.onclick = fn; tools.append(b); };
      t('✏️', 'עריכה', () => { editing = i; render(); });
      t('⬆', 'למעלה', () => { move(s, i, -1); }, i === 0);
      t('⬇', 'למטה', () => { move(s, i, 1); }, i === s.questions.length - 1);
      t('📄', 'שכפול', () => { s.questions.splice(i + 1, 0, JSON.parse(JSON.stringify(q))); store(s); render(); });
      t('🗑', 'מחיקה', () => { if (!confirm('למחוק את שאלה ' + (i + 1) + '?')) return; s.questions.splice(i, 1); store(s); render(); });
      it.append(tools); box.append(it);
    });
    if (!s.questions.length) box.append(el('p', 'center muted', 'הסט ריק. לחצו על <b>➕ שאלה חדשה</b>.'));
    app.append(box);
  }
  function move(s, i, d) { const q = s.questions.splice(i, 1)[0]; s.questions.splice(i + d, 0, q); store(s); render(); }
  function store(s) {
    try { QuizMy.save(s); return true; }
    catch (e) { alert('אין מספיק מקום בדפדפן לשמור. כדאי להקטין או למחוק תמונות, או לשמור גיבוי ולמחוק סטים ישנים.'); return false; }
  }

  // ---------- one question ----------
  function rte(html, cls, oneLine, label) {
    const d = el('div', 'rte ' + (cls || '')); d.contentEditable = 'true'; d.dir = 'rtl'; d.innerHTML = safe(html || '');
    d.setAttribute('role', 'textbox'); d.setAttribute('aria-label', label || ''); if (!oneLine) d.setAttribute('aria-multiline', 'true');
    d.addEventListener('focus', () => { lastRte = d; });
    d.addEventListener('input', changed);
    d.addEventListener('paste', e => {
      const items = [...(e.clipboardData && e.clipboardData.items || [])];
      const imgItem = items.find(x => x.kind === 'file' && /^image\//.test(x.type));
      e.preventDefault();
      if (imgItem) { setImage(imgItem.getAsFile()); return; }
      const t = (e.clipboardData.getData('text/plain') || '').replace(oneLine ? /\s*\n\s*/g : /\r/g, oneLine ? ' ' : '');
      document.execCommand('insertText', false, t);
    });
    if (oneLine) d.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
    return d;
  }
  let savedRange = null;
  document.addEventListener('selectionchange', () => {
    const sel = getSelection(); if (!sel.rangeCount) return;
    const r = sel.getRangeAt(0), n = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    const box = n && n.closest && n.closest('.rte'); if (box) { lastRte = box; savedRange = r.cloneRange(); }
  });
  function html(d) {
    let h = safe(d.innerHTML).replace(/&nbsp;/g, ' ');
    h = h.replace(/<div>(<br>)?<\/div>/g, '<br>').replace(/<div>/g, '<br>').replace(/<\/div>/g, '');
    return h.replace(/^(\s|<br>)+|(\s|<br>)+$/g, '').trim();
  }
  function insert(text) {
    const d = lastRte && lastRte.isConnected ? lastRte : form && form.q;
    if (!d) return;
    d.focus();
    // put the caret back where it was before a button or the formula window took the focus
    if (savedRange && d.contains(savedRange.startContainer)) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }
    if (!document.execCommand('insertText', false, text)) d.append(text);
    changed();
  }
  function editor(s) {
    const isNew = editing === 'new';
    const src = isNew ? { q: '', a: ['', '', '', ''], c: 0, e: '' } : JSON.parse(JSON.stringify(s.questions[editing]));
    const tf = src.a.length === 2 && src.a[0] === 'נכון' && src.a[1] === 'לא נכון';
    form = { type: tf ? 'tf' : 'mc', img: src.img || '', c: src.c || 0, t: src.t || 0 };
    const wrap = el('div', 'edform');
    wrap.append(el('h2', '', isNew ? '➕ שאלה חדשה' : '✏️ עריכת שאלה ' + (editing + 1)));
    // type
    const types = el('div', 'row');
    const tMc = el('button', 'btn small', '🔘 בחירה מ-2 עד 4 תשובות'), tTf = el('button', 'btn small', '🤔 נכון / לא נכון');
    const paintTypes = () => { tMc.className = 'btn small ' + (form.type === 'mc' ? 'blue' : 'gray'); tTf.className = 'btn small ' + (form.type === 'tf' ? 'blue' : 'gray'); };
    tMc.onclick = () => { if (form.type === 'mc') return; form.type = 'mc'; form.c = 0; drawAnswers(['', '', '', '']); paintTypes(); changed(); };
    tTf.onclick = () => { if (form.type === 'tf') return; form.type = 'tf'; form.c = 0; drawAnswers(['נכון', 'לא נכון']); paintTypes(); changed(); };
    paintTypes(); types.append(tMc, tTf); wrap.append(types);
    // toolbar for all text fields
    wrap.append(toolbar());
    wrap.append(el('label', 'lbl', 'השאלה'));
    form.q = rte(src.q, 'big', false, 'השאלה'); wrap.append(form.q);
    // picture
    wrap.append(el('label', 'lbl', 'תמונה (לא חובה)'));
    const imgBox = el('div', 'imgbox'); wrap.append(imgBox);
    const fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.hidden = true; fi.onchange = () => { if (fi.files[0]) setImage(fi.files[0]); fi.value = ''; };
    form.drawImg = () => {
      imgBox.textContent = '';
      if (form.img) { const im = el('img', 'thumb big'); im.src = form.img; im.alt = ''; imgBox.append(im); }
      const b1 = el('button', 'btn small blue', form.img ? '🖼 החלפת תמונה' : '🖼 הוספת תמונה'); b1.onclick = () => fi.click();
      imgBox.append(b1, fi);
      if (form.img) { const b2 = el('button', 'btn small red', '🗑 הסרת התמונה'); b2.onclick = () => { form.img = ''; form.drawImg(); changed(); }; imgBox.append(b2); }
      imgBox.append(el('span', 'muted small', 'אפשר גם להדביק תמונה (Ctrl+V) בתוך שדה השאלה.'));
    };
    form.drawImg();
    // answers
    wrap.append(el('label', 'lbl', 'התשובות · מסמנים את התשובה הנכונה בעיגול'));
    const ansBox = el('div', 'ansbox'); wrap.append(ansBox);
    function drawAnswers(list) {
      ansBox.textContent = ''; form.ans = [];
      list.forEach((a, i) => {
        const r = el('div', 'ansrow c' + (form.type === 'tf' ? (i ? 0 : 3) : i));
        const rb = el('input'); rb.type = 'radio'; rb.name = 'right'; rb.checked = i === form.c; rb.title = 'התשובה הנכונה';
        rb.onchange = () => { form.c = i; changed(); };
        r.append(rb, txt('b', 'lt', form.type === 'tf' ? (i ? '✗' : '✓') : LETTERS[i]));
        if (form.type === 'tf') { const f = txt('span', 'tfl', a); r.append(f); form.ans.push({ fixed: a }); }
        else {
          const f = rte(a, 'one', true, 'תשובה ' + LETTERS[i]); const dirOf = () => { f.dir = !f.textContent.trim() || /[\u0590-\u05FF]/.test(f.textContent) ? 'rtl' : 'ltr'; }; dirOf(); f.addEventListener('input', dirOf); r.append(f); form.ans.push(f);
          if (list.length > 2) { const del = el('button', 'btn small gray', '🗑'); del.title = 'הסרת התשובה'; del.onclick = () => { const cur = readAnswers(); cur.splice(i, 1); if (form.c >= cur.length || form.c === i) form.c = 0; else if (form.c > i) form.c--; drawAnswers(cur); changed(); }; r.append(del); }
        }
        ansBox.append(r);
      });
      if (form.type === 'mc' && list.length < 4) { const add = el('button', 'btn small gray', '➕ תשובה'); add.onclick = () => { const cur = readAnswers(); cur.push(''); drawAnswers(cur); }; ansBox.append(add); }
    }
    const readAnswers = () => form.ans.map(f => f.fixed != null ? f.fixed : html(f));
    form.readAnswers = readAnswers;
    drawAnswers(form.type === 'tf' ? ['נכון', 'לא נכון'] : src.a.concat(['', '', '', '']).slice(0, Math.max(2, src.a.length)));
    // explanation and time
    wrap.append(el('label', 'lbl', 'הסבר (מופיע אחרי שחושפים את התשובה)'));
    form.e = rte(src.e, '', false, 'הסבר'); wrap.append(form.e);
    const tr = el('div', 'row');
    tr.append(el('label', 'lbl', 'זמן לשאלה'));
    const ts = el('select');
    TIMES.forEach(t => { const o = el('option'); o.value = t; o.textContent = t ? t + ' שניות' : 'כמו במשחק'; if (t === form.t) o.selected = true; ts.append(o); });
    ts.onchange = () => { form.t = +ts.value; };
    tr.append(ts); wrap.append(tr);
    // preview
    wrap.append(el('h2', '', '👀 כך זה ייראה על הלוח'));
    form.prev = el('div', 'edprev'); wrap.append(form.prev);
    form.err = el('p', 'err'); wrap.append(form.err);
    const act = el('div', 'row'); act.style.justifyContent = 'center';
    const sv = el('button', 'btn green big', '💾 שמירה'); sv.onclick = () => saveQ(s);
    const cn = el('button', 'btn gray big', 'ביטול'); cn.onclick = () => { editing = null; url(); render(); };
    act.append(sv, cn); wrap.append(act);
    const f = form; setTimeout(() => { if (form !== f) return; preview(); form.q.focus(); lastRte = form.q; }, 0);
    return wrap;
  }
  function url() { try { history.replaceState(null, '', location.pathname + '?' + keep()); } catch (e) { } }
  const keep = () => { const p = new URLSearchParams(location.search); p.delete('q'); p.set('set', cur); return p.toString(); };
  function toolbar() {
    const tb = el('div', 'tb');
    const b = (label, title, fn) => { const x = el('button', 'btn small gray', label); x.title = title; x.onmousedown = e => e.preventDefault(); x.onclick = fn; tb.append(x); return x; };
    b('<b>B</b>', 'מודגש', () => { document.execCommand('bold'); changed(); });
    b('x<sub>2</sub>', 'כתב תחתי', () => { document.execCommand('subscript'); changed(); });
    b('x<sup>2</sup>', 'כתב עילי', () => { document.execCommand('superscript'); changed(); });
    b('∑ נוסחה', 'הוספת נוסחה', () => formula());
    const sy = b('Ω סמלים', 'סמלים', () => pop.classList.toggle('hidden'));
    const pop = el('div', 'sympop hidden');
    SYMBOLS.forEach(c => { const x = el('button', 'sym', c); x.onmousedown = e => e.preventDefault(); x.onclick = () => insert(c); pop.append(x); });
    tb.append(pop);
    return tb;
  }
  function formula() {
    const keepRte = lastRte;
    const ov = el('div', 'modal'), box = el('div', 'mbox');
    box.append(el('h2', '', '∑ נוסחה'), el('p', 'muted small', 'כותבים בשפת LaTeX, כמו ב-Wayground. דוגמאות: <bdi>v = v_0 + at</bdi> · <bdi>\\frac{1}{2}mv^2</bdi> · <bdi>F = k\\frac{q_1 q_2}{r^2}</bdi>'));
    const ta = el('textarea', 'ltx'); ta.dir = 'ltr'; ta.rows = 3; ta.placeholder = 'E_k = \\frac{1}{2}mv^2';
    const tpl = el('div', 'tpl');
    TEMPLATES.forEach(([l, t]) => { const x = el('button', 'btn small gray', ''); x.textContent = l; x.onclick = () => { const p = ta.selectionStart; ta.value = ta.value.slice(0, p) + t + ta.value.slice(ta.selectionEnd); ta.focus(); ta.selectionStart = ta.selectionEnd = p + t.length; show(); }; tpl.append(x); });
    const pv = el('div', 'fprev');
    const show = () => { pv.textContent = ta.value.trim() ? '$' + ta.value.trim().replace(/\$/g, '') + '$' : ''; QuizUI.fmt(pv); };
    ta.oninput = show;
    QuizUI.loadKatex().then(show).catch(() => { pv.textContent = 'לא הצלחתי לטעון את תצוגת הנוסחאות. בדקו את החיבור לאינטרנט.'; });
    const act = el('div', 'row'); act.style.justifyContent = 'center';
    const ok = el('button', 'btn green', 'הוספה'); const no = el('button', 'btn gray', 'ביטול');
    ok.onclick = () => { const t = ta.value.trim().replace(/\$/g, ''); ov.remove(); lastRte = keepRte; if (t) insert(' $' + t + '$ '); };
    no.onclick = () => ov.remove();
    act.append(ok, no);
    box.append(ta, tpl, pv, act); ov.append(box); document.body.append(ov);
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ta.focus();
  }
  // pictures: shrink to at most 1000 × 800 so they fit the browser storage and load fast on phones
  async function setImage(file) {
    if (!file || !/^image\//.test(file.type)) return;
    const asData = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    try {
      let url = await asData(file);
      if (!/svg|gif/.test(file.type)) {
        const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        const k = Math.min(1, 1000 / im.width, 800 / im.height);
        const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
        const png = cv.toDataURL('image/png'), jpg = cv.toDataURL('image/jpeg', .85);
        url = png.length < jpg.length * 1.3 ? png : jpg;
      }
      if (url.length > 900000) { alert('התמונה גדולה מדי גם אחרי הקטנה. נסו תמונה קטנה יותר.'); return; }
      form.img = url; form.drawImg(); changed();
    } catch (e) { alert('לא הצלחתי לקרוא את התמונה.'); }
  }
  let tmr = null;
  function changed() { clearTimeout(tmr); tmr = setTimeout(preview, 200); }
  function current() {
    return { q: html(form.q), a: form.readAnswers(), c: form.c, e: html(form.e), img: form.img, t: form.t };
  }
  function preview() {
    if (!form || !form.prev.isConnected) return;
    const x = current();
    form.prev.textContent = '';
    const qt = el('div', 'qtext', x.q || '<span class="muted">כאן תופיע השאלה</span>');
    if (x.img) { const im = el('img', 'qimg'); im.src = x.img; im.alt = ''; qt.append(im); }
    form.prev.append(qt);
    const tiles = el('div', 'tiles');
    x.a.forEach((a, i) => {
      const d = el('div', 'tile c' + (form.type === 'tf' ? (i ? 0 : 3) : i) + (i === x.c ? ' right' : ' dim'));
      d.append(txt('span', 'lt', form.type === 'tf' ? (i ? '✗' : '✓') : LETTERS[i]), el('span', 'tx', a || '<span class="muted">…</span>'));
      d.lastChild.dir = /[\u0590-\u05FF]/.test(d.lastChild.textContent) ? 'rtl' : 'ltr';
      tiles.append(d);
    });
    form.prev.append(tiles);
    if (x.e) form.prev.append(el('div', 'why', '<b>💡 הסבר: </b>' + x.e));
    form.prev.querySelectorAll('.qtext,.why,.tile .tx').forEach(QuizUI.fmt);
  }
  function saveQ(s) {
    const x = current();
    const errs = [];
    if (!x.q.replace(/<[^>]+>/g, '').trim() && !x.img) errs.push('חסר טקסט לשאלה.');
    if (x.q.length > 3900) errs.push('השאלה ארוכה מדי.');
    const filled = x.a.filter(a => a.replace(/<[^>]+>/g, '').trim());
    if (filled.length < 2) errs.push('צריך לפחות שתי תשובות.');
    if (!(x.a[x.c] || '').replace(/<[^>]+>/g, '').trim()) errs.push('התשובה שסימנתם כנכונה ריקה.');
    if (errs.length) { form.err.textContent = errs.join(' '); return; }
    // empty answers are dropped; the right one keeps its mark
    const right = x.a[x.c]; const a = x.a.filter(v => v.replace(/<[^>]+>/g, '').trim());
    const q = QuizMy.clean({ q: x.q || ' ', a, c: a.indexOf(right), e: x.e, img: x.img, t: x.t });
    if (!q) { form.err.textContent = 'השאלה לא תקינה.'; return; }
    if (editing === 'new') s.questions.push(q); else s.questions[editing] = q;
    if (!store(s)) return;
    editing = null; form = null;
    url();
    render();
  }
  render();
})();
