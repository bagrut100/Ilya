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
          const keep = a.name === 'class' || (n.tagName === 'IMG' && a.name === 'src' && (/^https:\/\//.test(a.value) || /^data:image\/svg\+xml;base64,[A-Za-z0-9+\/=]+$/.test(a.value) || !/[:\\]/.test(a.value))) || (n.tagName === 'IMG' && a.name === 'alt');
          if (!keep) n.removeAttribute(a.name);
        });
        walk(n);
      });
    };
    const root = doc.body.firstChild; walk(root); return root.innerHTML;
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
  window.QuizUI = { LETTERS, el, txt, safe, beep, sfx, muted, soundButton, download, rnd };
})();
