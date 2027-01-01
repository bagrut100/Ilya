/* Shared brand strip for every learning unit: small logo, social links and the
   "found a mistake / idea" button. Included once per unit page:
     <script src="../../brand/brand.js" defer></script>
   _tools/build_site.py adds that line to any *_learning_unit.html that lacks it. */
(function () {
  /* ===== Settings (the only place to edit) ===== */
  // Where the feedback button sends people. Leave '' to hide the button.
  // A Google Form (prefilled link), a mailto: address or a Telegram chat
  // (https://t.me/username) all work; for mailto and Telegram the unit and page are filled in.
  // {page} and {title} are replaced with the open page's address and the unit's name.
  var FEEDBACK_URL = 'https://t.me/IlyaVinokur';
  // Feedback bot. When set, the button opens https://t.me/<bot>?start=<page>, where <page> is the
  // open page's file name without .html. Leave '' to use FEEDBACK_URL above (the fallback).
  var FEEDBACK_BOT = 'ilya_physics_bot';
  var RU = (document.documentElement.lang || '').slice(0, 2) === 'ru';
  var FEEDBACK_LABEL = RU ? 'Нашли ошибку? Есть идея, как сделать лучше?' : 'מצאתם טעות? יש לכם רעיון לשיפור?';
  var SOCIAL = [
    { cls: 'yt', name: 'YouTube', url: 'https://www.youtube.com/channel/UCFCnyVs2tbpuKKlRgMwGtDQ',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>' },
    { cls: 'tt', name: 'TikTok', url: 'https://www.tiktok.com/@vinokur_ilya',
      svg: '<svg viewBox="0 0 24 24"><path fill="#25F4EE" transform="translate(-1,-1)" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/><path fill="#FE2C55" transform="translate(1,1)" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/><path fill="#fff" d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z"/></svg>' },
    { cls: 'ig', name: 'Instagram', url: 'https://www.instagram.com/vinokur.ilya/',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="brand-ig" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#f58529"/><stop offset="50%" stop-color="#dd2a7b"/><stop offset="100%" stop-color="#8134af"/></linearGradient></defs><rect x="2" y="2" width="20" height="20" rx="5" stroke="url(#brand-ig)"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" stroke="url(#brand-ig)"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" stroke="#f58529"/></svg>' },
    { cls: 'tg', name: 'Telegram', url: 'https://t.me/bagrut_100',
      svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>' }
  ];
  /* ============================================= */

  var script = document.currentScript;
  var base = script ? new URL('.', script.src) : new URL('../../brand/', location.href);

  var css = '' +
    '.brand-logo{display:inline-flex;flex:none;width:38px;height:38px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 2px rgba(255,255,255,.25)}' +
    '.brand-logo img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.brand-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap}' +
    '.brand-soc{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;text-decoration:none;transition:transform .2s,filter .2s}' +
    '.brand-soc:hover{transform:translateY(-2px);filter:brightness(1.15)}' +
    '.brand-soc svg{width:17px;height:17px}' +
    '.brand-soc.yt{background:rgba(255,0,0,.18);border:1.5px solid #ff0000;color:#ff1a1a}' +
    '.brand-soc.tt{background:linear-gradient(135deg,rgba(37,244,238,.18),rgba(254,44,85,.2));border:1.5px solid #25f4ee}' +
    '.brand-soc.ig{background:linear-gradient(135deg,rgba(245,133,41,.22),rgba(221,42,123,.24),rgba(129,52,175,.24));border:1.5px solid #dd2a7b}' +
    '.brand-soc.tg{background:rgba(38,165,228,.2);border:1.5px solid #26a5e4;color:#29b6f6}' +
    '.brand-fb{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #fbbf24;background:rgba(251,191,36,.14);color:#fde68a;border-radius:999px;padding:5px 12px;font:700 .82rem Heebo,system-ui,sans-serif;cursor:pointer;text-decoration:none;white-space:nowrap}' +
    '.brand-fb:hover{filter:brightness(1.15)}' +
    '.brand-fixed{position:fixed;bottom:10px;inset-inline-start:10px;z-index:50;background:#1d2433;padding:6px 8px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.3)}' +
    /* phone: compact unit header (social links live on the home page; feedback becomes a round ✍️ button) */
    '@media (max-width:640px){' +
    '.top{padding:6px 10px!important;gap:6px 10px!important}' +
    '.top h1{font-size:1rem!important;margin:0!important}' +
    '.top .prog{font-size:.75rem;flex:1;min-width:120px}' +
    '.top .brand-logo{width:30px;height:30px}' +
    '.top .brand-soc{display:none}' +
    '.top .brand-bar{margin-inline-start:auto}' +
    '.top .brand-fb{padding:4px 9px}' +
    '.top .brand-fb .brand-fb-t{display:none}' +
    '}';

  function pageId() {
    var fr = document.querySelector('.frame > iframe');
    var src = (fr && fr.getAttribute('src')) ? fr.src : location.href;
    var name = src.split(/[?#]/)[0].split('/').pop().replace(/\.html?$/i, '');
    return name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'site';
  }

  function feedbackHref() {
    if (FEEDBACK_BOT) return 'https://t.me/' + FEEDBACK_BOT + '?start=' + pageId();
    var page = location.href;
    var fr = document.querySelector('.frame > iframe');
    if (fr && fr.src) page += '  |  ' + fr.src;
    var title = document.title;
    if (/^mailto:/i.test(FEEDBACK_URL) && FEEDBACK_URL.indexOf('{') < 0) {
      var sep = FEEDBACK_URL.indexOf('?') < 0 ? '?' : '&';
      return FEEDBACK_URL + sep + 'subject=' + encodeURIComponent('משוב: ' + title) +
        '&body=' + encodeURIComponent('דף: ' + page + '\n\n');
    }
    if (/^https:\/\/t\.me\//i.test(FEEDBACK_URL) && FEEDBACK_URL.indexOf('{') < 0) {
      var sep2 = FEEDBACK_URL.indexOf('?') < 0 ? '?' : '&';
      return FEEDBACK_URL + sep2 + 'text=' + encodeURIComponent('משוב על: ' + title + '\n' + page + '\n\n');
    }
    return FEEDBACK_URL.replace(/\{page\}/g, encodeURIComponent(page)).replace(/\{title\}/g, encodeURIComponent(title));
  }

  function build() {
    if (document.querySelector('.brand-bar')) return;
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var bar = document.createElement('div');
    bar.className = 'brand-bar';
    bar.setAttribute('aria-label', RU ? 'Соцсети и обратная связь' : 'רשתות חברתיות ומשוב');
    SOCIAL.forEach(function (s) {
      var a = document.createElement('a');
      a.className = 'brand-soc ' + s.cls;
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.title = s.name; a.setAttribute('aria-label', s.name);
      a.innerHTML = s.svg;
      bar.appendChild(a);
    });
    if (FEEDBACK_BOT || FEEDBACK_URL) {
      var fb = document.createElement('a');
      fb.className = 'brand-fb';
      fb.href = feedbackHref(); fb.target = '_blank'; fb.rel = 'noopener noreferrer';
      fb.innerHTML = '✍️<span class="brand-fb-t"> ' + FEEDBACK_LABEL + '</span>';
      fb.title = FEEDBACK_LABEL; fb.setAttribute('aria-label', FEEDBACK_LABEL);
      ['mousedown', 'focus', 'touchstart', 'click'].forEach(function (ev) {
        fb.addEventListener(ev, function () { fb.href = feedbackHref(); });
      });
      bar.appendChild(fb);
    }

    var top = document.querySelector('.top');
    if (top) {
      var logo = document.createElement('a');
      logo.className = 'brand-logo';
      logo.href = new URL('../index.html', base).href;
      logo.title = RU ? 'Илья Винокур | физика' : 'איליה וינוקור | פיזיקה';
      logo.innerHTML = '<img src="' + new URL('logo-96.png', base).href + '" alt="' + (RU ? 'Илья Винокур' : 'איליה וינוקור') + '">';
      top.insertBefore(logo, top.firstChild);
      top.appendChild(bar);
    } else {
      bar.classList.add('brand-fixed');
      document.body.appendChild(bar);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
