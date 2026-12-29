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
  const hue = uid => { let h = 0; for (const c of String(uid)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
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
      const col = div('bd-col', null, 'left:' + (i * 100 / n) + '%;width:' + (100 / n) + '%');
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
      const at = p => (22 + p * 70) + '%';
      items.push({ uid: r.uid, el: car, from: p => { car.style.transition = 'none'; car.style.left = at(p); }, to: () => { car.style.transition = ''; car.style.left = at(pos(r)); } });
    });
  }

  // 3. solar system: everyone leaves the Sun and passes the planets' orbits
  function solar(sc, top, pos, W, H, items) {
    const cx = W * 0.05, cy = H * 0.5, Rx = W * 0.9, Ry = H * 0.62;
    sc.append(div('bd-sun', '☀️', 'left:' + cx + 'px;top:' + cy + 'px'));
    PLANETS.forEach((p, k) => {
      const f = (k + 1) / PLANETS.length;
      sc.append(div('bd-orbit', null, 'left:' + (cx - Rx * f) + 'px;top:' + (cy - Ry * f) + 'px;width:' + (2 * Rx * f) + 'px;height:' + (2 * Ry * f) + 'px'));
      sc.append(div('bd-planet', '<i></i>' + p, 'left:' + (cx + Rx * f * Math.cos(.95)) + 'px;top:' + (cy - Ry * f * Math.sin(.95)) + 'px'));
    });
    // fixed angle per student (by id), so nobody jumps sideways
    const order = top.map(r => r.uid).sort();
    top.forEach(r => {
      const k = order.indexOf(r.uid), n = Math.max(top.length - 1, 1);
      const th = (-0.75 + 1.5 * k / n) * (top.length > 1 ? 1 : 0);
      const xy = p => [cx + Rx * Math.max(p, .04) * Math.cos(th), cy + Ry * Math.max(p, .04) * Math.sin(th)];
      const s = div('bd-sat' + (r.place <= 3 ? ' lead' : ''), '<b style="background:hsl(' + hue(r.uid) + ',80%,55%)"></b><span>' + label(r) + ' · ' + (r.score || 0) + '</span>');
      sc.append(s);
      const place = p => { const [x, y] = xy(p); s.style.left = x + 'px'; s.style.top = y + 'px'; };
      items.push({ uid: r.uid, el: s, from: p => { s.style.transition = 'none'; place(p); }, to: () => { s.style.transition = ''; place(pos(r)); } });
    });
  }

  // 4. cannon: each student's ball lands farther as the score grows
  function cannon(sc, top, pos, W, H, items) {
    sc.append(div('bd-ground'), div('bd-gun', '<i></i><b></b>'));
    for (let m = 0; m <= 10; m++) sc.append(div('bd-tick', (m * 10) + ' m', 'left:' + (10 + m * 8.4) + '%'));
    top.forEach((r, i) => {
      const fl = div('bd-flag' + (r.place <= 3 ? ' lead' : ''), '<div class="bd-ft" style="border-color:hsl(' + hue(r.uid) + ',75%,50%)">' + label(r) + ' · ' + (r.score || 0) + '</div>', 'height:' + (14 + (i % 4) * 11) + '%');
      sc.append(fl);
      const xPct = p => 10 + p * 84;
      const ball = div('bd-ball');
      sc.append(ball);
      items.push({
        uid: r.uid, el: fl,
        from: p => { fl.style.transition = 'none'; fl.style.left = xPct(p) + '%'; fl._from = p; },
        to: () => {
          const p0 = fl._from, p1 = pos(r);
          if (Math.abs(p1 - p0) < 1e-4) { ball.remove(); fl.style.transition = ''; return; }
          // the ball flies along a parabola from the cannon to the new landing point
          const x0 = W * 0.06, y0 = H * 0.82, x1 = W * xPct(p1) / 100, peak = H * (0.35 + 0.2 * Math.random());
          const t0 = performance.now() + i * 160, dur = 1300;
          const step = now => {
            const t = Math.min(1, Math.max(0, (now - t0) / dur));
            ball.style.left = (x0 + (x1 - x0) * t) + 'px'; ball.style.top = (y0 - peak * 4 * t * (1 - t)) + 'px';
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
      const col = div('bd-col', null, 'left:' + (i * 100 / n) + '%;width:' + (100 / n) + '%');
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
