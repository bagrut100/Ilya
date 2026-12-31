/* Sending a student's result to the teacher's Google Sheet, by a code, with no name.
   One line in a page's <head> loads it:
     <script src="../../results/results.js"></script>
   Pages call SiteResults.attach(container, getData) to put a "📤 שליחה למורה" button there.
   getData() returns {mode, score, max, detail}; the topic and the page are added here.
   What is sent: code, topic (page title), mode, score, max, detail, page path, date, a random id.
   Nothing else: no name, no e-mail, no Google sign-in.
   Setup: results/SETUP_RU.md. Until ENDPOINT below is filled in, no button shows
   (open any page with ?results=demo to see it in demo mode, ?results=off to hide it again). */
(function () {
  if (window.SiteResults) return;

  /* ====== the one place to configure ====== */
  var ENDPOINT = '';   // the Web App URL from Apps Script (https://script.google.com/macros/s/…/exec)
  /* ======================================== */

  var KEY_CODE = 'siteResultsCode', KEY_DEMO = 'siteResultsDemo';
  var demo = false;
  try {
    var p = new URLSearchParams(location.search).get('results');
    if (p === 'demo') localStorage.setItem(KEY_DEMO, '1');
    if (p === 'off') localStorage.removeItem(KEY_DEMO);
    demo = !ENDPOINT && localStorage.getItem(KEY_DEMO) === '1';
  } catch (e) { }
  var ON = !!ENDPOINT || demo;

  function normCode(s) {
    return String(s || '').trim().replace(/[\s_]+/g, '').replace(/[‐-―−־]/g, '-').toUpperCase();
  }
  var CODE_RE = /^[\u05D0-\u05EAA-Z0-9-]{2,20}$/;

  function topic() {
    return document.title.replace(/^(מחולל תרגול|מבחן בזמן)\s*:\s*/, '').trim().slice(0, 120);
  }
  function pagePath() {
    var m = location.pathname.match(/\/(0\d_[^/]+\/.*)$/);
    return (m ? m[1] : location.pathname).slice(0, 200);
  }
  function rid() {
    var a = new Uint8Array(9);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var CSS = '' +
    '.sr-btn{font:inherit;font-weight:700;border:0;border-radius:9px;padding:6px 14px;cursor:pointer;background:#047857;color:#fff}' +
    '.sr-btn:hover{background:#065f46}' +
    '.sr-back{position:fixed;inset:0;z-index:1100;background:rgba(10,14,22,.55);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl}' +
    '.sr-box{background:#fff;color:#111827;border-radius:16px;padding:18px 18px 14px;width:100%;max-width:440px;font:500 1rem/1.55 Heebo,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.45)}' +
    '.sr-box h3{margin:0 0 8px;font-size:1.2rem}' +
    '.sr-sum{background:#f1f5f9;border-radius:10px;padding:8px 12px;margin:0 0 10px;font-size:.95rem}' +
    '.sr-sum b{font-size:1.1rem}' +
    '.sr-box label{display:block;font-weight:700;margin-bottom:4px}' +
    '.sr-box input[type=text]{width:100%;box-sizing:border-box;font:600 1.15rem Heebo,system-ui,sans-serif;padding:8px 10px;border:2px solid #cbd5e1;border-radius:10px;text-align:center;letter-spacing:.04em}' +
    '.sr-box input[type=text]:focus{outline:none;border-color:#047857}' +
    '.sr-rem{display:flex;align-items:center;gap:6px;font-size:.85rem;color:#475569;margin:8px 0 0;font-weight:500!important}' +
    '.sr-note{font-size:.8rem;color:#64748b;margin:10px 0 0}' +
    '.sr-msg{min-height:1.4em;margin:8px 0 0;font-weight:700;font-size:.95rem}' +
    '.sr-msg.ok{color:#047857}.sr-msg.no{color:#b91c1c}.sr-msg.wait{color:#475569}' +
    '.sr-row{display:flex;gap:8px;margin-top:12px}' +
    '.sr-row button{flex:1;font:700 1rem Heebo,system-ui,sans-serif;border:0;border-radius:10px;padding:9px;cursor:pointer}' +
    '.sr-send{background:#047857;color:#fff}.sr-send:disabled{opacity:.5;cursor:default}' +
    '.sr-close{background:#e2e8f0;color:#1e293b}' +
    '.sr-demo{background:#fef3c7;color:#78350f;border-radius:8px;padding:6px 10px;font-size:.82rem;margin-bottom:10px}' +
    '@media print{.sr-btn,.sr-back{display:none!important}}';
  var styled = false;
  function style() {
    if (styled) return; styled = true;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  }

  /* data: {mode, score, max, detail} */
  function open(data) {
    style();
    var saved = ''; try { saved = localStorage.getItem(KEY_CODE) || ''; } catch (e) { }
    var pct = data.max > 0 ? Math.round(100 * data.score / data.max) : null;
    var back = document.createElement('div');
    back.className = 'sr-back';
    back.setAttribute('role', 'dialog');
    back.setAttribute('aria-label', 'שליחת התוצאה למורה');
    back.innerHTML = '<div class="sr-box">' +
      (demo ? '<div class="sr-demo">מצב הדגמה: השליחה עוד לא הופעלה, שום דבר לא נשלח.</div>' : '') +
      '<h3>📤 שליחת התוצאה למורה</h3>' +
      '<div class="sr-sum">' + esc(topic()) + '<br>' + esc(data.mode || '') + ': <b>' + esc(data.score) + ' / ' + esc(data.max) + '</b>' +
      (pct !== null ? ' (' + pct + '%)' : '') + (data.detail ? '<br><small>' + esc(data.detail) + '</small>' : '') + '</div>' +
      '<label for="sr-code">הקוד האישי שלך (קיבלת מהמורה)</label>' +
      '<input type="text" id="sr-code" autocomplete="off" spellcheck="false" placeholder="למשל: יא2-07-394" maxlength="24">' +
      '<label class="sr-rem"><input type="checkbox" id="sr-rem"' + (saved ? ' checked' : '') + '> לזכור את הקוד במכשיר הזה (לא במחשב משותף)</label>' +
      '<div class="sr-msg" aria-live="polite"></div>' +
      '<div class="sr-row"><button type="button" class="sr-send">שליחה</button><button type="button" class="sr-close">סגירה</button></div>' +
      '<div class="sr-note">נשלחים רק הקוד, הנושא, הציון והתאריך. בלי שם ובלי כניסה לחשבון.</div>' +
      '</div>';
    document.body.appendChild(back);
    var inp = back.querySelector('#sr-code'), rem = back.querySelector('#sr-rem'),
      msg = back.querySelector('.sr-msg'), send = back.querySelector('.sr-send');
    inp.value = saved;
    function say(t, cls) { msg.textContent = t; msg.className = 'sr-msg ' + (cls || ''); }
    function close() { back.remove(); document.removeEventListener('keydown', onKey); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    back.querySelector('.sr-close').addEventListener('click', close);
    back.addEventListener('mousedown', function (e) { if (e.target === back) close(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') send.click(); });
    var id = rid(), sent = false;
    send.addEventListener('click', function () {
      if (sent) return;
      var code = normCode(inp.value);
      if (!CODE_RE.test(code)) { say('הקוד לא תקין. בדקו אותו ונסו שוב.', 'no'); inp.focus(); return; }
      try { if (rem.checked) localStorage.setItem(KEY_CODE, code); else localStorage.removeItem(KEY_CODE); } catch (e) { }
      if (demo) { say('מצב הדגמה: זה מה שהיה נשלח. ✓', 'ok'); return; }
      send.disabled = true; say('שולח…', 'wait');
      var body = JSON.stringify({ id: id, code: code, topic: topic(), mode: String(data.mode || '').slice(0, 60),
        score: Number(data.score) || 0, max: Number(data.max) || 0, detail: String(data.detail || '').slice(0, 200), page: pagePath() });
      post(body).then(function (r) {
        if (r.ok) { sent = true; say(r.sure ? 'נשלח למורה ✓' : 'נשלח למורה ✓ (בלי אישור מהשרת)', 'ok'); send.textContent = 'נשלח ✓'; return; }
        send.disabled = false;
        say(r.err === 'unknown' ? 'הקוד הזה לא מופיע ברשימה של המורה. בדקו אותו.' :
          r.err === 'rate' ? 'יותר מדי שליחות בזמן קצר. נסו שוב מאוחר יותר.' :
          r.err === 'code' ? 'הקוד לא תקין. בדקו אותו ונסו שוב.' : 'השליחה לא הצליחה. נסו שוב בעוד רגע.', 'no');
      });
    });
    setTimeout(function () { inp.focus(); }, 30);
  }

  /* POST as text/plain (no CORS preflight). If the answer can't be read, send again without reading it;
     the same id makes the sheet keep only one row. */
  function post(body) {
    return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow' })
      .then(function (res) { return res.json(); })
      .then(function (j) { return { ok: !!j.ok, err: j.err, sure: true }; })
      .catch(function () {
        return fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body })
          .then(function () { return { ok: true, sure: false }; }, function () { return { ok: false, err: 'net' }; });
      });
  }

  /* Puts the button into container (before `before`, if given). getData is called on click. */
  function attach(container, getData, opts) {
    if (!ON || !container) return null;
    style();
    opts = opts || {};
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sr-btn' + (opts.cls ? ' ' + opts.cls : '');
    b.textContent = opts.label || '📤 שליחה למורה';
    b.title = 'שליחת התוצאה לטבלה של המורה, לפי הקוד האישי';
    b.addEventListener('click', function () { var d = getData(); if (d) open(d); });
    if (opts.before && opts.before.parentNode === container) container.insertBefore(b, opts.before); else container.appendChild(b);
    return b;
  }

  window.SiteResults = { attach: attach, open: open, get on() { return ON; }, get demo() { return demo; } };
})();
