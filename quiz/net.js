// Data layer for the live quiz: Firebase Realtime Database, or a local demo
// (localStorage + BroadcastChannel, works only between tabs of one browser).
(function () {
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const TS = { '.sv': 'timestamp' };

function isConfigured() {
  const c = window.QUIZ_FIREBASE_CONFIG;
  return !!(c && c.apiKey && c.databaseURL && !/PASTE|\.\.\./.test(c.apiKey));
}

async function connect() {
  const forceDemo = new URLSearchParams(location.search).has('demo');
  if (forceDemo || !isConfigured()) return localBackend();
  return firebaseBackend(window.QUIZ_FIREBASE_CONFIG);
}

async function firebaseBackend(cfg) {
  const [{ initializeApp }, A, D] = window.QUIZ_FB_MODULES || await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-database.js')]);
  const app = initializeApp(cfg, window.QUIZ_FB_MODULES ? 'quiz' + Math.random() : undefined);
  const auth = A.getAuth(app);
  if (cfg.emulator) A.connectAuthEmulator(auth, 'http://' + cfg.emulator.host + ':' + cfg.emulator.authPort, { disableWarnings: true });
  const user = await new Promise((res, rej) => {
    const off = A.onAuthStateChanged(auth, u => { if (u) { off(); res(u); } });
    A.signInAnonymously(auth).catch(rej);
  });
  const db = D.getDatabase(app);
  if (cfg.emulator) D.connectDatabaseEmulator(db, cfg.emulator.host, cfg.emulator.dbPort);
  let offset = 0;
  D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const conv = v => (v === TS ? D.serverTimestamp() : v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v);
  const r = p => D.ref(db, p);
  return {
    mode: 'firebase', uid: user.uid,
    now: () => Date.now() + offset,
    get: async p => (await D.get(r(p))).val(),
    set: (p, v) => D.set(r(p), conv(v)),
    update: (p, o) => D.update(r(p), conv(o)),
    remove: p => D.remove(r(p)),
    on: (p, cb) => D.onValue(r(p), s => cb(s.val())),
    onChild: (p, cb) => {
      const a = D.onChildAdded(r(p), s => cb(s.key, s.val()));
      const b = D.onChildChanged(r(p), s => cb(s.key, s.val()));
      return () => { a(); b(); };
    },
  };
}

// ---------- local demo ----------
function localBackend() {
  const KEY = 'quiz-demo-db';
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('quiz-demo') : null;
  let uid = null;
  try { uid = sessionStorage.getItem('quiz-demo-uid'); } catch (e) { }
  if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('quiz-demo-uid', uid); } catch (e) { } }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const parts = p => p.split('/').filter(Boolean);
  const at = (t, p) => parts(p).reduce((o, k) => (o == null ? undefined : o[k]), t);
  const conv = v => (v === TS ? Date.now() : Array.isArray(v) ? v.map(conv) : v && typeof v === 'object'
    ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v);
  function put(t, p, v) {
    const ks = parts(p); let o = t;
    ks.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    const last = ks[ks.length - 1];
    if (v == null) delete o[last]; else o[last] = v;
  }
  const subs = new Set();
  const fire = () => subs.forEach(s => s());
  const save = t => { localStorage.setItem(KEY, JSON.stringify(t)); ch && ch.postMessage(1); setTimeout(fire, 0); };
  ch && (ch.onmessage = fire);
  window.addEventListener('storage', e => { if (e.key === KEY) fire(); });
  return {
    mode: 'local', uid,
    now: () => Date.now(),
    get: async p => clone(at(load(), p)),
    set: async (p, v) => { const t = load(); put(t, p, conv(v)); save(t); },
    update: async (p, o) => { const t = load(); for (const [k, v] of Object.entries(o)) put(t, p + '/' + k, conv(v)); save(t); },
    remove: async p => { const t = load(); put(t, p, null); save(t); },
    on(p, cb) {
      let last;
      const s = () => { const v = at(load(), p); const j = JSON.stringify(v ?? null); if (j !== last) { last = j; cb(clone(v ?? null)); } };
      subs.add(s); setTimeout(s, 0); return () => subs.delete(s);
    },
    onChild(p, cb) {
      const seen = {};
      const s = () => { const v = at(load(), p) || {}; for (const [k, x] of Object.entries(v)) { const j = JSON.stringify(x); if (seen[k] !== j) { seen[k] = j; cb(k, clone(x)); } } };
      subs.add(s); setTimeout(s, 0); return () => subs.delete(s);
    },
    // demo only: write as another user (simulated students)
    as(otherUid) { return { ...this, uid: otherUid }; },
  };
}
const clone = v => (v == null ? null : JSON.parse(JSON.stringify(v)));
window.QuizNet = { connect, isConfigured, TS };
})();
