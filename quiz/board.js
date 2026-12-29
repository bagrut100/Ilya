// טבלת מובילים גרפית למקרן: כמה ערכות נושא לבחירה
(function () {
  const THEMES = [
    ['rockets', '🚀 טילים לירח'], ['race', '🏁 מרוץ'], ['solar', '🪐 מערכת השמש'],
    ['cannon', '🎯 תותח'], ['towers', '🧱 מגדלים'], ['table', '📋 טבלה'],
  ];
  const KEY = 'quiz-board-theme', TOP = 10;
  const PLANETS = ['כוכב חמה', 'נוגה', 'כדור הארץ', 'מאדים', 'צדק', 'שבתאי', 'אורנוס', 'נפטון'];
  let prev = {}, prevTheme = '';
  const get = () => { try { return localStorage.getItem(KEY) || 'rockets'; } catch (e) { return 'rockets'; } };
  const set = t => { try { localStorage.setItem(KEY, t); } catch (e) { } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hue = uid => { let h = 2166136261; for (const c of String(uid)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return Math.round(((h >>> 0) * 0.618033988) % 1 * 360); };
  const medal = p => ['🥇', '🥈', '🥉'][p - 1] || p;
  const div = (cls, html, css) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; if (css) d.style.cssText = css; return d; };

  // theme buttons
  function picker(onChange) {
    const r = div('bd-pick');
    r.append(div('bd-lbl', 'תצוגה:'));
    THEMES.forEach(([id, name]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'bd-tb' + (get() === id ? ' on' : ''); b.textContent = name;
      b.onclick = () => { set(id); onChange && onChange(id); };
      r.append(b);
    });
    return r;
  }

  // rows: ranked [{uid,name,score,correct,place,res}], N: number of questions
  function render(box, rows, N) {
    const theme = get();
    if (theme !== prevTheme) { prev = {}; prevTheme = theme; }
    box.textContent = '';
    if (theme === 'table') return table(box, rows);
    const top = rows.slice(0, TOP);
    const max = Math.max(1, N * 1000);
    const pos = r => Math.max(0, Math.min(1, (r.score || 0) / max));
    const scene = div('bd-scene bd-' + theme);
    box.append(scene);
    const W = scene.clientWidth || 1000, H = scene.clientHeight || 520;
    const items = [];
    ({ rockets, race, solar, cannon, towers })[theme](scene, top, pos, W, H, items);
    // animate from the previous positions
    items.forEach(it => { const p = prev[it.uid]; it.from(p ? p.pos : 0); });
    requestAnimationFrame(() => requestAnimationFrame(() => items.forEach(it => it.to())));
    // floating "+points"
    top.forEach(r => {
      const p = prev[r.uid], d = p ? r.score - p.score : 0;
      const it = items.find(x => x.uid === r.uid);
      if (d > 0 && it && it.el) { const f = div('bd-plus', '+' + d); it.el.append(f); }
    });
    const nextPrev = {};
    rows.forEach(r => { nextPrev[r.uid] = { pos: pos(r), score: r.score || 0, blocks: (prev[r.uid] || {}).blocks }; });
    items.forEach(it => { if (it.blocks != null) nextPrev[it.uid].blocks = it.blocks; });
    prev = nextPrev;
    if (rows.length > TOP) {
      const rest = div('bd-rest');
      rows.slice(TOP).forEach(r => rest.append(div('bd-chip', '<b>' + r.place + '</b> ' + esc(r.name) + ' · ' + (r.score || 0))));
      box.append(rest);
    }
  }
  const label = r => '<span class="bd-pl">' + medal(r.place) + '</span> ' + esc(r.name);

  // 1. rockets flying up to the Moon
  function rockets(sc, top, pos, W, H, items) {
    sc.append(div('bd-moon', '🌕'), div('bd-stars'));
    const n = Math.max(top.length, 1);
    top.forEach((r, i) => {
      const col = div('bd-col', null, 'right:' + (i * 100 / n) + '%;width:' + (100 / n) + '%');
      const rk = div('bd-rk' + (r.place <= 3 ? ' lead' : ''), '<div class="bd-sc">' + (r.score || 0) + '</div><div class="bd-ship">🚀</div>');
      col.append(rk, div('bd-nm', label(r)));
      sc.append(col);
      const at = p => (9 + p * 68) + '%';
      items.push({ uid: r.uid, el: rk, from: p => { rk.style.transition = 'none'; rk.style.bottom = at(p); }, to: () => { rk.style.transition = ''; rk.style.bottom = at(pos(r)); } });
    });
  }

  // 2. race track, finish line on the right
  function race(sc, top, pos, W, H, items) {
    sc.append(div('bd-finish'));
    const n = Math.max(top.length, 1);
    top.forEach((r, i) => {
      const lane = div('bd-lane', null, 'top:' + (i * 100 / n) + '%;height:' + (100 / n) + '%');
      const car = div('bd-car' + (r.place <= 3 ? ' lead' : ''), '<span>' + r.place + '</span>', 'background:hsl(' + hue(r.uid) + ',75%,50%)');
      const sc2 = div('bd-sc', String(r.score || 0));
      car.append(sc2);
      lane.append(div('bd-nm', label(r)), car);
      sc.append(lane);
      const at = p => (22.5 + p * 68) + '%';
      items.push({ uid: r.uid, el: car, from: p => { car.style.transition = 'none'; car.style.left = at(p); }, to: () => { car.style.transition = ''; car.style.left = at(pos(r)); } });
    });
  }

  // lanes shared by the solar system and cannon themes: one row per student
  const laneY = (i, n, H, top, bottom) => top * H + (i + 0.5) * ((1 - top - bottom) * H) / n;

  // 3. solar system: everyone flies away from the Sun past the planets' orbits
  function solar(sc, top, pos, W, H, items) {
    const cx = -W * 1.1, x0 = W * 0.1, span = W * 0.84;
    sc.append(div('bd-sun'));
    PLANETS.forEach((p, k) => {
      const px = x0 + span * (k + 1) / PLANETS.length, r = px - cx;
      sc.append(div('bd-orbit', null, 'left:' + (cx - r) + 'px;top:' + (H / 2 - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px'));
      const y = 12, x = cx + Math.sqrt(Math.max(0, r * r - (H / 2 - y) * (H / 2 - y)));
      sc.append(div('bd-planet', '<i></i>' + p, 'left:' + x + 'px;top:' + y + 'px'));
    });
    const n = Math.max(top.length, 1);
    top.forEach((r, i) => {
      const y = laneY(i, n, H, .1, .03);
      const s = div('bd-sat' + (r.place <= 3 ? ' lead' : ''), '<b style="background:hsl(' + hue(r.uid) + ',85%,60%)"></b><span>' + label(r) + ' · ' + (r.score || 0) + '</span>', 'top:' + y + 'px');
      sc.append(s);
      const at = p => (x0 + span * p) + 'px';
      items.push({ uid: r.uid, el: s, from: p => { s.style.transition = 'none'; s.style.left = at(p); }, to: () => { s.style.transition = ''; s.style.left = at(pos(r)); } });
    });
  }

  // 4. cannon: every student has a lane; the ball flies along a parabola and lands farther as the score grows
  function cannon(sc, top, pos, W, H, items) {
    sc.append(div('bd-ground'), div('bd-gun', '<i></i><b></b>'));
    const x0p = 12, spanP = 84;
    for (let m = 0; m <= 10; m++) sc.append(div('bd-tick', (m * 10) + ' m', 'left:' + (x0p + m * spanP / 10) + '%'));
    const n = Math.max(top.length, 1);
    top.forEach((r, i) => {
      const y = laneY(i, n, H, .05, .16);
      sc.append(div('bd-cl', null, 'top:' + y + 'px'));
      const fl = div('bd-mark' + (r.place <= 3 ? ' lead' : ''), '<i style="background:hsl(' + hue(r.uid) + ',80%,50%)"></i><span>' + label(r) + ' · ' + (r.score || 0) + '</span>', 'top:' + y + 'px');
      sc.append(fl);
      const xPct = p => x0p + p * spanP;
      const ball = div('bd-ball');
      sc.append(ball);
      items.push({
        uid: r.uid, el: fl,
        from: p => { fl.style.transition = 'none'; fl.style.left = xPct(p) + '%'; fl._from = p; },
        to: () => {
          const p0 = fl._from, p1 = pos(r);
          if (Math.abs(p1 - p0) < 1e-4) { ball.remove(); fl.style.transition = ''; return; }
          // muzzle -> landing point in this student's lane, along a parabola
          const xs = W * 0.07, ys = H * 0.72, xe = W * xPct(p1) / 100, peak = H * (0.25 + 0.15 * Math.random());
          const t0 = performance.now() + i * 180, dur = 1300;
          const step = now => {
            const t = Math.min(1, Math.max(0, (now - t0) / dur));
            ball.style.left = (xs + (xe - xs) * t) + 'px'; ball.style.top = (ys + (y - ys) * t - peak * 4 * t * (1 - t)) + 'px';
            if (t < 1) requestAnimationFrame(step); else { ball.classList.add('land'); fl.style.transition = ''; fl.style.left = xPct(p1) + '%'; setTimeout(() => ball.remove(), 600); }
          };
          requestAnimationFrame(step);
        },
      });
    });
  }

  // 5. towers: one block for every correct answer, gold in a streak of 3 or more
  function towers(sc, top, pos, W, H, items) {
    const n = Math.max(top.length, 1);
    let mostBlocks = 1;
    top.forEach(r => { mostBlocks = Math.max(mostBlocks, Object.values(r.res || {}).filter(x => x.ok).length); });
    const bh = Math.max(6, Math.min(30, (H * 0.68) / Math.max(mostBlocks, 8)));
    top.forEach((r, i) => {
      const col = div('bd-col', null, 'right:' + (i * 100 / n) + '%;width:' + (100 / n) + '%');
      const tw = div('bd-tower' + (r.place <= 3 ? ' lead' : ''));
      const res = r.res || {}, keys = Object.keys(res).map(Number).sort((a, b) => a - b).filter(k => res[k].ok);
      const had = (prev[r.uid] || {}).blocks || 0;
      keys.forEach((k, j) => {
        const b = div('bd-blk' + (res[k].streak >= 3 ? ' gold' : '') + (j >= had ? ' drop' : ''), null, 'height:' + bh + 'px;background:' + (res[k].streak >= 3 ? '' : 'hsl(' + hue(r.uid) + ',70%,55%)') + ';animation-delay:' + ((j - had) * 120 + i * 60) + 'ms');
        tw.append(b);
      });
      tw.prepend(div('bd-sc', String(r.score || 0)));
      col.append(tw, div('bd-nm', label(r)));
      sc.append(col);
      items.push({ uid: r.uid, el: tw, blocks: keys.length, from: () => { }, to: () => { } });
    });
  }

  function table(box, rows) {
    const t = document.createElement('table'); t.className = 'board white';
    rows.forEach(r => { const tr = document.createElement('tr'); tr.innerHTML = '<td class="pl">' + medal(r.place) + '</td><td>' + esc(r.name) + '</td><td><b>' + (r.score || 0) + '</b></td>'; t.append(tr); });
    box.append(t);
  }

  window.QuizBoard = { render, picker, themes: THEMES, theme: get };
})();
