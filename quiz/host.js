// מסך המורה של הקוויז החי
(function () {
  const { el, txt, safe, sfx, soundButton, download, LETTERS, rnd } = QuizUI;
  const C = QuizCore;
  const app = document.getElementById('app');
  const LS = { game: 'quiz-host-game', prev: 'quiz-host-prev', opts: 'quiz-host-opts', hw: 'quiz-host-hw' };
  const hwList = () => { try { return JSON.parse(localStorage.getItem(LS.hw) || '[]'); } catch (e) { return []; } };
  const hwSave = a => localStorage.setItem(LS.hw, JSON.stringify(a.slice(0, 40)));
  const fmtDue = ms => new Date(ms).toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  const GUIDE = 'https://github.com/bagrut100/ilya/blob/main/quiz/FIREBASE_SETUP_RU.md';
  let net, code = null, G = blank(), key = null, subs = [], ansSub = null, liveAnswers = {}, revealing = -1;
  let lastJoined = 0, lastAnswered = 0, qrLib = null, endDrawn = false, hostRes = {}, gradeChain = Promise.resolve(), bots = [], lastTickSec = null;
  function blank() { return { meta: null, state: null, qs: [], players: {}, scores: {}, banned: {} }; }
  const P = p => 'games/' + code + (p ? '/' + p : '');
  const limits = () => G.qs.map(q => (q.t || 30) * 1000);

  // ---------- start ----------
  async function init() {
    soundButton();
    app.textContent = '';
    app.append(txt('p', 'center muted', 'מתחבר…'));
    try { net = await QuizNet.connect(); }
    catch (e) {
      app.textContent = '';
      const b = el('div', 'banner', 'אין חיבור ל-Firebase: ' + txt('span', '', e.message || String(e)).outerHTML +
        '<br>בדקו את ההגדרות בקובץ <bdi>firebase-config.js</bdi> ושאנונימי מופעל ב-Authentication.');
      app.append(b, el('p', 'center', '<a href="?demo=1">פתח במצב הדגמה מקומי</a>'));
      return;
    }
    setup();
  }

  // ---------- setup screen ----------
  const opts = Object.assign({ title: 'קוויז בפיזיקה', mode: 'live', t: 30, n: 10, shuffleAnswers: true, randomOrder: true, src: [] },
    JSON.parse(localStorage.getItem(LS.opts) || '{}'));
  let preview = [];
  async function setup() {
    app.textContent = '';
    app.append(el('h1', '', '🎮 קוויז חי – מסך המורה'));
    if (net.mode === 'local') app.append(el('div', 'banner',
      '<b>מצב הדגמה.</b> Firebase עוד לא מחובר, ולכן המשחק עובד רק בין כרטיסיות של הדפדפן הזה. ' +
      'אפשר לנסות: ליצור משחק, להוסיף תלמידים מדומים או לפתוח מסך תלמיד בכרטיסייה נוספת. ' +
      '<a target="_blank" rel="noopener" href="' + GUIDE + '">הוראות חיבור</a>'));
    // resume
    const old = localStorage.getItem(LS.game);
    if (old) {
      try {
        const [h, st] = await Promise.all([net.get('games/' + old + '/host'), net.get('games/' + old + '/state')]);
        if (h === net.uid && st && st.status !== 'end') {
          const p = el('div', 'panel row');
          p.append(txt('span', '', 'יש משחק פתוח עם הקוד ' + old + '.'));
          const b = el('button', 'btn green', 'המשך את המשחק'); b.onclick = () => openGame(old);
          p.append(b); app.append(p);
        } else if (h === net.uid && st && st.status === 'end') {
          // the last game is over, but its results are still on the server until a new game is made
          const p = el('div', 'panel row');
          p.append(txt('span', '', 'המשחק האחרון (קוד ' + old + ') הסתיים. התוצאות שלו נשמרות עד שתיצרו משחק חדש.'));
          const b = el('button', 'btn yellow', '📊 תוצאות המשחק האחרון'); b.onclick = () => openGame(old);
          p.append(b); app.append(p);
        }
      } catch (e) { }
    }
    hwPanel();
    const pnl = el('div', 'panel');
    const title = field('שם המשחק', 'input'); title.input.value = opts.title; title.input.maxLength = 60;
    pnl.append(title.box);
    // mode
    pnl.append(el('h2', '', 'איך משחקים?'));
    const modes = el('div', 'row');
    [['live', '🎤 בקצב המורה', 'כולם עונים על אותה שאלה, הטבלה על הלוח אחרי כל שאלה'], ['self', '🏃 כל אחד בקצב שלו', 'כל תלמיד מתקדם לבד, ואתם רואים טבלה חיה'], ['hw', '📝 משימה לבית', 'שולחים קישור, כל תלמיד עונה מתי שנוח לו עד תאריך הסיום. המשימות הקודמות נשמרות']]
      .forEach(([m, name, desc]) => {
        const b = el('button', 'btn ' + (opts.mode === m ? 'blue' : 'gray'), name + '<div class="small" style="font-weight:normal">' + desc + '</div>');
        b.onclick = () => { opts.mode = m; save(); setup(); }; modes.append(b);
      });
    pnl.append(modes);
    const r = el('div', 'row');
    const tsel = field('זמן לשאלה', 'select', [10, 15, 20, 30, 45, 60, 90, 120].map(v => [v, v + ' שניות']));
    tsel.input.value = opts.t; tsel.input.onchange = () => { opts.t = +tsel.input.value; save(); };
    const nsel = field('מספר שאלות', 'select', [5, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100].map(v => [v, v]));
    nsel.input.value = opts.n; nsel.input.onchange = () => { opts.n = +nsel.input.value; save(); pick(); };
    r.append(tsel.box, nsel.box);
    if (opts.mode === 'hw') {
      const due = field('להגיש עד', 'input'); due.input.type = 'datetime-local';
      if (!opts.due || new Date(opts.due) < new Date()) { const d = new Date(Date.now() + 7 * 864e5); d.setHours(22, 0, 0, 0); opts.due = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
      due.input.value = opts.due; due.input.onchange = () => { opts.due = due.input.value; save(); };
      r.append(due.box);
    }
    pnl.append(r);
    pnl.append(check('ערבב את סדר התשובות', 'shuffleAnswers'), check('שאלות בסדר אקראי', 'randomOrder', pick));
    title.input.oninput = () => { opts.title = title.input.value; save(); };
    app.append(pnl);

    // sources: subject -> topic -> up to three kinds of questions
    const sp = el('div', 'panel');
    const eh = el('div', 'row'); eh.style.justifyContent = 'space-between';
    const ed = el('a', 'btn gray small', '✏️ עורך השאלות שלי'); ed.href = 'editor.html' + location.search;
    eh.append(el('h2', '', 'מאיפה השאלות?'), ed); sp.append(eh);
    const srcs = QuizBanks.sources(), byId = {}; srcs.forEach(s => { byId[s.id] = s; });
    opts.src = opts.src.filter(id => byId[id]);
    const n = id => (byId[id] && byId[id].n) || 0;
    const allTotal = srcs.reduce((a, s) => a + (s.n || 0), 0);
    sp.append(el('p', 'muted small', 'לכל נושא יש עד שלושה סוגי שאלות: <b>📘 מושגים</b> (שאלות קצרות מתרגול המושגים), ' +
      '<b>📝 מבחן</b> (שאלות המבחן של היחידה, חלקן עם גרף) ו-<b>🤔 נכון / לא נכון</b>. המספר הוא כמות השאלות. ' +
      'סה״כ באתר: <b>' + allTotal + '</b> שאלות.'));
    const sel = txt('p', 'selinfo', '');
    sp.append(sel);
    const boxes = []; // {ids, cb}
    const isOn = ids => ids.length && ids.every(id => opts.src.includes(id));
    function setIds(ids, on) { opts.src = opts.src.filter(x => !ids.includes(x)); if (on) opts.src.push(...ids); }
    function refresh() {
      boxes.forEach(b => { b.cb.checked = isOn(b.ids); if (b.part) { const k = b.ids.filter(id => opts.src.includes(id)).length; b.cb.indeterminate = k > 0 && k < b.ids.length; } });
      const picked = opts.src.reduce((a, id) => a + n(id), 0);
      sel.textContent = opts.src.length ? 'סימנתם ' + picked + ' שאלות. מהן ייבחרו ' + Math.min(opts.n, picked) + ' למשחק.' : 'סמנו נושא אחד או יותר.';
    }
    function chip(ids, label, cls, part) {
      const lab = el('label', 'pk ' + (cls || '')); const cb = el('input'); cb.type = 'checkbox';
      cb.onchange = () => { setIds(ids, cb.checked); save(); refresh(); pick(); };
      lab.append(cb, el('span', '', label)); boxes.push({ ids, cb, part }); return lab;
    }
    const groups = [];
    const my = srcs.filter(s => s.kind === 'my');
    if (my.length) groups.push({ name: '✍️ השאלות שלי', rows: my.map(s => ({ name: s.name, u: null, t: null, b: [], my: s.id })) });
    QuizBanks.topics().forEach(tp => {
      let g = groups.find(x => x.name === tp.group); if (!g) groups.push(g = { name: tp.group, rows: [] });
      g.rows.push(tp);
    });
    groups.forEach(g => {
      const ids = { u: [], t: [], b: [], my: [] };
      g.rows.forEach(r => { if (r.u) ids.u.push(r.u); if (r.t) ids.t.push(r.t); ids.b.push(...r.b); if (r.my) ids.my.push(r.my); });
      const all = [...ids.u, ...ids.t, ...ids.b, ...ids.my];
      const total = all.reduce((a, id) => a + n(id), 0);
      const d = el('details', 'grp'); d.open = all.some(id => opts.src.includes(id));
      d.append(el('summary', '', '<b>' + g.name + '</b> <span class="muted small">· ' + g.rows.length + ' נושאים · ' + total + ' שאלות</span>'));
      const head = el('div', 'trow thead');
      head.append(chip(all, 'הכל בתחום', 'allg', true));
      [['u', '📘 כל המושגים'], ['t', '📝 כל המבחנים'], ['b', '🤔 כל נכון/לא נכון']].forEach(([k, l]) => {
        if (ids[k].length) head.append(chip(ids[k], l + ' (' + ids[k].reduce((a, id) => a + n(id), 0) + ')', 'col', true));
      });
      d.append(head);
      g.rows.forEach(r => {
        const row = el('div', 'trow');
        row.append(txt('span', 'tname', r.name));
        const cells = el('span', 'tcells');
        if (r.my) cells.append(chip([r.my], '✍️ ' + n(r.my)));
        cells.append(r.u ? chip([r.u], '📘 ' + n(r.u)) : el('span', 'pk empty', ''));
        cells.append(r.t ? chip([r.t], '📝 ' + n(r.t)) : el('span', 'pk empty', ''));
        cells.append(r.b.length ? chip(r.b, '🤔 ' + r.b.reduce((a, id) => a + n(id), 0)) : el('span', 'pk empty', ''));
        row.append(cells); d.append(row);
      });
      sp.append(d);
    });
    app.append(sp);

    const pv = el('div', 'panel');
    pv.append(el('h2', '', 'השאלות שנבחרו'));
    const info = txt('p', 'muted', ''); const list = el('div', 'list');
    const btns = el('div', 'row'); btns.style.marginTop = '10px';
    const again = el('button', 'btn gray', '🔀 בחר אחרות'); again.onclick = pick;
    const go = el('button', 'btn green big', 'צור משחק ←');
    go.onclick = async () => { go.disabled = true; try { await createGame(); } catch (e) { go.disabled = false; alert('לא הצלחתי ליצור משחק: ' + (e.message || e)); } };
    btns.append(again, go); pv.append(info, list, btns); app.append(pv);
    app.append(el('p', 'center', '<a href="../games/index.html">← למשחקים</a>'));

    async function pick() {
      const pool = [];
      for (const id of opts.src) {
        try { (await QuizBanks.load(id)).forEach((q, k) => pool.push(Object.assign({ src: (byId[id] || {}).name || '' }, q, /^loc:/.test(id) ? { loc: { set: id.slice(4), i: k } } : {}))); } catch (e) { }
      }
      preview = (opts.randomOrder ? C.shuffle(pool) : pool).slice(0, Math.min(opts.n, 100));
      draw(); refresh();
    }
    function draw() {
      list.textContent = '';
      info.textContent = preview.length ? preview.length + ' שאלות. אפשר להוריד שאלה עם ✕.' : 'סמנו לפחות נושא אחד.';
      go.disabled = !preview.length; again.disabled = !opts.src.length;
      preview.forEach((q, i) => {
        const it = el('div', 'it');
        const x = el('button', '', '✕'); x.title = 'הסר'; x.onclick = () => { preview.splice(i, 1); draw(); };
        // ✏️ a site question is copied to my sets and opened in the editor; the site's own files stay as they are
        const ed = el('button', 'edq', '✏️'); ed.title = 'ערוך (עותק בשאלות שלי)';
        ed.onclick = () => {
          if (!window.QuizMy) return;
          const r = q.src && /^✏️ /.test(q.src) && q.loc ? q.loc : QuizMy.copyToEdited(q);
          if (!r) return;
          if (!opts.src.includes('loc:' + r.set)) { opts.src.push('loc:' + r.set); save(); }
          location.href = 'editor.html' + (location.search ? location.search + '&' : '?') + 'set=' + encodeURIComponent(r.set) + '&q=' + r.i;
        };
        it.append(x, ed, txt('span', 'tg', q.type === 'tf' ? 'נ/ל' : 'בחירה'), QuizUI.fmt(el('span', '', (i + 1) + '. ' + q.q + (q.img ? ' 📈' : ''))), txt('span', 'muted small', ' · ' + (q.src || '')));
        list.append(it);
      });
    }
    pick();
  }
  function save() { localStorage.setItem(LS.opts, JSON.stringify(opts)); }
  function field(label, kind, options) {
    const box = el('label', 'field'); box.append(txt('span', '', label));
    const input = document.createElement(kind);
    if (options) options.forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; input.append(o); });
    box.append(input); return { box, input };
  }
  function check(label, k, after) {
    const lab = el('label', 'src'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = !!opts[k];
    cb.onchange = () => { opts[k] = cb.checked; save(); after && after(); };
    lab.append(cb, txt('span', '', label)); return lab;
  }

  function copyText(s, btn) {
    const ok = () => { const o = btn.textContent; btn.textContent = '✔ הועתק'; setTimeout(() => { btn.textContent = o; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(s).then(ok, () => prompt('העתיקו:', s)); else prompt('העתיקו:', s);
  }
  function hwPanel() {
    const L = hwList(); if (!L.length) return;
    const p = el('div', 'panel');
    p.append(el('h2', '', '📝 המשימות לבית שלי'));
    const t = el('table', 'board white');
    t.append(el('tr', '', '<th>משימה</th><th>קוד</th><th>עד</th><th>הגישו</th><th></th>'));
    L.forEach(x => {
      const tr = el('tr'); const cnt = el('td', '', '…');
      tr.append(txt('td', '', x.title), el('td', '', '<b style="direction:ltr">' + x.c + '</b>'),
        el('td', 'small', fmtDue(x.due) + (Date.now() > x.due ? ' <span class="muted">(נסגרה)</span>' : '')), cnt);
      const td = el('td');
      const o = el('button', 'btn yellow small', '📊 תוצאות'); o.onclick = () => openGame(x.c);
      const d = el('button', 'btn gray small', '🗑'); d.title = 'מחיקה מהשרת';
      d.onclick = async () => { if (!confirm('למחוק את המשימה "' + x.title + '" ואת כל התשובות? כדאי להוריד CSV קודם.')) return;
        try { if ((await net.get('games/' + x.c + '/host')) === net.uid) await net.remove('games/' + x.c); } catch (e) { }
        hwSave(hwList().filter(y => y.c !== x.c)); setup(); };
      td.append(o, d); tr.append(td); t.append(tr);
      net.get('games/' + x.c + '/players').then(pl => { cnt.textContent = pl ? Object.keys(pl).length : (pl === null ? '0' : '–'); }).catch(() => { cnt.textContent = '–'; });
    });
    p.append(t); app.append(p);
  }

  // ---------- create / open ----------
  async function createGame() {
    let c;
    for (let i = 0; i < 6; i++) { c = C.code(); if (!(await net.get('games/' + c + '/host'))) break; }
    const built = C.build(preview, { shuffleAnswers: opts.shuffleAnswers, t: opts.t });
    const qs = built.qs.map(q => ({ q: q.q, a: q.a, type: q.type, t: q.t, img: q.img || '' }));
    const hw = opts.mode === 'hw', due = hw ? (new Date(opts.due).getTime() || Date.now() + 7 * 864e5) : 0;
    const meta = { title: (opts.title || 'קוויז').slice(0, 60), mode: hw ? 'self' : opts.mode, n: qs.length, created: QuizNet.TS };
    if (hw) { meta.hw = true; meta.due = due; }
    await net.set('games/' + c, {
      host: net.uid, meta,
      state: hw ? { status: 'running', qi: -1, startedAt: QuizNet.TS } : { status: 'lobby', qi: -1 },
      qs, key: { k: built.key, e: built.qs.map(q => q.e || '') },
    });
    if (hw) { // homework stays on the server next to the older ones, until the teacher deletes it
      hwSave([{ c, title: meta.title, due, n: qs.length, at: Date.now() }].concat(hwList().filter(x => x.c !== c)));
      return openGame(c);
    }
    // the teacher's older games are not needed any more (homework is kept)
    const prev = JSON.parse(localStorage.getItem(LS.prev) || '[]').filter(x => x !== c);
    for (const p of prev) { try { if ((await net.get('games/' + p + '/host')) === net.uid) await net.remove('games/' + p); } catch (e) { } }
    localStorage.setItem(LS.prev, JSON.stringify([c]));
    localStorage.setItem(LS.game, c);
    openGame(c);
  }
  async function openGame(c) {
    subs.forEach(f => f()); subs = []; if (ansSub) ansSub(); ansSub = null;
    code = c; G = blank(); key = await net.get(P('key')); key = { k: C.list(key && key.k), e: C.list(key && key.e) }; hostRes = {}; revealing = -1; endDrawn = false;
    localStorage.setItem(LS.game, c);
    const loaded = new Set();
    const watch = (k, def) => subs.push(net.on(P(k), v => { G[k] = v == null ? def : k === 'qs' ? C.questions(v) : v; loaded.add(k); if (loaded.size >= 6) render(); }));
    watch('meta', null); watch('state', null); watch('qs', []); watch('players', {}); watch('scores', {}); watch('banned', {});
    const st = await net.get(P('state'));
    if (st && st.status === 'running') selfGrading();
    if (st && st.status === 'question') watchAnswers(st.qi);
  }
  function watchAnswers(qi) {
    if (ansSub) ansSub(); liveAnswers = {};
    ansSub = net.on(P('answers/' + qi), v => { liveAnswers = v || {}; render(); });
  }

  // ---------- rendering ----------
  let lastView = '', lastSig = '';
  function render() { render0(); app.querySelectorAll('.qtext,.why,.tile .tx').forEach(QuizUI.fmt); }
  function render0() {
    if (!G.meta || !G.state) return;
    const s = G.state.status, view = s + ':' + G.state.qi;
    if (s === 'end') return finish();
    endDrawn = false;
    if (s === 'lobby') return lobby();
    if (s === 'question') return question(view !== lastView);
    // reveal and board are drawn from scores, so redraw only when they or the players change
    // (late answers after the reveal must not redraw the screen and restart the animation)
    const sig = view + '|' + JSON.stringify(G.scores || {}) + '|' + nPlayers();
    if ((s === 'reveal' || s === 'board') && sig === lastSig) return;
    lastView = view; lastSig = sig;
    if (s === 'reveal') return reveal();
    if (s === 'board') return board();
    if (s === 'running') return selfBoard();
  }
  function header() {
    const h = el('div', 'row'); h.style.justifyContent = 'space-between';
    h.append(txt('b', '', G.meta.title), el('span', 'muted', 'קוד: <b style="color:#ffe082;font-size:22px;letter-spacing:2px">' + code + '</b> · ' + nPlayers() + ' משתתפים'));
    return h;
  }
  const nPlayers = () => Object.keys(G.players || {}).length;
  const joinUrl = () => new URL('index.html?code=' + code, location.href).href;
  const shortUrl = () => new URL('./', location.href).href.replace(/^https?:\/\//, '').replace(/\/$/, '');

  function lobby() {
    lastView = 'lobby';
    app.textContent = '';
    const w = el('div', 'center');
    w.append(el('h1', '', '📱 הצטרפו למשחק'), txt('div', 'muted', 'היכנסו לכתובת'), el('div', '', '<b style="font-size:24px;direction:ltr;display:inline-block">' + shortUrl() + '</b>'),
      txt('div', 'muted', 'והקלידו את הקוד'), txt('div', 'big-code', code));
    const qr = el('div', 'qr'); w.append(qr); drawQR(qr, joinUrl());
    app.append(w);
    const p = el('div', 'panel');
    const names = Object.entries(G.players || {}).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
    p.append(el('h2', '', '👥 ' + names.length + ' משתתפים' + (names.length ? ' <span class="muted small">(לחיצה על שם מוציאה מהמשחק)</span>' : '')));
    const chips = el('div', 'chips');
    if (names.length > lastJoined) sfx('join');
    lastJoined = names.length;
    names.forEach(([uid, pl]) => { const b = txt('button', 'chip pop', pl.name); b.onclick = () => kick(uid, pl.name); chips.append(b); });
    if (!names.length) chips.append(txt('span', 'muted', 'מחכים לתלמידים…'));
    p.append(chips); app.append(p);
    const r = el('div', 'row'); r.style.justifyContent = 'center';
    const st = el('button', 'btn green big', G.meta.mode === 'self' ? '▶ התחל (כל אחד בקצב שלו)' : '▶ התחל');
    st.disabled = !names.length; st.onclick = startGame; r.append(st);
    if (net.mode === 'local') {
      const b1 = el('button', 'btn gray', '🤖 הוסף 5 תלמידים מדומים'); b1.onclick = () => addBots(5);
      const b2 = el('a', 'btn gray', '📱 פתח מסך תלמיד'); b2.href = joinUrl(); b2.target = '_blank';
      r.append(b1, b2);
    }
    const nw = el('button', 'btn gray', 'משחק חדש'); nw.onclick = newGame; r.append(nw);
    app.append(r);
    app.append(txt('p', 'center muted small', G.meta.n + ' שאלות · ' + (G.meta.mode === 'self' ? 'כל אחד בקצב שלו' : 'בקצב המורה')));
  }
  async function kick(uid, name) {
    if (!confirm('להוציא את "' + name + '" מהמשחק?')) return;
    await net.update(P(), { ['banned/' + uid]: true, ['players/' + uid]: null });
  }
  function drawQR(box, url) {
    const go = () => { try { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { box.remove(); } };
    if (window.qrcode) return go();
    qrLib = qrLib || new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
      s.onload = res; s.onerror = rej; document.head.appendChild(s);
    });
    qrLib.then(go, () => box.remove());
  }
  async function startGame() {
    if (G.meta.mode === 'self') { await net.update(P('state'), { status: 'running', qi: -1, startedAt: QuizNet.TS }); selfGrading(); }
    else nextQuestion(0);
  }
  async function nextQuestion(i) {
    watchAnswers(i);
    await net.update(P('state'), { status: 'question', qi: i, qStart: QuizNet.TS });
  }

  // live question on the board
  function question(fresh) {
    const qi = G.state.qi, q = G.qs[qi]; if (!q) return;
    const answered = Object.keys(liveAnswers).filter(u => G.players[u]).length;
    if (!fresh && document.getElementById('ansCount')) {
      if (answered > lastAnswered) sfx('answerIn');
      lastAnswered = answered;
      document.getElementById('ansCount').textContent = answered + ' / ' + nPlayers() + ' ענו'; return;
    }
    lastView = 'question:' + qi; lastTickSec = null; lastAnswered = answered;
    app.textContent = '';
    app.append(header());
    const top = el('div', 'row'); top.style.justifyContent = 'space-between'; top.style.marginTop = '10px';
    top.append(txt('b', '', 'שאלה ' + (qi + 1) + ' מתוך ' + G.qs.length), el('span', 'timer', '<span id="tleft">' + q.t + '</span>'),
      el('b', '', '<span id="ansCount">' + answered + ' / ' + nPlayers() + ' ענו</span>'));
    app.append(top, el('div', 'bar', '<i id="tbar" style="width:100%"></i>'));
    const qt = el('div', 'qtext pop', q.q); if (q.img) qt.append(img(q.img)); app.append(qt);
    app.append(tiles(q));
    const r = el('div', 'row'); r.style.justifyContent = 'center'; r.style.marginTop = '14px';
    const b = el('button', 'btn gray', '⏹ עצור וחשוף תשובה'); b.onclick = () => revealQ(qi); r.append(b); app.append(r);
  }
  function img(src) {
    const i = el('img', 'qimg'); i.alt = '';
    // a drawing from a unit test: on the board make it about twice its own size, as wide as the card allows
    if (/^data:image\/svg/.test(src)) i.onload = () => { if (i.naturalWidth) i.style.width = 'min(100%,' + Math.round(i.naturalWidth * 1.9) + 'px)'; };
    i.src = src; return i;
  }
  function tiles(q, counts, right) {
    const t = el('div', 'tiles');
    q.a.forEach((a, i) => {
      const d = el('div', 'tile c' + (q.type === 'tf' ? (i ? 0 : 3) : i) + (right != null ? (i === right ? ' right' : ' dim') : ''));
      d.append(txt('span', 'lt', q.type === 'tf' ? (i ? '✗' : '✓') : LETTERS[i]), el('span', 'tx', a)); d.lastChild.dir = /[\u0590-\u05FF]/.test(d.lastChild.textContent) ? 'rtl' : 'ltr';
      if (counts) d.append(txt('span', 'cnt', counts[i] || 0));
      t.append(d);
    });
    return t;
  }
  // timer + auto reveal
  setInterval(() => {
    if (!G.state || G.state.status !== 'question' || !G.qs[G.state.qi]) return;
    const qi = G.state.qi, lim = G.qs[qi].t * 1000;
    const left = (G.state.qStart || net.now()) + lim - net.now();
    const sec = Math.max(0, Math.ceil(left / 1000));
    const tl = document.getElementById('tleft'), tb = document.getElementById('tbar');
    if (tl) tl.textContent = sec; if (tb) tb.style.width = Math.max(0, 100 * left / lim) + '%';
    if (sec !== lastTickSec) { lastTickSec = sec; if (sec <= 5 && sec > 0) sfx('tick'); }
    const answered = Object.keys(liveAnswers).filter(u => G.players[u]).length;
    if (left < -600 || (nPlayers() && answered >= nPlayers() && left < lim - 1000)) revealQ(qi);
  }, 250);

  async function revealQ(qi) {
    if (revealing === qi) return; revealing = qi;
    const ans = (await net.get(P('answers/' + qi))) || {};
    const L = limits(), up = {};
    const uids = new Set([...Object.keys(G.players || {}), ...Object.keys(ans)]);
    uids.forEach(uid => {
      const prev = (G.scores[uid] && G.scores[uid].res) || {};
      const res = {}; Object.entries(prev).forEach(([i, r]) => { res[i] = { c: r.c, ok: r.ok, ms: r.ms }; });
      const g = C.grade(ans[uid], G.state.qStart, L[qi], key.k[qi]) || { c: -1, ok: false, ms: L[qi] };
      res[qi] = { c: g.c, ok: g.ok, ms: g.ms };
      up['scores/' + uid] = C.totals(res, L);
    });
    up['reveal/' + qi] = { k: key.k[qi], e: key.e[qi] || '' };
    up['state/status'] = 'reveal';
    await net.update(P(), up);
    sfx('reveal');
  }
  function reveal() {
    const qi = G.state.qi, q = G.qs[qi];
    app.textContent = '';
    app.append(header());
    const counts = [0, 0, 0, 0]; let ok = 0, tot = 0;
    Object.values(G.scores || {}).forEach(s => { const r = s.res && s.res[qi]; if (r) { tot++; if (r.c >= 0) counts[r.c]++; if (r.ok) ok++; } });
    app.append(el('div', 'row', '<b>שאלה ' + (qi + 1) + ' מתוך ' + G.qs.length + '</b><span class="muted">' + ok + ' מתוך ' + tot + ' צדקו</span>'));
    const qt = el('div', 'qtext', q.q); if (q.img) qt.append(img(q.img)); app.append(qt);
    app.append(tiles(q, counts, key.k[qi]));
    if (key.e[qi]) app.append(el('div', 'why', '<b>💡 הסבר: </b>' + key.e[qi]));
    const r = el('div', 'row'); r.style.justifyContent = 'center'; r.style.marginTop = '14px';
    const b1 = el('button', 'btn blue big', '🏆 טבלה'); b1.onclick = () => net.update(P('state'), { status: 'board' });
    r.append(b1, nextBtn()); app.append(r);
  }
  function nextBtn() {
    const qi = G.state.qi, last = qi >= G.qs.length - 1;
    const b = el('button', 'btn green big', last ? '🏁 סיום' : 'שאלה הבאה ←');
    b.onclick = () => { b.disabled = true; last ? net.update(P('state'), { status: 'end' }) : nextQuestion(qi + 1); };
    return b;
  }
  function rows() {
    return C.rank(Object.entries(G.players || {}).map(([uid, p]) => Object.assign({ uid, name: p.name, score: 0, correct: 0, n: 0, best: 0, time: 0 }, G.scores[uid] || {})));
  }
  function board() {
    const qi = G.state.qi;
    app.textContent = '';
    app.append(header(), el('h1', '', '🏆 הטבלה אחרי שאלה ' + (qi + 1)));
    app.append(QuizBoard.picker(() => board()));
    const box = el('div'); app.append(box);
    QuizBoard.render(box, rows(), G.qs.length);
    const r = el('div', 'row'); r.style.justifyContent = 'center'; r.style.marginTop = '14px'; r.append(nextBtn()); app.append(r);
  }

  // ---------- self-paced ----------
  function selfGrading() {
    if (ansSub) ansSub();
    hostRes = {};
    Object.entries(G.scores || {}).forEach(([u, s]) => { hostRes[u] = {}; Object.entries(s.res || {}).forEach(([i, r]) => { hostRes[u][i] = { c: r.c, ok: r.ok, ms: r.ms }; }); });
    ansSub = net.onChild(P('answers'), (qi, map) => {
      Object.entries(map || {}).forEach(([uid, a]) => {
        if (hostRes[uid] && hostRes[uid][qi]) return;
        (hostRes[uid] = hostRes[uid] || {})[qi] = { pending: true };
        gradeChain = gradeChain.then(() => gradeOne(uid, +qi, a)).catch(e => console.warn(e));
      });
    });
  }
  async function gradeOne(uid, qi, a) {
    const L = limits();
    if (!hostRes[uid] || Object.keys(hostRes[uid]).length <= 1) { // host page was reloaded: pick up saved results first
      const saved = await net.get(P('scores/' + uid + '/res'));
      Object.entries(saved || {}).forEach(([i, r]) => { if (+i !== qi) hostRes[uid][i] = { c: r.c, ok: r.ok, ms: r.ms }; });
    }
    const start = await net.get(P('starts/' + uid + '/' + qi));
    const g = C.grade(a, start, L[qi], key.k[qi]);
    hostRes[uid][qi] = { c: g.c, ok: g.ok, ms: g.ms };
    const clean = {}; Object.entries(hostRes[uid]).forEach(([i, r]) => { if (!r.pending) clean[i] = r; });
    await net.update(P(), { ['scores/' + uid]: C.totals(clean, L), ['fb/' + uid + '/' + qi]: { k: key.k[qi], e: key.e[qi] || '' } });
  }
  function selfBoard() {
    const nAns = Object.values(G.scores || {}).reduce((s, x) => s + (x.n || 0), 0);
    if (lastView === 'running' && nAns > lastAnswered) sfx('answerIn');
    lastAnswered = nAns;
    lastView = 'running';
    app.textContent = '';
    app.append(header(), el('h1', '', G.meta.hw ? '📝 משימה לבית' : '🏃 כל אחד בקצב שלו'));
    if (G.meta.hw) {
      const open = !G.meta.due || net.now() < G.meta.due;
      const hp = el('div', 'panel center');
      hp.append(el('p', '', (open ? 'פתוחה עד <b>' : '<b>נסגרה</b> ב-<b>') + fmtDue(G.meta.due) + '</b>'),
        el('p', 'small', 'קישור לתלמידים: <b style="direction:ltr;display:inline-block">' + joinUrl() + '</b>'));
      const cp = el('button', 'btn blue', '📋 העתק קישור לקבוצה'); cp.onclick = () => copyText(joinUrl() + '\n' + G.meta.title + ' · להגיש עד ' + fmtDue(G.meta.due), cp);
      const qr = el('div', 'qr'); qr.style.maxWidth = '180px'; qr.style.margin = '8px auto';
      hp.append(cp, qr); drawQR(qr, joinUrl());
      app.append(hp);
      app.append(txt('p', 'center muted small', 'התשובות נבדקות כשהמסך הזה פתוח. תלמיד שעונה כשהמסך סגור יקבל את הציון כשתפתחו את המשימה.'));
    }
    const N = G.qs.length, rs = rows();
    const done = rs.filter(r => r.n >= N).length;
    app.append(txt('p', 'center muted', done + ' מתוך ' + rs.length + ' סיימו'));
    app.append(QuizBoard.picker(() => { lastView = ''; selfBoard(); }));
    const box = el('div'); app.append(box);
    QuizBoard.render(box, rs, N);
    const t = el('table', 'board white'); t.style.marginTop = '12px';
    t.append(el('tr', '', '<th>מקום</th><th>שם</th><th>התקדמות</th><th>נכונות</th><th>ניקוד</th>'));
    rs.forEach(r => {
      const tr = el('tr');
      tr.append(el('td', 'pl', r.place), txt('td', '', r.name),
        el('td', '', '<div class="bar" style="background:#e2e8f0"><i style="width:' + Math.round(100 * r.n / N) + '%"></i></div><span class="small muted">' + r.n + '/' + N + '</span>'),
        el('td', '', r.n ? Math.round(100 * r.correct / r.n) + '%' : '–'), el('td', '', '<b>' + r.score + '</b>'));
      t.append(tr);
    });
    app.append(t);
    const r = el('div', 'row'); r.style.justifyContent = 'center'; r.style.marginTop = '14px';
    const b = el('button', 'btn green big', '🏁 סיים את המשחק');
    b.onclick = () => { if (done >= rs.length || confirm('לא כולם סיימו. לסיים בכל זאת?')) net.update(P('state'), { status: 'end' }); };
    r.append(b);
    if (net.mode === 'local') { const b2 = el('a', 'btn gray', '📱 פתח מסך תלמיד'); b2.href = joinUrl(); b2.target = '_blank'; r.append(b2); }
    app.append(r);
  }

  // ---------- end ----------
  function finish() {
    if (endDrawn) return; // keep the podium animation from restarting
    endDrawn = true; lastView = 'end';
    if (ansSub) { ansSub(); ansSub = null; }
    app.textContent = '';
    app.append(header(), el('h1', '', '🏁 סוף המשחק'));
    const rs = rows();
    const pod = el('div', 'podium');
    [1, 0, 2].forEach(i => {
      const r = rs[i]; if (!r) return;
      const d = el('div', 'pod p' + (i + 1));
      d.append(txt('div', 'nm', r.name), el('div', 'blk', (['🥇', '🥈', '🥉'][r.place - 1] || r.place) + '<div class="sc">' + r.score + '</div>'));
      pod.append(d);
    });
    app.append(pod);
    setTimeout(() => sfx('fanfare'), 900);
    const t = el('table', 'board white');
    t.append(el('tr', '', '<th>מקום</th><th>שם</th><th>נכונות</th><th>רצף</th><th>ניקוד</th>'));
    rs.forEach(r => t.append(el('tr', '', '<td class="pl">' + r.place + '</td><td>' + esc(r.name) + '</td><td>' + r.correct + '/' + G.qs.length + '</td><td>' + (r.best || 0) + '</td><td><b>' + r.score + '</b></td>')));
    app.append(t);
    const b = el('div', 'row'); b.style.justifyContent = 'center'; b.style.marginTop = '14px';
    const csv = el('button', 'btn blue', '⬇ הורד תוצאות (CSV)');
    csv.onclick = () => download('quiz_' + code + '_' + new Date().toISOString().slice(0, 10) + '.csv', C.csv(rows(), G.qs.length));
    const del = el('button', 'btn red', '🗑 מחק מהשרת');
    del.onclick = async () => { if (!confirm('למחוק את המשחק ואת התוצאות מהשרת? כדאי להוריד CSV קודם.')) return; await net.remove(P()); localStorage.removeItem(LS.game); newGame(); };
    const nw = el('button', 'btn green', 'משחק חדש'); nw.onclick = newGame;
    const an = el('button', 'btn yellow', '📊 ניתוח התוצאות'); an.onclick = () => summary();
    b.append(an, csv, del, nw); app.append(b);
  }

  // ---------- review after the game: summary table, hardest questions, going through the questions ----------
  const pctClass = p => p >= 75 ? 'good' : p >= 45 ? 'mid' : 'bad';
  const secs = ms => (ms / 1000).toFixed(1).replace(/\.0$/, '') + ' s';
  function reviewData() {
    const rs = rows();
    return { rs, st: C.stats(rs, G.qs.map(q => q.a.length), key.k) };
  }
  function shortQ(q) { const d = document.createElement('div'); d.innerHTML = safe(q.q); const t = d.textContent.replace(/\s+/g, ' ').trim(); return t.length > 90 ? t.slice(0, 88) + '…' : t; }
  function summary() {
    endDrawn = true; lastView = 'end';
    const { rs, st } = reviewData();
    app.textContent = '';
    app.append(header(), el('h1', '', '📊 ניתוח התוצאות'));
    const avg = st.length ? Math.round(st.reduce((s, x) => s + x.pct, 0) / st.length) : 0;
    const hard = st.filter(x => x.pct < 50).length;
    const cards = el('div', 'rvcards');
    [['ממוצע הכיתה', avg + '%', pctClass(avg)], ['תלמידים', rs.length, ''], ['שאלות', st.length, ''], ['שאלות שפחות מחצי צדקו בהן', hard, hard ? 'bad' : 'good']]
      .forEach(([l, v, c]) => cards.append(el('div', 'rvcard ' + c, '<div class="v">' + v + '</div><div class="l">' + l + '</div>')));
    app.append(cards);
    // go through the questions
    const go = el('div', 'row'); go.style.justifyContent = 'center'; go.style.margin = '12px 0';
    const byHard = st.slice().sort((a, b) => a.pct - b.pct || a.qi - b.qi).map(x => x.qi);
    const b1 = el('button', 'btn red big', '🔥 לעבור על השאלות מהקשה לקלה'); b1.onclick = () => discuss(byHard, 0);
    const b2 = el('button', 'btn blue big', '🔎 לעבור על השאלות לפי הסדר'); b2.onclick = () => discuss(st.map(x => x.qi), 0);
    go.append(b1, b2); app.append(go);
    // hardest questions first
    app.append(el('h2', '', '🔥 השאלות מהקשה לקלה'), txt('p', 'muted', 'לחיצה על שאלה פותחת אותה לדיון.'));
    const ht = el('table', 'board white rvq');
    ht.append(el('tr', '', '<th>#</th><th>שאלה</th><th>צדקו</th><th>הטעות הנפוצה</th><th>זמן ממוצע</th>'));
    byHard.forEach((qi, k) => {
      const x = st[qi], q = G.qs[qi];
      const tr = el('tr', 'click', '<td class="pl">' + (qi + 1) + '</td><td class="qq"></td>' +
        '<td><div class="pbar ' + pctClass(x.pct) + '"><i style="width:' + x.pct + '%"></i><span>' + x.pct + '% <bdi>(' + x.ok + '/' + x.n + ')</bdi></span></div></td>' +
        '<td class="wr"></td><td><bdi>' + (x.ans ? secs(x.avgMs) : '–') + '</bdi></td>');
      tr.querySelector('.qq').textContent = shortQ(q); QuizUI.fmt(tr.querySelector('.qq'));
      if (x.wrong >= 0) { const w = tr.querySelector('.wr'); w.append(txt('b', '', (q.type === 'tf' ? (x.wrong ? '✗' : '✓') : LETTERS[x.wrong]) + ' ')); w.append(QuizUI.fmt(el('bdi', '', q.a[x.wrong]))); w.append(txt('span', 'muted', ' · ' + x.counts[x.wrong])); }
      tr.onclick = () => discuss(byHard, k);
      ht.append(tr);
    });
    app.append(ht);
    // students × questions
    app.append(el('h2', '', '📋 טבלת סיכום: תלמיד × שאלה'), txt('p', 'muted', '✓ נכון · ✗ טעות (עם התשובה שנבחרה) · – לא ענה'));
    const wrap = el('div', 'rvwrap'), mt = el('table', 'rvm');
    let h = '<tr><th class="nm">שם</th><th>%</th>';
    st.forEach(x => { h += '<th class="qh ' + pctClass(x.pct) + '" title="' + x.pct + '%">' + (x.qi + 1) + '</th>'; });
    mt.append(el('tr', '', h + '</tr>'));
    rs.forEach(r => {
      const p = st.length ? Math.round(100 * (r.correct || 0) / st.length) : 0;
      const tr = el('tr'); tr.append(txt('td', 'nm', r.name), el('td', 'pc ' + pctClass(p), p + '%'));
      st.forEach(x => {
        const a = r.res && r.res[x.qi], q = G.qs[x.qi];
        const sym = !a || !(a.c >= 0) ? '–' : a.ok ? '✓' : (q.type === 'tf' ? (a.c ? '✗' : '✓') : LETTERS[a.c] || '✗');
        const td = txt('td', !a || !(a.c >= 0) ? 'na' : a.ok ? 'ok' : 'no', sym);
        td.title = r.name + ' · שאלה ' + (x.qi + 1) + (a && a.ms ? ' · ' + secs(a.ms) : '');
        td.onclick = () => discuss(st.map(y => y.qi), x.qi);
        tr.append(td);
      });
      mt.append(tr);
    });
    let f = '<tr class="ft"><td class="nm">צדקו</td><td></td>';
    st.forEach(x => { f += '<td class="' + pctClass(x.pct) + '">' + x.pct + '%</td>'; });
    mt.append(el('tr', 'ft', f.replace(/^<tr class="ft">/, '')));
    wrap.append(mt); app.append(wrap);
    const b = el('div', 'row'); b.style.justifyContent = 'center'; b.style.marginTop = '14px';
    const back = el('button', 'btn gray', '🏁 חזרה לסוף המשחק'); back.onclick = () => { endDrawn = false; finish(); };
    const csv = el('button', 'btn blue', '⬇ הורד תוצאות (CSV)');
    csv.onclick = () => download('quiz_' + code + '_' + new Date().toISOString().slice(0, 10) + '.csv', C.csv(rows(), G.qs.length));
    b.append(back, csv); app.append(b);
    window.scrollTo(0, 0);
  }
  // one question at a time, for a class discussion: first only how the class answered, then the right answer
  function discuss(order, k, shown) {
    endDrawn = true; lastView = 'end';
    const { rs, st } = reviewData();
    const qi = order[k], q = G.qs[qi], x = st[qi];
    app.textContent = '';
    app.append(header());
    const top = el('div', 'row'); top.style.justifyContent = 'space-between'; top.style.marginTop = '10px';
    top.append(txt('b', '', 'שאלה ' + (qi + 1) + ' · ' + (k + 1) + ' מתוך ' + order.length + ' בדיון'),
      el('span', 'pbar big ' + pctClass(x.pct), '<i style="width:' + x.pct + '%"></i><span>' + x.pct + '% צדקו <bdi>(' + x.ok + '/' + x.n + ')</bdi>' + (x.none ? ' · ' + x.none + ' לא ענו' : '') + '</span>'));
    app.append(top);
    const qt = el('div', 'qtext', q.q); if (q.img) qt.append(img(q.img)); app.append(qt);
    app.append(tiles(q, x.counts, shown ? key.k[qi] : null));
    // share of the class on each answer
    app.querySelectorAll('.tiles .tile').forEach((t, i) => {
      const p = x.n ? Math.round(100 * (x.counts[i] || 0) / x.n) : 0;
      const bar = el('i', 'share'); bar.style.width = p + '%'; t.append(bar);
      const c = t.querySelector('.cnt'); if (c) c.textContent = (x.counts[i] || 0) + ' · ' + p + '%';
    });
    if (shown && key.e[qi]) app.append(el('div', 'why', '<b>💡 הסבר: </b>' + key.e[qi]));
    // who answered what (off by default, the board is seen by the whole class)
    const who = el('div', 'who' + (showWho ? '' : ' hidden'));
    const groups = q.a.map(() => []), none = [];
    rs.forEach(r => { const a = r.res && r.res[qi]; if (a && a.c >= 0 && groups[a.c]) groups[a.c].push(r.name); else none.push(r.name); });
    groups.forEach((g, i) => { if (!g.length) return; const d = el('div', 'wg c' + (q.type === 'tf' ? (i ? 0 : 3) : i)); d.append(txt('b', '', (q.type === 'tf' ? (i ? '✗' : '✓') : LETTERS[i]) + ': '), txt('span', '', g.join(', '))); who.append(d); });
    if (none.length) { const d = el('div', 'wg'); d.append(txt('b', '', 'לא ענו: '), txt('span', '', none.join(', '))); who.append(d); }
    app.append(who);
    const r = el('div', 'row'); r.style.justifyContent = 'center'; r.style.marginTop = '14px';
    const prev = el('button', 'btn gray', '→ הקודמת'); prev.disabled = k === 0; prev.onclick = () => discuss(order, k - 1);
    const show = el('button', 'btn green big', shown ? '✔ התשובה מוצגת' : '✔ הצג תשובה נכונה'); show.disabled = !!shown;
    show.onclick = () => { sfx('reveal'); discuss(order, k, true); };
    const next = el('button', 'btn blue', k < order.length - 1 ? 'הבאה ←' : '📊 לסיכום');
    next.onclick = () => k < order.length - 1 ? discuss(order, k + 1) : summary();
    const nm = el('button', 'btn gray', '👀 מי ענה מה'); if (showWho) nm.classList.add('on');
    nm.onclick = () => { showWho = !showWho; who.classList.toggle('hidden', !showWho); nm.classList.toggle('on', showWho); };
    const sm = el('button', 'btn gray', '📊 סיכום'); sm.onclick = () => summary();
    r.append(prev, show, next, nm, sm); app.append(r);
    app.querySelectorAll('.qtext,.why,.tile .tx').forEach(QuizUI.fmt);
    keyNav = e => {
      if (e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowLeft' && k < order.length - 1) discuss(order, k + 1);
      else if (e.key === 'ArrowRight' && k > 0) discuss(order, k - 1);
      else if ((e.key === ' ' || e.key === 'Enter') && !shown) { e.preventDefault(); discuss(order, k, true); }
    };
    window.scrollTo(0, 0);
  }
  let keyNav = null, showWho = false;
  document.addEventListener('keydown', e => { if (keyNav && lastView === 'end' && document.querySelector('.who')) keyNav(e); });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function newGame() {
    subs.forEach(f => f()); subs = []; if (ansSub) ansSub(); ansSub = null;
    bots.forEach(b => b.stop()); bots = [];
    // an ended game stays offered on the setup screen, so its results can be opened again
    if (!(G.state && G.state.status === 'end')) localStorage.removeItem(LS.game);
    code = null; G = blank(); lastView = ''; endDrawn = false; setup();
  }

  // ---------- demo students (local mode only) ----------
  const BOT_NAMES = ['נועה', 'איתי', 'מאיה', 'יונתן', 'תמר', 'אורי', 'שירה', 'עומר', 'ליה', 'דניאל', 'אלה', 'רועי'];
  function addBots(n) {
    for (let i = 0; i < n; i++) bots.push(bot(BOT_NAMES[bots.length % BOT_NAMES.length] + (bots.length >= BOT_NAMES.length ? ' ' + bots.length : '')));
  }
  function bot(name) {
    const uid = 'bot' + Math.random().toString(36).slice(2, 8), me = net.as(uid), skill = .45 + Math.random() * .45;
    const timers = []; let done = {}, running = false;
    me.set(P('players/' + uid), { name, at: QuizNet.TS });
    const choose = qi => { const q = G.qs[qi]; return Math.random() < skill ? key.k[qi] : Math.floor(Math.random() * q.a.length); };
    const off = net.on(P('state'), st => {
      if (!st) return;
      if (st.status === 'question' && !done[st.qi]) {
        done[st.qi] = 1; const lim = G.qs[st.qi].t * 1000;
        timers.push(setTimeout(() => me.set(P('answers/' + st.qi + '/' + uid), { c: choose(st.qi), at: QuizNet.TS }), 1200 + Math.random() * lim * .6));
      }
      if (st.status === 'running' && !running) {
        running = true; const ord = C.order(uid, G.qs.length);
        let k = 0;
        const step = () => {
          if (k >= ord.length) return; const qi = ord[k++];
          me.set(P('starts/' + uid + '/' + qi), QuizNet.TS);
          timers.push(setTimeout(() => { me.set(P('answers/' + qi + '/' + uid), { c: choose(qi), at: QuizNet.TS }); timers.push(setTimeout(step, 800)); }, 1500 + Math.random() * 4000));
        };
        step();
      }
    });
    return { stop() { off(); timers.forEach(clearTimeout); } };
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init); else init();
})();
