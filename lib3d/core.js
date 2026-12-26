/* Shared engine for the 3D simulations (three.js 0.160 from the CDN via the page's import map).
   A page provides: #stage, header with #tabs (buttons data-m), #vSide #vTop #vSpin, #panel with
   sections data-p and #toggle, #read.  Each mode = { group, enter(), tick(dt, t), cam: {side, top, target} }. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
export { THREE, CSS2DObject };

export const C = { I: 0xfbbf24, B: 0x38bdf8, E: 0xfacc15, v: 0xc084fc, F: 0xfb7185, a: 0x34d399, pos: 0xef4444, neg: 0x3b82f6, g: 0xa3e635 };
export const UP = new THREE.Vector3(0, 1, 0);
export const $ = id => document.getElementById(id);

export const glowMat = (c, o = 1, ei = 0.65) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: ei, roughness: .35, metalness: .1, transparent: o < 1, opacity: o });
export const metalMat = (c = 0xd97706) => new THREE.MeshStandardMaterial({ color: c, metalness: .85, roughness: .28, emissive: 0x2a1300 });

export function makeArrow(color, shaft = 0.045, head = 0.13, mat) {
  const g = new THREE.Group(), m = mat || glowMat(color);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(shaft, shaft, 1, 12), m);
  const h = new THREE.Mesh(new THREE.ConeGeometry(head, head * 2.6, 16), m);
  g.add(s, h); g.userData = { s, h, head };
  return g;
}
export function setArrow(a, from, vec) {
  const len = vec.length(); if (len < 1e-6) { a.visible = false; return; }
  a.visible = true; a.position.copy(from);
  a.quaternion.setFromUnitVectors(UP, vec.clone().divideScalar(len));
  const hl = Math.min(a.userData.head * 2.6, len * 0.6), sl = Math.max(len - hl, 0.001);
  a.userData.h.scale.setScalar(hl / (a.userData.head * 2.6));
  a.userData.s.scale.y = sl; a.userData.s.position.y = sl / 2; a.userData.h.position.y = sl + hl / 2;
}
export function label(text, cls = '', color = '#fff') {
  const d = document.createElement('div'); d.className = 'lbl ' + cls; d.innerHTML = text; d.style.color = color;
  return new CSS2DObject(d);
}
export function sci(x, d = 1) {
  if (!isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 3) return (+x.toPrecision(3)).toString().replace('-', '−');
  const m = x / 10 ** e;
  const sup = String(e).replace('-', '⁻').replace(/\d/g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  return `${m.toFixed(d).replace('-', '−')}·10${sup}`;
}
export function seg(id, cb) {
  const el = $(id);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); cb(isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v);
  });
}
export function bindRange(id, out, fmt, cb) {
  const el = $(id); const f = () => { if (out) $(out).textContent = fmt(+el.value); cb(+el.value); };
  el.addEventListener('input', f); f(); return el;
}
export function read(rows, formula) {
  $('read').innerHTML = rows.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('') +
    (formula ? `<div class="f">${formula}</div>` : '');
}
const cWeak = new THREE.Color(0x3b5bdb), cStrong = new THREE.Color(0x9be7ff);
export const heat = t => cWeak.clone().lerp(cStrong, Math.min(1, Math.max(0, t)));
export function haloTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
let _halo;
export function glowBall(color, r = 0.2, haloScale = 6.5) {
  _halo = _halo || haloTex();
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .9, roughness: .3 }));
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: _halo, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  h.scale.setScalar(r * haloScale); m.add(h); m.userData.halo = h;
  return m;
}

/** Fading trail line (ring buffer). */
export class Trail {
  constructor(n = 700, rgb = [1, .45, .6]) {
    this.n = n; this.count = 0; this.rgb = rgb;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.line = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true }));
    this.line.frustumCulled = false;
  }
  reset() { this.count = 0; this.line.geometry.setDrawRange(0, 0); }
  push(v) {
    const n = this.n;
    if (this.count < n) this.pos.set([v.x, v.y, v.z], this.count * 3);
    else { this.pos.copyWithin(0, 3); this.pos.set([v.x, v.y, v.z], (n - 1) * 3); }
    this.count++;
    const f = Math.min(this.count, n), [r, g, b] = this.rgb;
    for (let k = 0; k < f; k++) { const a = k / f; this.col.set([r * a + .04, g * a + .04, b * a + .12], k * 3); }
    const geo = this.line.geometry;
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, f);
  }
}

