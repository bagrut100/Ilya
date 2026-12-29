// small DOM helpers shared by host.html and index.html
(function () {
  const LETTERS = ['א', 'ב', 'ג', 'ד'];
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }
  // question text comes from the database: keep only harmless formatting tags
  const OK_TAGS = new Set(['B', 'I', 'U', 'SUB', 'SUP', 'BR', 'SPAN', 'BDI', 'SMALL', 'STRONG', 'EM', 'P', 'DIV', 'IMG', 'TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH']);
  function safe(html) {
    const doc = new DOMParser().parseFromString('<div>' + String(html || '') + '</div>', 'text/html');
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) return;
        if (n.nodeType !== 1 || !OK_TAGS.has(n.tagName)) { n.replaceWith(document.createTextNode(n.textContent || '')); return; }
        [...n.attributes].forEach(a => {
          const keep = a.name === 'class' || (n.tagName === 'IMG' && a.name === 'src' && (/^https:\/\//.test(a.value) || /^data:image\/(svg\+xml|png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(a.value) || !/[:\\]/.test(a.value))) || (n.tagName === 'IMG' && a.name === 'alt');
          if (!keep) n.removeAttribute(a.name);
        });
        walk(n);
      });
    };
    const root = doc.body.firstChild; walk(root); return root.innerHTML;
  }
  // Hebrew text with numbers and units ("ב-4 m", "30° ו-60°") is shown in the wrong order by the browser:
  // wrap each run of numbers / Latin letters / formulas in <bdi> so it stays in one piece, left to right
  const HEB = /[\u0590-\u05FF]/;
  const RUN = /[0-9A-Za-z\u0370-\u03FF½¼¾⅓⅔°²³⁰¹⁴-⁹⁺⁻₀-₉·×÷=+−\-–\/^.,'′″()\[\] ]+/g;
  const FORMULA = /\$[^$\n]{1,300}\$/;
  const KCDN = 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/';
  let katexP = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve();
    if (!katexP) katexP = new Promise((res, rej) => {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KCDN + 'katex.min.css'; document.head.append(l);
      const sc = document.createElement('script'); sc.src = KCDN + 'katex.min.js'; sc.onload = res; sc.onerror = () => { katexP = null; rej(); }; document.head.append(sc);
    });
    return katexP;
  }
  // draw $...$ formulas inside root; returns true when there were formulas but KaTeX is still loading
  function math(root) {
    if (!root) return false;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = []; while (tw.nextNode()) if (FORMULA.test(tw.currentNode.nodeValue) && !tw.currentNode.parentElement.closest('.math,svg')) nodes.push(tw.currentNode);
    if (!nodes.length) return false;
    if (!window.katex) return true;
    nodes.forEach(t => {
      const out = []; let last = 0; const s = t.nodeValue, re = /\$([^$\n]{1,300})\$/g; let m;
      while ((m = re.exec(s))) {
        out.push(document.createTextNode(s.slice(last, m.index)));
        const sp = document.createElement('span'); sp.className = 'math'; sp.dir = 'ltr';
        try { window.katex.render(m[1], sp, { throwOnError: false, output: 'html' }); } catch (e) { sp.textContent = m[1]; }
        out.push(sp); last = m.index + m[0].length;
      }
      out.push(document.createTextNode(s.slice(last)));
      t.replaceWith(...out);
    });
    return false;
  }
  // formulas, then numbers with units in Hebrew text; redraws by itself when KaTeX arrives
  function fmt(root) {
    if (!root) return root;
    if (math(root)) loadKatex().then(() => { if (root.isConnected !== false) fmt(root); }).catch(() => { });
    bidi(root);
    return root;
  }
  function bidi(root) {
    if (!root) return root;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(t => {
      if (!HEB.test(t.nodeValue) || t.parentElement.closest('bdi,.eq,svg,table,.nu,.math,[dir=ltr]') || FORMULA.test(t.nodeValue)) return;
      const s = t.nodeValue; let out = [], last = 0, m; RUN.lastIndex = 0;
      const spans = [];
      while ((m = RUN.exec(s))) {
        // a run never crosses the end of a sentence or a list: split it after ". " , ", " , ": "
        let st = m.index; const re = /[.,;:]\s+/g, txt0 = m[0]; let k;
        while ((k = re.exec(txt0))) { spans.push([st, m.index + k.index + 1]); st = m.index + k.index + k[0].length; }
        spans.push([st, m.index + txt0.length]);
      }
      spans.forEach(([a, b]) => {
        while (a < b && /[\s.,:;)\]–\-]/.test(s[a]) && !(/[-−]/.test(s[a]) && /\d/.test(s[a + 1] || '') && !HEB.test(s[a - 1] || ''))) a++;
        while (b > a && /[\s.,:;(\[–\-]/.test(s[b - 1])) b--;
        while (b > a && /[)\]]/.test(s[b - 1]) && (s.slice(a, b).split(/[(\[]/).length <= s.slice(a, b).split(/[)\]]/).length - 1)) b--;
        const seg = s.slice(a, b);
        if (a < last || !/[0-9A-Za-z\u0370-\u03FF½]/.test(seg) || !/[0-9½°=]|\s/.test(seg)) return; // single Latin words need no help
        out.push(document.createTextNode(s.slice(last, a)));
        const bd = document.createElement('bdi'); bd.textContent = seg; out.push(bd); last = b;
      });
      if (!out.length) return;
      out.push(document.createTextNode(s.slice(last)));
      t.replaceWith(...out);
    });
    return root;
  }
  // ---------- sounds (Web Audio, no files) ----------
  let ac, master;
  const SKEY = 'quiz-sound';
  const muted = () => { try { return localStorage.getItem(SKEY) === 'off'; } catch (e) { return false; } };
  function ctx() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); master = ac.createGain(); master.gain.value = .22; master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  // one note: frequency (Hz) gliding to f2, start offset and length in seconds
  function note(f, t0, d, type, f2, vol) {
    const c = ctx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (t0 || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || 1, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(master); o.start(t); o.stop(t + d + .02);
  }
  const SFX = {
    tap: () => { note(880, 0, .07, 'triangle'); note(1320, .04, .07, 'triangle', 0, .6); },
    answerIn: () => note(1100, 0, .09, 'sine', 1500, .45),
    correct: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .08, .22, 'triangle')),
    streak: () => [1319, 1568, 2093].forEach((f, i) => note(f, .34 + i * .06, .18, 'sine', 0, .5)),
    wrong: () => { note(220, 0, .22, 'sawtooth', 180, .5); note(165, .2, .38, 'sawtooth', 110, .5); },
    timeout: () => { note(330, 0, .15, 'square', 0, .35); note(247, .18, .3, 'square', 0, .35); },
    tick: () => note(880, 0, .06, 'square', 0, .25),
    join: () => { note(523, 0, .1, 'triangle'); note(1047, .08, .16, 'triangle'); },
    reveal: () => { note(784, 0, .5, 'sine', 0, .7); note(1175, .06, .55, 'sine', 0, .5); },
    fanfare: () => { [523, 659, 784].forEach((f, i) => note(f, i * .16, .16, 'triangle')); note(1047, .5, .7, 'triangle'); note(784, .5, .7, 'sine', 0, .5); },
  };
  function sfx(name) { if (muted()) return; try { (SFX[name] || SFX.tap)(); } catch (e) { } }
  // the old helper, kept for any caller: a single glide
  function beep(f, to, dur) { if (!muted()) try { note(f, 0, dur || .25, 'sine', to); } catch (e) { } }
  // round 🔊 / 🔇 button in the corner; the choice is remembered on this device
  function soundButton() {
    if (document.getElementById('soundBtn')) return;
    const b = document.createElement('button'); b.id = 'soundBtn'; b.type = 'button';
    const draw = () => { b.textContent = muted() ? '🔇' : '🔊'; b.title = muted() ? 'הפעל צלילים' : 'השתק צלילים'; b.setAttribute('aria-label', b.title); };
    b.onclick = () => { try { localStorage.setItem(SKEY, muted() ? 'on' : 'off'); } catch (e) { } draw(); if (!muted()) sfx('tap'); };
    draw(); document.body.appendChild(b);
  }
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  window.QuizUI = { LETTERS, el, txt, safe, bidi, beep, sfx, muted, soundButton, download, rnd, math, fmt, loadKatex };
})();
// an unexpected error is shown at the bottom of the page instead of leaving it half drawn
(function () {
  const show = msg => {
    if (!document.body || /ResizeObserver|Script error/.test(msg)) return;
    let b = document.getElementById('qerr');
    if (!b) { b = document.createElement('div'); b.id = 'qerr'; b.className = 'qerr'; document.body.append(b); }
    b.textContent = 'משהו השתבש: ' + msg + ' · נסו לרענן את הדף.';
  };
  window.addEventListener('error', e => show((e.error && e.error.message) || e.message || 'error'));
  window.addEventListener('unhandledrejection', e => show((e.reason && e.reason.message) || String(e.reason)));
})();
