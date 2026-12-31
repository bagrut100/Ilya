// מסך התלמיד של הקוויז החי
(function () {
  const { el, txt, safe, sfx, soundButton, LETTERS, rnd } = QuizUI;
  const C = QuizCore;
  const app = document.getElementById('app');
  const GOOD = ['😱 מי לימד אתכם?!', '🏆 נכון! (אל תספרו שאמרתי)', '😤 טוב, הפעם צדקת.', '😭 לא הצלחתי לעבוד עליך!', '🧠 ניוטון גאה בך.'];
  const BAD = ['😈 עבדתי עליך!', '🔥 ברוכים הבאים לגיהנום!', '😏 נו באמת…', '🤭 ועוד ניגשים לבגרות?', '🙈 קורה גם לטובים.'];
  let net, code, name, G = {}, subs = [], view = '', timer = null, myAns = {}, waitT = null, shown = {};
  const P = p => 'games/' + code + (p ? '/' + p : '');

  async function init() {
    document.body.classList.add('phone');
    soundButton();
    app.textContent = '';
    app.append(txt('p', 'center muted', 'מתחבר…'));
    try { net = await QuizNet.connect(); }
    catch (e) { app.textContent = ''; app.append(txt('div', 'banner', 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.')); return; }
    const saved = JSON.parse(localStorage.getItem('quiz-player') || '{}');
    const urlCode = (new URLSearchParams(location.search).get('code') || '').replace(/\D/g, '');
    // came back to the same game (page reload): rejoin without asking again
    if (saved.code && (!urlCode || urlCode === saved.code)) {
      try { if (await net.get('games/' + saved.code + '/players/' + net.uid)) { code = saved.code; name = saved.name; return enter(); } } catch (e) { }
    }
    joinForm(urlCode || '', saved.name || '');
  }

  function joinForm(c0, n0, err) {
    app.textContent = '';
    app.append(el('h1', '', '🎮 קוויז בפיזיקה'));
    if (net.mode === 'local') app.append(el('div', 'banner small', 'מצב הדגמה: עובד רק בכרטיסיות של אותו דפדפן.'));
    const box = el('div', 'panel');
    const c = el('input'); c.inputMode = 'numeric'; c.maxLength = 6; c.placeholder = '123456'; c.value = c0; c.autocomplete = 'off';
    c.style.cssText = 'font-size:34px;text-align:center;letter-spacing:6px;direction:ltr';
    const n = el('input'); n.maxLength = 20; n.placeholder = 'השם שלך'; n.value = n0; n.autocomplete = 'off';
    box.append(lab('קוד המשחק', c), lab('שם', n));
    if (err) box.append(txt('div', 'banner', err));
    const b = el('button', 'btn green big', 'הצטרף ←'); b.style.width = '100%'; b.style.marginTop = '10px';
    b.onclick = async () => {
      const cc = c.value.replace(/\D/g, ''), nn = n.value.trim().replace(/\s+/g, ' ').slice(0, 20);
      if (cc.length !== 6) return joinForm(cc, nn, 'הקוד צריך להיות 6 ספרות.');
      if (!nn) return joinForm(cc, nn, 'כתבו שם, כדי שהמורה ידע מי זה.');
      b.disabled = true;
      try {
        const meta = await net.get('games/' + cc + '/meta');
        if (!meta) return joinForm(cc, nn, 'לא מצאתי משחק עם הקוד הזה.');
        if (await net.get('games/' + cc + '/banned/' + net.uid)) return joinForm('', nn, 'אי אפשר להצטרף למשחק הזה.');
        const st = await net.get('games/' + cc + '/state');
        if (st && st.status === 'end') return joinForm('', nn, 'המשחק הזה כבר נגמר.');
        if (meta.hw && meta.due && net.now() > meta.due) return joinForm('', nn, 'הזמן להגשת המשימה נגמר.');
        await net.set('games/' + cc + '/players/' + net.uid, { name: nn, at: QuizNet.TS });
        code = cc; name = nn;
        localStorage.setItem('quiz-player', JSON.stringify({ code, name }));
        sfx('join'); enter();
      } catch (e) { joinForm(cc, nn, 'משהו השתבש. נסו שוב.'); }
    };
    box.append(b); app.append(box);
    [c, n].forEach(i => i.onkeydown = e => { if (e.key === 'Enter') b.click(); });
    (c0 ? n : c).focus();
  }
  function lab(t, input) { const l = el('label', 'field'); l.append(txt('span', '', t), input); return l; }

  function enter() {
    subs.forEach(f => f()); subs = [];
    G = { meta: null, state: null, qs: [], scores: {}, players: {}, reveal: {}, fb: {}, banned: false };
    myAns = JSON.parse(sessionStorage.getItem('quiz-ans-' + code) || '{}');
    shown = JSON.parse(sessionStorage.getItem('quiz-shown-' + code) || '{}');
    const loaded = new Set(), need = ['meta', 'state', 'qs', 'scores', 'players'];
    const w = (k, path, def) => subs.push(net.on(path, v => { G[k] = v == null ? def : k === 'qs' ? C.questions(v) : v; loaded.add(k); if (need.every(x => loaded.has(x))) render(); }));
    w('meta', P('meta'), null); w('state', P('state'), null); w('qs', P('qs'), []); w('scores', P('scores'), {}); w('players', P('players'), {});
    w('reveal', P('reveal'), {}); w('fb', P('fb/' + net.uid), {}); w('banned', P('banned/' + net.uid), false);
  }
  const me = () => (G.scores || {})[net.uid] || { score: 0, correct: 0, n: 0, res: {} };
  function place() {
    const rs = C.rank(Object.entries(G.players || {}).map(([uid, p]) => Object.assign({ uid, name: p.name, score: 0, correct: 0, time: 0 }, G.scores[uid] || {})));
    const r = rs.find(x => x.uid === net.uid); return { place: r ? r.place : '–', of: rs.length };
  }
  function bar() {
    const b = el('div', 'row'); b.style.justifyContent = 'space-between'; b.style.marginBottom = '8px';
    b.append(txt('b', '', name), el('span', '', '⭐ ' + me().score));
    return b;
  }

  function render() {
    if (view === 'end' && !G.meta) return;
    if (G.banned || (G.players && !G.players[net.uid] && G.state)) return gone(G.banned ? 'המורה הוציא אותך מהמשחק.' : 'יצאת מהמשחק.');
    if (view === 'end' && (!G.meta || !G.state)) return; // the teacher deleted the finished game
    if (!G.meta || !G.state) return gone('המשחק נמחק.');
    const s = G.state.status;
    if (G.meta.hw && G.meta.due && net.now() > G.meta.due && view !== 'done' && !String(view).startsWith('f')) return gone('הזמן להגשת המשימה נגמר. התשובות ששלחת נשמרו אצל המורה.');
    if (G.meta.mode === 'self' && s === 'running') return selfStep();
    if (s === 'lobby') return lobby();
    if (s === 'question') return liveQuestion();
    if (s === 'reveal') return liveResult();
    if (s === 'board') return liveBoard();
    if (s === 'end') return finish();
  }
  function gone(msg) {
    stopTimer(); view = 'gone';
    app.textContent = ''; app.append(txt('div', 'result late', msg));
    const b = el('button', 'btn', 'למשחק אחר'); b.onclick = () => { localStorage.removeItem('quiz-player'); subs.forEach(f => f()); subs = []; joinForm('', name || ''); };
    app.append(el('div', 'center')); app.lastChild.append(b);
  }
  function lobby() {
    if (view === 'lobby') { const c = document.getElementById('cnt'); if (c) c.textContent = Object.keys(G.players).length; return; }
    view = 'lobby'; stopTimer();
    app.textContent = '';
    app.append(el('div', 'result ok pop', '<div class="em">👋</div>אתה בפנים, ' + esc(name) + '!'));
    app.append(el('p', 'center', 'מחכים שהמורה יתחיל…'), el('p', 'center muted', 'במשחק: <b id="cnt">' + Object.keys(G.players).length + '</b>'));
    app.append(txt('p', 'center muted small', G.meta.title));
  }

  // ---------- live (teacher paced) ----------
  function liveQuestion() {
    const qi = G.state.qi, q = G.qs[qi]; if (!q) return;
    const v = 'q' + qi + (myAns[qi] != null ? 'a' : '');
    if (view === v) return; view = v;
    stopTimer(); app.textContent = ''; app.append(bar());
    if (myAns[qi] != null) {
      app.append(el('div', 'result late pop', '<div class="em">⏳</div>התשובה נקלטה!<div class="small muted">מחכים לשאר הכיתה</div>'));
      return;
    }
    drawQuestion(q, qi, (G.state.qStart || net.now()) + q.t * 1000, c => answer(qi, c), () => {
      view = 'timeout'; stopTimer(); sfx('timeout'); app.textContent = ''; app.append(bar(), el('div', 'result late', '<div class="em">⏰</div>הזמן נגמר'));
    });
  }
  async function answer(qi, c) {
    if (myAns[qi] != null) return;
    myAns[qi] = c; sessionStorage.setItem('quiz-ans-' + code, JSON.stringify(myAns));
    sfx('tap');
    try { await net.set(P('answers/' + qi + '/' + net.uid), { c, at: QuizNet.TS }); } catch (e) { /* already answered or time is up */ }
    view = ''; render();
  }
  function liveResult() {
    const qi = G.state.qi, v = 'r' + qi;
    const r = me().res && me().res[qi], rv = G.reveal && G.reveal[qi];
    if (!r || !rv) { if (view !== 'wait') { view = 'wait'; stopTimer(); app.textContent = ''; app.append(bar(), txt('p', 'center', '…')); } return; }
    if (view === v) return; view = v; stopTimer();
    app.textContent = ''; app.append(bar());
    feedback(G.qs[qi], r, rv);
    const p = place(); app.append(el('p', 'center', 'מקום <b>' + p.place + '</b> מתוך ' + p.of));
  }
  function liveBoard() {
    const v = 'b' + G.state.qi; if (view === v) return; view = v; stopTimer();
    const p = place();
    app.textContent = ''; app.append(bar());
    app.append(el('div', 'result ok pop', '<div class="em">' + (p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : p.place === 3 ? '🥉' : '🏆') + '</div>מקום ' + p.place + ' מתוך ' + p.of + '<div class="pts">' + me().score + '</div>'));
    app.append(txt('p', 'center muted', 'מחכים לשאלה הבאה…'));
  }

  // ---------- self paced ----------
  function selfStep() {
    const N = G.qs.length, ord = C.order(net.uid, N), res = me().res || {};
    // show feedback for the question just answered before moving on
    const pend = Object.keys(myAns).map(Number).find(qi => !shown[qi]);
    if (pend != null) {
      const r = res[pend], f = G.fb && G.fb[pend];
      if ((!r || !f) && G.meta.hw) { shown[pend] = 1; sessionStorage.setItem('quiz-shown-' + code, JSON.stringify(shown)); return selfStep(); } // homework: no waiting for the teacher's screen
      if (!r || !f) {
        if (view !== 'w' + pend) {
          view = 'w' + pend; stopTimer(); app.textContent = ''; app.append(bar(), txt('p', 'center', 'בודק…'));
          clearTimeout(waitT); waitT = setTimeout(() => { if (view === 'w' + pend) app.append(txt('p', 'center muted small', 'אם זה לוקח הרבה זמן, בקשו מהמורה להשאיר את מסך המשחק פתוח.')); }, 8000);
        }
        return;
      }
      if (view === 'f' + pend) return; view = 'f' + pend; stopTimer();
      app.textContent = ''; app.append(bar(), txt('div', 'muted small center', 'שאלה ' + (ord.indexOf(pend) + 1) + ' מתוך ' + N));
      feedback(G.qs[pend], r, f);
      const b = el('button', 'btn green big', ord.indexOf(pend) >= N - 1 ? 'לתוצאה ←' : 'הבאה ←'); b.style.width = '100%';
      b.onclick = () => { shown[pend] = 1; sessionStorage.setItem('quiz-shown-' + code, JSON.stringify(shown)); view = ''; render(); };
      app.append(b);
      return;
    }
    const qi = ord.find(i => !res[i] && myAns[i] == null);
    if (qi == null) {
      if (view === 'done' && !(G.meta.hw && document.getElementById('pl') === null && (me().n || 0) >= N)) { const s = document.getElementById('pl'); if (s) { const p = place(); s.textContent = p.place + ' מתוך ' + p.of; } return; }
      view = 'done'; stopTimer(); const p = place(), m = me();
      app.textContent = ''; app.append(bar());
      if (G.meta.hw && (m.n || 0) < N) { // homework: graded when the teacher opens it
        app.append(el('div', 'result ok pop', '<div class="em">📨</div>סיימת! התשובות נשלחו למורה.'), txt('p', 'center muted', 'הציון יופיע כאן אחרי שהמורה יבדוק. אפשר לסגור את הדף.'));
        return;
      }
      app.append(el('div', 'result ok pop', '<div class="em">🎉</div>סיימת!<div class="pts">' + m.score + '</div>' + m.correct + ' נכונות מתוך ' + N));
      app.append(el('p', 'center', 'מקום כרגע: <b id="pl">' + p.place + ' מתוך ' + p.of + '</b>'), txt('p', 'center muted', G.meta.hw ? '' : 'מחכים שכולם יסיימו…'));
      return;
    }
    if (view === 's' + qi) return; view = 's' + qi;
    const startKey = 'quiz-start-' + code + '-' + qi;
    let start = +sessionStorage.getItem(startKey);
    if (!start) { start = net.now(); sessionStorage.setItem(startKey, start); net.set(P('starts/' + net.uid + '/' + qi), QuizNet.TS).catch(() => { }); }
    stopTimer(); app.textContent = ''; app.append(bar(), txt('div', 'muted small center', 'שאלה ' + (ord.indexOf(qi) + 1) + ' מתוך ' + N));
    const q = G.qs[qi];
    drawQuestion(q, qi, start + q.t * 1000, c => answer(qi, c), () => answer(qi, -1));
  }

  // ---------- shared pieces ----------
  function drawQuestion(q, qi, endAt, onAnswer, onTimeout) {
    const tb = el('div', 'bar', '<i style="width:100%"></i>'), tl = txt('div', 'timer', ''); tl.style.fontSize = '26px';
    const row = el('div', 'row'); row.style.justifyContent = 'space-between'; row.append(txt('b', '', 'שאלה ' + (qi + 1)), tl);
    const qt = el('div', 'qtext', safe(q.q));
    if (q.img) { const im = el('img', 'qimg'); im.src = q.img; im.alt = ''; if (safe('<img src="' + String(q.img).replace(/"/g, '') + '">').includes('src')) qt.append(im); }
    app.append(row, tb, qt);
    const t = el('div', 'tiles');
    q.a.forEach((a, i) => {
      const b = el('button', 'tile c' + (q.type === 'tf' ? (i ? 0 : 3) : i));
      b.append(txt('span', 'lt', q.type === 'tf' ? (i ? '✗' : '✓') : LETTERS[i]), el('span', 'tx', safe(a))); b.lastChild.dir = /[\u0590-\u05FF]/.test(b.lastChild.textContent) ? 'rtl' : 'ltr';
      b.onclick = () => { t.querySelectorAll('button').forEach(x => x.disabled = true); onAnswer(i); };
      t.append(b);
    });
    app.append(t);
    app.querySelectorAll('.qtext,.tile .tx').forEach(QuizUI.fmt);
    const lim = q.t * 1000;
    const tick = () => {
      const left = endAt - net.now();
      tl.textContent = Math.max(0, Math.ceil(left / 1000)); tb.firstChild.style.width = Math.max(0, Math.min(100, 100 * left / lim)) + '%';
      if (left <= 0) { stopTimer(); onTimeout(); }
    };
    tick(); timer = setInterval(tick, 200);
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }
  function feedback(q, r, rv) {
    const k = rv.k, right = q.a[k];
    const box = el('div', 'result pop ' + (r.ok ? 'ok' : r.c === -1 ? 'late' : 'no'));
    const pics = (window.QUIZ_REACTIONS || {})[r.ok ? 'correct' : 'wrong'] || [];
    const pic = pics.length ? '<img class="react" alt="" src="reactions/' + encodeURI(rnd(pics)) + '">' : '';
    if (r.ok) {
      box.innerHTML = (pic || '<div class="em">✅</div>') + esc(rnd(GOOD)) + '<div class="pts">+' + (r.pts || 0) + '</div>' + (r.streak >= 2 ? '🔥 רצף ' + r.streak + '!' : '');
      sfx('correct'); if (r.streak >= 3) sfx('streak');
    } else {
      box.innerHTML = (pic && r.c !== -1 ? pic : '<div class="em">' + (r.c === -1 ? '⏰' : '❌') + '</div>') + (r.c === -1 ? 'לא הספקת לענות' : esc(rnd(BAD)));
      box.classList.add('shake'); sfx(r.c === -1 ? 'timeout' : 'wrong');
    }
    app.append(box);
    if (!r.ok) app.append(el('div', 'why', '<b>התשובה הנכונה: </b><bdi>' + safe(right) + '</bdi>'));
    if (rv.e) app.append(el('div', 'why', '<b>💡 </b>' + safe(rv.e)));
    app.querySelectorAll('.why').forEach(QuizUI.fmt);
  }
  function finish() {
    if (view === 'end') return; view = 'end'; stopTimer();
    const p = place(), m = me();
    app.textContent = ''; app.append(bar());
    const em = p.place === 1 ? '🥇' : p.place === 2 ? '🥈' : p.place === 3 ? '🥉' : '🏁';
    app.append(el('div', 'result ok pop', '<div class="em">' + em + '</div>סוף המשחק<div class="pts">' + m.score + '</div>מקום ' + p.place + ' מתוך ' + p.of));
    app.append(el('p', 'center', m.correct + ' תשובות נכונות מתוך ' + G.qs.length + (m.best >= 2 ? ' · הרצף הכי ארוך: ' + m.best : '')));
    localStorage.removeItem('quiz-player');
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', init); else init();
})();
