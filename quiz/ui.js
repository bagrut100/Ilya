// small DOM helpers shared by host.html and index.html
(function () {
  const LETTERS = ['א', 'ב', 'ג', 'ד'];
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function txt(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = text; return e; }
  // question text comes from the database: keep only harmless formatting tags
  const OK_TAGS = new Set(['B', 'I', 'U', 'SUB', 'SUP', 'BR', 'SPAN', 'BDI', 'SMALL', 'STRONG', 'EM', 'P', 'DIV', 'IMG']);
  function safe(html) {
    const doc = new DOMParser().parseFromString('<div>' + String(html || '') + '</div>', 'text/html');
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) return;
        if (n.nodeType !== 1 || !OK_TAGS.has(n.tagName)) { n.replaceWith(document.createTextNode(n.textContent || '')); return; }
        [...n.attributes].forEach(a => {
          const keep = a.name === 'class' || (n.tagName === 'IMG' && a.name === 'src' && (/^https:\/\//.test(a.value) || !/[:\\]/.test(a.value))) || (n.tagName === 'IMG' && a.name === 'alt');
          if (!keep) n.removeAttribute(a.name);
        });
        walk(n);
      });
    };
    const root = doc.body.firstChild; walk(root); return root.innerHTML;
  }
  let ac;
  function beep(f, to, dur) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, d = dur || .25;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to || f, t + d);
      g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) { }
  }
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  window.QuizUI = { LETTERS, el, txt, safe, beep, download, rnd };
})();
