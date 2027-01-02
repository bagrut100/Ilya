/* Links into a simulation with preset parameters (for video descriptions, TikTok comments, the board).
   SimLink.get()            -> URLSearchParams of the page address
   SimLink.save(obj)        -> writes obj into the address (history.replaceState, throttled); null/undefined removes a key
   SimLink.button(el)       -> makes el copy the current address; the label says "copied" for a moment
   The site's 🔗 button (search.js) copies the same address, so both give the preset link. */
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
  window.SimLink = { get: function () { return new URLSearchParams(location.search); }, save: save, button: button, flush: flush };
})();