/** Line from points (dashed optional). */
export function polyline(points, color = 0x94a3b8, dashed = false, opacity = 1) {
  const mat = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.15, gapSize: 0.1, transparent: true, opacity })
    : new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
  const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), mat);
  if (dashed) l.computeLineDistances();
  return l;
}
export function setPolyline(l, points) {
  l.geometry.dispose(); l.geometry = new THREE.BufferGeometry().setFromPoints(points);
  if (l.material.isLineDashedMaterial) l.computeLineDistances();
}

/** Small live graph drawn on a 2D canvas (e.g. EMF against time). */
export class MiniGraph {
  constructor(canvas, { color = '#fbbf24', label = '', tLabel = 't', span = 6, color2 = null, label2 = '' } = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.color = color; this.color2 = color2;
    this.label = label; this.label2 = label2; this.tLabel = tLabel; this.span = span; this.data = [];
  }
  clear() { this.data = []; }
  push(t, v, v2) { this.data.push([t, v, v2]); while (this.data.length && this.data[0][0] < t - this.span) this.data.shift(); }
  draw(vmax) {
    const cv = this.cv, dpr = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = this.ctx; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(148,163,184,.25)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(26, h / 2); g.lineTo(w - 4, h / 2); g.moveTo(26, 4); g.lineTo(26, h - 4); g.stroke();
    g.fillStyle = '#9fb0cf'; g.font = '12px Heebo,sans-serif'; g.textAlign = 'left';
    g.fillText(this.label, 30, 13); g.textAlign = 'right'; g.fillText(this.tLabel, w - 4, h / 2 - 5);
    if (this.label2) { g.fillStyle = this.color2; g.textAlign = 'left'; g.fillText(this.label2, 30, h - 6); }
    if (this.data.length < 2) return;
    const t1 = this.data[this.data.length - 1][0], t0 = t1 - this.span;
    const X = t => 26 + (t - t0) / this.span * (w - 30), Y = v => h / 2 - v / vmax * (h / 2 - 8);
    const plot = (k, col) => {
      g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath();
      this.data.forEach((d, i) => { const x = X(d[0]), y = Y(d[k]); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    };
    if (this.color2) plot(2, this.color2);
    plot(1, this.color);
  }
}

/** Build renderer, scene, camera, controls, modes, tabs and the main loop. */
export function createApp({ modes, start, gridY = -4.2, fog = [18, 42] }) {
  const stage = $('stage');
  const t = document.createElement('canvas');
  if (!(t.getContext('webgl2') || t.getContext('webgl'))) {
    stage.innerHTML = '<div style="position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;font-size:18px;line-height:1.6">' +
      'הדפדפן או המכשיר הזה לא תומך בגרפיקה תלת-ממדית (WebGL).<br>נסו דפדפן אחר, למשל Chrome, או מכשיר אחר.</div>';
    throw new Error('WebGL unavailable');
  }
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.localClippingEnabled = true;
  stage.appendChild(renderer.domElement);
  const labelR = new CSS2DRenderer();
  labelR.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none;direction:ltr';
  stage.appendChild(labelR.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x070d20, fog[0], fog[1]);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 3; controls.maxDistance = 45; controls.autoRotateSpeed = 1.2;

  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a1030, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(5, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0x7c9cff, 0.8); rim.position.set(-6, 3, -8); scene.add(rim);
  const grid = new THREE.GridHelper(24, 24, 0x334a7a, 0x1b2748);
  grid.material.transparent = true; grid.material.opacity = 0.45; grid.position.y = gridY; scene.add(grid);
  {
    const n = 600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 60 + Math.random() * 40, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fb4ff, size: 0.15, fog: false, transparent: true, opacity: .7 })));
  }

  const app = { THREE, scene, camera, renderer, controls, labelR, grid, stage, mode: null, modes, camGoal: null };
  for (const m of Object.values(modes)) { if (m.group) scene.add(m.group); }

  const narrow = () => innerWidth < 760;
  app.setView = (v, instant) => {
    const p = modes[app.mode].cam;
    const pos = new THREE.Vector3(...(p[v] || p.side)).multiplyScalar(narrow() ? 1.2 : 1);
    const target = new THREE.Vector3(...(p.target || [0, 0, 0]));
    if (instant) { camera.position.copy(pos); controls.target.copy(target); app.camGoal = null; }
    else app.camGoal = { pos, target, p0: camera.position.clone(), t0: controls.target.clone(), k: 0 };
    $('vSide')?.classList.toggle('on', v === 'side'); $('vTop')?.classList.toggle('on', v === 'top');
  };
  app.setMode = (m, instant) => {
    app.mode = m;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    document.querySelectorAll('#panel section').forEach(s => s.hidden = s.dataset.p !== m);
    for (const [k, md] of Object.entries(modes)) {
      if (!md.group) continue;
      const on = k === m; md.group.visible = on;
      md.group.traverse(o => { if (o.isCSS2DObject) o.element.style.visibility = on ? '' : 'hidden'; });
    }
    grid.visible = modes[m].grid !== false;
    modes[m].enter?.();
    app.setView('side', instant);
    history.replaceState(null, '', '#' + m);
  };
  $('tabs')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) app.setMode(b.dataset.m); });
  $('vSide') && ($('vSide').onclick = () => app.setView('side'));
  $('vTop') && ($('vTop').onclick = () => app.setView('top'));
  $('vSpin') && ($('vSpin').onclick = () => { controls.autoRotate = !controls.autoRotate; $('vSpin').classList.toggle('on', controls.autoRotate); });
  controls.addEventListener('start', () => { app.camGoal = null; $('vSide')?.classList.remove('on'); $('vTop')?.classList.remove('on'); });
  $('toggle') && ($('toggle').onclick = () => $('panel').classList.toggle('closed'));

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h); labelR.setSize(w, h);
    camera.aspect = w / h; camera.fov = narrow() ? 58 : 45; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  if (narrow()) $('panel')?.classList.add('closed');

  // dragging objects: app.addDrag(getObject, getPlane, onMove)
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const drags = []; let dragging = null;
  const pRay = e => { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); };
  const live = () => drags.filter(d => d.mode === app.mode && d.obj().visible);
  app.addDrag = (mode, obj, plane, onMove) => drags.push({ mode, obj, plane, onMove });
  stage.addEventListener('pointerdown', e => {
    pRay(e);
    for (const d of live()) if (ray.intersectObject(d.obj(), true).length) {
      dragging = d; controls.enabled = false; app.camGoal = null; renderer.domElement.style.cursor = 'grabbing';
      e.stopPropagation(); e.preventDefault(); return;
    }
  }, { capture: true });
  addEventListener('pointermove', e => {
    if (!dragging) {
      if (e.target !== renderer.domElement || !drags.length) return;
      pRay(e); renderer.domElement.style.cursor = live().some(d => ray.intersectObject(d.obj(), true).length) ? 'grab' : ''; return;
    }
    pRay(e); if (ray.ray.intersectPlane(dragging.plane(), hit)) dragging.onMove(hit.clone());
  });
  addEventListener('pointerup', () => { if (dragging) { dragging = null; controls.enabled = true; renderer.domElement.style.cursor = ''; } });

  const clock = new THREE.Clock(); let T = 0;
  function loop() {
    const dt = Math.min(clock.getDelta(), 0.05); T += dt;
    const g = app.camGoal;
    if (g) {
      g.k = Math.min(1, g.k + dt * 1.6); const e = 1 - Math.pow(1 - g.k, 3);
      camera.position.lerpVectors(g.p0, g.pos, e); controls.target.lerpVectors(g.t0, g.target, e);
      if (g.k >= 1) app.camGoal = null;
    }
    controls.update();
    modes[app.mode].tick?.(dt, T);
    renderer.render(scene, camera); labelR.render(scene, camera);
    requestAnimationFrame(loop);
  }
  app.run = () => {
    const h = (location.hash || '').slice(1);
    app.setMode(modes[h] ? h : start, true);
    loop();
  };
  return app;
}
