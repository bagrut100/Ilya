/* Links into a simulation with preset parameters (for video descriptions, TikTok comments, the board).
   SimLink.get()            -> URLSearchParams of the page address
   SimLink.save(obj)        -> writes obj into the address (history.replaceState, throttled); null/undefined removes a key
   SimLink.button(el)       -> makes el copy the current address; the label says "copied" for a moment
   SimLink.auto(opt)        -> generic preset links for a simulation page (see below)
   The site's 🔗 button (search.js) copies the same address, so both give the preset link.

   SimLink.auto({tabs:[{sel:'#tabs button', attr:'tab', key:'tab'}], after:'#reset', play:'#play', root:'.app', skip:'.sqwrap'})
   - every slider / number box / check box / select with an id that the user changes goes into the address as id=value;
   - tabs: the clicked button's data-<attr> goes in as key=value (several tab groups allowed, restored in order);
   - opening the address clicks the tabs, then sets the controls (with input/change events, so the page reacts),
     and play=1 presses the play button;
   - after: where to put the "🎬 link to this state" button (copies the address). */
(function () {
  var RU = (document.documentElement.lang || '').slice(0, 2) === 'ru';
  var pending = null, timer = 0;
  function flush() {
    timer = 0; if (!pending) return;
    var u = new URL(location.href);
    Object.keys(pending).forEach(function (k) {
      var v = pending[k];
      if (v === null || v === undefined || v === '') u.searchParams.delete(k);
      else u.searchParams.set(k, typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : String(v));
    });
    pending = null;
    try { history.replaceState(history.state, '', u.href); } catch (e) { }
  }
  function save(obj) { pending = Object.assign(pending || {}, obj); if (!timer) timer = setTimeout(flush, 250); }
  function copy(text, done) {
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove();
      if (ok) done(); else window.prompt(RU ? 'Скопируйте ссылку:' : 'העתיקו את הקישור:', text);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  }
  function button(el) {
    if (!el) return;
    el.addEventListener('click', function () {
      flush();
      var u = new URL(location.href); u.searchParams.delete('board');
      var old = el.textContent;
      copy(u.href, function () { el.textContent = RU ? 'Ссылка скопирована ✓' : 'הקישור הועתק ✓'; setTimeout(function () { el.textContent = old; }, 1600); });
    });
  }
  function auto(o) {
    o = o || {};
    var root = (o.root && document.querySelector(o.root)) || document, tabs = o.tabs || [], touched = {}, ready = false;
    function ctrls() { return Array.prototype.slice.call(root.querySelectorAll('input[id],select[id]')).filter(function (el) {
      if (el.type === 'hidden' || el.type === 'button' || el.type === 'radio' || el.type === 'file' || el.type === 'text') return false;
      if (o.skip && el.closest(o.skip)) return false; if (el.closest('[data-no-link]')) return false; return true; }); }
    function val(el) { return el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value; }
    function visible(el) { return !!(el.offsetParent || el.getClientRects().length); }
    function put() {
      if (!ready) return; var obj = {};
      tabs.forEach(function (t) { if (t.cur != null) obj[t.key] = t.cur; });
      ctrls().forEach(function (el) { if (touched[el.id] && visible(el)) obj[el.id] = val(el); });
      Object.keys(touched).forEach(function (id) { if (!(id in obj)) obj[id] = null; });
      obj.play = null; save(obj);
    }
    tabs.forEach(function (t) {
      document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest(t.sel); if (!b) return;
        var v = b.getAttribute('data-' + t.attr); if (v == null) return; t.cur = v; setTimeout(put, 0); }, true);
    });
    root.addEventListener('input', function (e) { var el = e.target; if (el && el.id && !(o.skip && el.closest(o.skip))) { touched[el.id] = 1; put(); } });
    root.addEventListener('change', function (e) { var el = e.target; if (el && el.id && !(o.skip && el.closest(o.skip))) { touched[el.id] = 1; put(); } });
    function setCtrls(q) {
      ctrls().forEach(function (el) { if (!q.has(el.id)) return; var v = q.get(el.id);
        if (el.type === 'checkbox') { var c = v === '1' || v === 'true'; if (el.checked === c) { touched[el.id] = 1; return; } el.checked = c; }
        else if (el.tagName === 'SELECT') { if (!Array.prototype.some.call(el.options, function (op) { return op.value === v; })) return; el.value = v; }
        else { if (!isFinite(+v)) return; el.value = v; }
        touched[el.id] = 1;
        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    }
    function restore() {
      var q = new URLSearchParams(location.search), i = 0;
      (function nextTab() {
        if (i < tabs.length) { var t = tabs[i++], v = q.get(t.key);
          if (v != null) { var b = Array.prototype.slice.call(document.querySelectorAll(t.sel)).filter(function (x) { return x.getAttribute('data-' + t.attr) === v; })[0];
            if (b) { b.click(); t.cur = v; return setTimeout(nextTab, 60); } }
          return nextTab(); }
        setCtrls(q); setTimeout(function () { setCtrls(q); ready = true;
          if (q.get('play') === '1' && o.play) { var p = document.querySelector(o.play); if (p) setTimeout(function () { p.click(); }, 250); } }, 60);
      })();
    }
    if (o.after) { var a = document.querySelector(o.after);
      if (a) { var b = document.createElement('button'); b.type = 'button'; b.className = o.btnClass || a.className || ''; b.setAttribute('data-board-hide', '');
        b.textContent = '🎬 ' + (RU ? 'Ссылка на это состояние' : 'קישור למצב הזה');
        b.title = RU ? 'Ссылка откроет симуляцию именно в этом состоянии (для описания видео)' : 'קישור שיפתח את הסימולציה בדיוק במצב הזה (לתיאור של סרטון)';
        a.parentNode.insertBefore(b, a.nextSibling); button(b); } }
    restore();
  }
  window.SimLink = { auto: auto, get: function () { return new URLSearchParams(location.search); }, save: save, button: button, flush: flush };
})();
