/* Board / projector mode: one button hides everything except the simulation or the problem.
   <script src="../../lib/board.js" data-zoom="1.25" defer></script>
   - button 📽 at the bottom corner; key B toggles it (not while typing), Esc leaves it;
   - ?board=1 in the address opens the page in board mode;
   - elements with data-board-hide are hidden, plus the site's floating buttons and brand strip;
   - data-zoom: text size in board mode (default 1.25; 1 for canvas simulations);
   - inside the learning-unit frame the page shows no button: the unit's own button controls it (Board.set). */
(function () {
  var s = document.currentScript;
  var ZOOM = s && s.getAttribute('data-zoom') ? +s.getAttribute('data-zoom') : 1.25;
  var RU = (document.documentElement.lang || '').slice(0, 2) === 'ru';
  var KEY = 'ilya-board';
  var CSS =
    'html.board-mode .brand-bar,html.board-mode .brand-fb,html.board-mode .ss-fab,html.board-mode .ss-link,html.board-mode .ss-bar,' +
    'html.board-mode .lang-sw,html.board-mode [data-board-hide]{display:none!important}' +
    'html.board-mode body{zoom:var(--board-zoom,1)}' +
    '.board-btn{position:fixed;bottom:12px;inset-inline-start:12px;z-index:70;height:40px;min-width:40px;padding:0 12px;border-radius:20px;border:none;cursor:pointer;' +
    'background:#0f172a;color:#fff;font:700 14px Heebo,Rubik,system-ui,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;gap:6px}' +
    '.board-btn:hover{background:#1e293b}html.board-mode .board-btn{background:#b45309}' +
    '.board-zoom{position:fixed;bottom:12px;inset-inline-start:150px;z-index:70;display:none;gap:4px}' +
    'html.board-mode .board-zoom{display:flex}.board-zoom button{width:40px;height:40px;border-radius:50%;border:none;background:#0f172a;color:#fff;font:700 15px system-ui;cursor:pointer;opacity:.85}' +
    '@media print{.board-btn,.board-zoom{display:none!important}}';
  var inFrame = window.self !== window.top;
  var root = document.documentElement;
  var zoom = ZOOM, btn;
  function store(on) { try { sessionStorage.setItem(KEY, on ? '1' : ''); } catch (e) { } }
  function stored() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function set(on, keep) {
    root.classList.toggle('board-mode', !!on);
    root.style.setProperty('--board-zoom', on ? zoom : 1);
    if (btn) { btn.innerHTML = on ? (RU ? '✕ Выйти' : '✕ יציאה') : '📽 ' + (RU ? 'Доска' : 'לוח'); btn.title = on ? (RU ? 'Выйти из режима доски (Esc)' : 'יציאה ממצב לוח (Esc)') : (RU ? 'Режим доски для проектора (B)' : 'מצב לוח להקרנה בכיתה (B)'); }
    if (!keep && !inFrame) store(on);
    try { window.dispatchEvent(new CustomEvent('boardmode', { detail: !!on })); } catch (e) { }
    setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) { } }, 30);
  }
  function on() { return root.classList.contains('board-mode'); }
  function init() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    if (!inFrame) {
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'board-btn';
      btn.addEventListener('click', function () { set(!on()); });
      document.body.appendChild(btn);
      var z = document.createElement('div'); z.className = 'board-zoom';
      z.innerHTML = '<button type="button" data-z="-" title="A−">A−</button><button type="button" data-z="+" title="A+">A+</button>';
      z.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; zoom = Math.max(0.8, Math.min(2.2, zoom + (b.dataset.z === '+' ? 0.1 : -0.1))); root.style.setProperty('--board-zoom', zoom); window.dispatchEvent(new Event('resize')); });
      document.body.appendChild(z);
      document.addEventListener('keydown', function (e) {
        var t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
        if (e.key === 'Escape' && on()) set(false);
        else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'b' || e.key === 'B' || e.key === 'נ' || e.key === 'и' || e.key === 'И')) set(!on());
      });
    }
    var q = new URLSearchParams(location.search).get('board');
    set(q === '1' || (!inFrame && q !== '0' && stored()), true);
  }
  window.Board = { set: set, on: on };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
