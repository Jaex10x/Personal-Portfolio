// The 3D stage behind the page. Every <section data-shot> is one camera shot;
// scrolling holds a shot while its section is pinned and travels to the next one after it.
import * as THREE from '../vendor/three.min.js';
import * as D from './devices.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => (x = clamp(x)) * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

export async function start() {
  const canvas = $('#stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // The keys and labels are drawn with the page font, so wait for it, but not forever.
  await Promise.race([Promise.all([document.fonts.load('500 20px Archivo'), document.fonts.load('700 20px Archivo')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});

  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 90);
  D.studio(renderer, scene, { sky: 0xd6e2ee, floor: 0x7f93a8, key: 7, rimc: 4 }); scene.environmentIntensity = 0.75;
  const light = D.keyLight(scene, { i: 2.3, size: 5.6, blur: 7 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ color: 0x14304d, opacity: 0.34 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ---------- the devices ----------
  const img = (n) => D.imgTex(`images/screens/${n}.webp`);
  const cyberScreens = { home: img('cybercit-home') };
  const lap = D.laptop({ screen: cyberScreens.home });
  const iot = new THREE.Group(), gate = D.gateway(); iot.add(gate);
  for (const [x, z, r, t] of [[-0.5, 1.12, 0.25, '22.5°C'], [0.4, 1.3, -0.3, '45%']]) { const s = D.sensor(0xe6e8ea, t); s.position.set(x, 0, z); s.rotation.y = r; iot.add(s); }

  // home: place on the table. yaw/tilt: [on the table, in its own shot]. depth: used to stand it on its lower edge.
  const items = {
    cybercit: { o: lap.root, home: [0, 0], yaw: [0.12, -0.4] },
    kasalig: { o: D.tablet({ w: 2.5, d: 1.44, h: 0.06, r: 0.09, bezel: 0.05, screen: img('kasalig') }), home: [3.2, -0.5], yaw: [-0.24, 0.42], tilt: [0, 1.16], depth: 1.44 },
    alastro: { o: D.tablet({ w: 0.76, d: 1.62, screen: img('alastro'), bezel: 0.012 }), home: [2.2, 2.05], yaw: [-0.3, -0.48], tilt: [0, 1.2], depth: 1.62 },
    iot: { o: iot, home: [-3.1, 0.75], yaw: [0.4, 0.5] },
    keylogger: { o: D.mechKeyboard(), home: [-0.35, 2.85], yaw: [0.07, -0.42], tilt: [0, 0.42], depth: 1.18 },
    healthme: { o: D.bpMonitor(), home: [3.85, 1.95], yaw: [-0.35, 0.5], tilt: [0, 0.5], depth: 1.12 },
  };
  for (const k in items) { const it = items[k], g = new THREE.Group(); g.add(it.o); g.userData.key = k; scene.add(g); it.g = g; it.hover = it.hoverTo = 0; it.tilt ||= [0, 0]; it.depth ||= 0; }

  // ---------- the shots ----------
  // at: what the camera looks at, relative to the focused device. rise: camera height angle. w, h: what has to fit.
  const SHOTS = {
    hero: { focus: 'cybercit', at: [0.1, 0.86, -0.15], rise: 0.2, w: 4.05, h: 2.6, yaw: -0.46 },
    skills: { focus: 'cybercit', at: [0, 1.56, 0], rise: 0.37, w: 4.0, h: 4.9, yaw: -0.62 },
    table: { focus: null, at: [0.2, 0.25, 1.05], rise: 0.86, w: 9.5, h: 6.5 },
    cybercit: { focus: 'cybercit', at: [0.08, 0.86, -0.15], rise: 0.24, w: 3.95, h: 2.65, yaw: -0.36 },
    kasalig: { focus: 'kasalig', at: [0, 0.66, 0], rise: 0.2, w: 2.75, h: 1.75 },
    alastro: { focus: 'alastro', at: [0, 0.76, 0], rise: 0.2, w: 1.5, h: 1.95 },
    iot: { focus: 'iot', at: [0, 0.42, 0.35], rise: 0.5, w: 2.7, h: 2.3 },
    keylogger: { focus: 'keylogger', at: [0, 0.28, 0], rise: 0.52, w: 3.3, h: 1.9 },
    healthme: { focus: 'healthme', at: [0, 0.32, 0], rise: 0.45, w: 1.7, h: 1.4 },
  };
  const secs = $$('[data-shot]').map((el) => ({ el, name: el.dataset.shot, copy: $('.copy', el), ...SHOTS[el.dataset.shot] }));
  const home = (k) => new THREE.Vector3(items[k].home[0], 0, items[k].home[1]);
  for (const s of secs) {
    const c = s.focus ? home(s.focus) : new THREE.Vector3();
    s.target = c.clone().add(new THREE.Vector3(...s.at));
    s.away = {}; // devices that are not in the shot slide off the table, away from the one that is
    for (const k in items) s.away[k] = !s.focus || s.focus === k ? new THREE.Vector3() : home(k).sub(c).setY(0).normalize().multiplyScalar(8);
  }

  // ---------- layout: give the device the space that the text leaves free ----------
  let W = 0, H = 0, wide = true;
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; wide = W > 860;
    renderer.setPixelRatio(Math.min(devicePixelRatio, wide ? 1.75 : 2)); renderer.setSize(W, H, false); cam.aspect = W / H;
    const top = 76, tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect;
    for (const s of secs) {
      s.start = s.el.offsetTop; s.hold = s.el.offsetHeight - innerHeight;
      const cw = s.copy.offsetWidth, ch = s.copy.offsetHeight, m = wide ? 52 : 14; let x0 = m, x1 = W - m, y0 = top, y1 = H - 34;
      if (!wide) y1 = H - ch - 34;
      else if (s.name === 'table') y0 = 100;
      else if (s.name === 'skills') { x0 = W * 0.27; x1 = W * 0.76; }
      else if (s.el.classList.contains('right')) x1 = W - cw - 2 * m; else x0 = cw + 2 * m;
      s.cx = (x0 + x1) / 2 / W; s.cy = (y0 + y1) / 2 / H;
      s.dist = Math.max(s.w / (2 * th * ((x1 - x0) / W)), s.h / (2 * tv * (Math.max(y1 - y0, 120) / H)));
    }
    wake();
  }
  

  // ---------- state for a scroll position ----------
  let y = scrollY, turn = 0, turnTo = 0, dragging = false, drawn = '', currentName = '';
  const tgt = new THREE.Vector3(), v = new THREE.Vector3();
  const labels = $$('.layer').map((el) => ({ el, part: el.dataset.part, side: +el.dataset.side, at: new THREE.Vector3(...el.dataset.at.split(',').map(Number)) }));
  const lines = $('#leaders'), picks = $$('.pick a').map((el) => ({ el, k: el.hash.slice(1) }));
  const pickAt = { cybercit: [-0.1, 1.3], kasalig: [-0.1, 0.92], alastro: [0, 1.0], iot: [-0.05, 1.75], keylogger: [0, 0.74], healthme: [0, 0.8] };

  function locate(sy) {
    let i = 0; while (i < secs.length - 1 && sy >= secs[i + 1].start) i++;
    const s = secs[i], past = sy - s.start - s.hold;
    if (past <= 0 || i === secs.length - 1) return { a: s, b: s, k: 0, local: clamp((sy - s.start) / (s.hold || 1)) };
    let k = past / (secs[i + 1].start - s.start - s.hold); if (calm.matches) k = k < 0.5 ? 0 : 1;
    return { a: s, b: secs[i + 1], k, local: 1 };
  }

  function draw() {
    const { a, b, k: raw, local } = locate(y), k = ease(raw), near = raw < 0.5 ? a : b; currentName = near.name;
    // camera
    const el = mix(a.rise, b.rise, k), dist = Math.exp(mix(Math.log(a.dist), Math.log(b.dist), k)); tgt.lerpVectors(a.target, b.target, k);
    cam.position.set(tgt.x, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(el) * dist); cam.lookAt(tgt);
    cam.near = Math.max(0.5, dist - 7); cam.far = dist + 26; // a tight range keeps thin layers, such as screens on glass, from flickering
    cam.setViewOffset(W, H, (0.5 - mix(a.cx, b.cx, k)) * W, (0.5 - mix(a.cy, b.cy, k)) * H, W, H);
    light.target.position.set(tgt.x, 0, tgt.z); light.position.set(tgt.x - 5, 9, tgt.z + 3.5);
    // devices
    for (const key in items) {
      const it = items[key], f = (a.focus === key ? 1 - k : 0) + (b.focus === key ? k : 0), yaw = (s) => (s.focus === key ? s.yaw ?? it.yaw[1] : it.yaw[0]), tilt = mix(it.tilt[0], it.tilt[1], f);
      // one device lingers while the next one is already coming in, so the table is never empty
      const A = a.away[key], B = b.away[key], p = A.lengthSq() && B.lengthSq() ? 1 : 2.4;
      v.copy(A).multiplyScalar((1 - k) ** p).addScaledVector(B, k ** p); it.g.visible = v.lengthSq() < 60;
      it.g.position.set(it.home[0] + v.x, Math.sin(tilt) * it.depth / 2 + it.hover * 0.14, it.home[1] + v.z);
      it.g.rotation.y = mix(yaw(a), yaw(b), k) + turn * f; it.o.rotation.x = tilt;
    }
    // the laptop comes apart in the skills shot and closes again on the way out
    let e = 0; if (a.name === 'skills') e = calm.matches ? 1 - k : a === b ? ease(local / 0.5) : 1 - ease(raw / 0.62); else if (b.name === 'skills' && calm.matches) e = k;
    lap.setExplode(e); lap.setOpen(1.86);
    renderer.render(scene, cam);

    // text fades with its section
    for (const s of secs) { const d = Math.abs(s === a ? (a === b ? 0 : raw) : s === b ? 1 - raw : 1); s.copy.style.opacity = calm.matches ? '' : 1 - ease((d - 0.08) / 0.5); }
    overlay(e, near === secs.find((s) => s.name === 'skills') && raw < 0.2, near.name === 'table' ? 1 - ease(Math.min(raw, 1 - raw) / 0.16) : 0);
  }
  const px = (p) => { p.project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  function overlay(e, on, table) {
    const show = on ? ease((e - 0.7) / 0.3) : 0; let d = '';
    if (wide) for (const l of labels) {
      l.el.style.opacity = show; if (!show) continue;
      const [x, yy] = px(lap.parts[l.part].localToWorld(v.copy(l.at))), X = l.side > 0 ? W * 0.775 : W * 0.255;
      l.el.style.transform = `translate(${l.side > 0 ? X : X - l.el.offsetWidth}px, ${yy - 15}px)`;
      d += `<path d="M${x} ${yy}H${X - l.side * 12}"/><circle cx="${x}" cy="${yy}" r="3.5"/>`;
    } else for (const l of labels) l.el.style.opacity = l.el.style.transform = '';
    if (d !== drawn) { lines.innerHTML = d; drawn = d; } lines.style.opacity = show;
    for (const p of picks) {
      if (!wide) { p.el.style.transform = p.el.style.opacity = p.el.style.visibility = ''; continue; }
      p.el.style.opacity = table; p.el.style.visibility = table > 0.02 ? 'visible' : 'hidden'; if (table <= 0.02) continue;
      const it = items[p.k], [ox, oz] = pickAt[p.k], [x, yy] = px(v.set(it.g.position.x + ox, 0, it.g.position.z + oz));
      p.el.style.transform = `translate(${x}px, ${yy}px) translateX(-50%)`;
    }
  }

  // ---------- draw only when something moves ----------
  let raf = 0, last = 0, stale = true;
  const wake = () => { stale = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function tick(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const f = 1 - Math.exp(-dt * 9), goal = scrollY; let busy = false;
    y = calm.matches || Math.abs(goal - y) < 0.4 ? goal : y + (goal - y) * f; if (y !== goal) busy = true;
    if (!dragging) turnTo *= 1 - f * 0.35; if (Math.abs(turnTo) < 0.001) turnTo = 0;
    turn = Math.abs(turnTo - turn) < 0.0005 ? turnTo : turn + (turnTo - turn) * Math.min(1, f * 1.8); if (turn !== turnTo || turnTo) busy = true;
    for (const k in items) { const it = items[k]; if (Math.abs(it.hoverTo - it.hover) > 0.003) { it.hover += (it.hoverTo - it.hover) * f; busy = true; } else it.hover = it.hoverTo; }
    const covered = goal > secs.at(-1).start + secs.at(-1).hold + innerHeight; // the plain sections hide the stage
    if (!covered && (busy || stale)) { stale = false; draw(); }
    if (busy && !covered) raf = requestAnimationFrame(tick);
  }
  addEventListener('scroll', wake, { passive: true }); addEventListener('devices:texture', wake); calm.addEventListener('change', wake);
  new ResizeObserver(layout).observe(canvas); new ResizeObserver(layout).observe($('main'));

  // Network lights blink while the gateway is in the picture.
  setInterval(() => { if (document.hidden || calm.matches || !['iot', 'table'].includes(currentName) || y > secs.at(-1).start) return; gate.userData.leds.forEach((l) => l.material.color.set(Math.random() > 0.35 ? 0x35e07a : 0x1b4a30)); wake(); }, 260);

  // ---------- drag to turn, click to visit ----------
  const ray = new THREE.Raycaster(), p2 = new THREE.Vector2(); let sx = 0, sy = 0, from = 0, moved = false;
  const under = (ev) => { p2.set(ev.clientX / W * 2 - 1, 1 - ev.clientY / H * 2); ray.setFromCamera(p2, cam); let o = ray.intersectObjects(Object.values(items).map((i) => i.g), true)[0]?.object; while (o && !o.userData.key) o = o.parent; return o?.userData.key; };
  canvas.addEventListener('pointerdown', (ev) => { dragging = true; moved = false; sx = ev.clientX; sy = ev.clientY; from = turnTo; canvas.setPointerCapture(ev.pointerId); });
  canvas.addEventListener('pointermove', (ev) => {
    if (dragging) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) moved = true; turnTo = from + (ev.clientX - sx) / W * 5; canvas.style.cursor = 'grabbing'; return wake(); }
    if (ev.pointerType !== 'mouse') return;
    const k = currentName === 'table' ? under(ev) : null; canvas.style.cursor = currentName === 'table' ? (k ? 'pointer' : '') : 'grab'; hover(k);
  });
  const drop = () => { dragging = false; canvas.style.cursor = ''; wake(); };
  canvas.addEventListener('pointerup', (ev) => { const k = !moved && currentName === 'table' && under(ev); drop(); if (k) document.getElementById(k).scrollIntoView(); });
  canvas.addEventListener('pointercancel', drop); canvas.addEventListener('pointerleave', () => hover(null));
  function hover(k) { for (const n in items) items[n].hoverTo = n === k ? 1 : 0; wake(); }
  for (const p of picks) { for (const e of ['pointerenter', 'focus']) p.el.addEventListener(e, () => hover(p.k)); for (const e of ['pointerleave', 'blur']) p.el.addEventListener(e, () => hover(null)); }

  // Keyboard: bring a section into its shot when something in it gets the focus.
  $('main').addEventListener('focusin', (ev) => { const s = ev.target.matches(':focus-visible') && secs.find((o) => o.el.contains(ev.target)); if (s && (scrollY < s.start - 2 || scrollY > s.start + s.hold + 2)) scrollTo({ top: s.start + (s.name === 'skills' ? s.hold * 0.6 : 1), behavior: 'instant' }); if (s) { y = scrollY; draw(); } });

  // ---------- CyberCIT: change what the laptop shows ----------
  $$('.screens button').forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset.screen; lap.screen.material.map = cyberScreens[n] ||= img(`cybercit-${n}`);
    $$('.screens button').forEach((o) => o.setAttribute('aria-pressed', o === b)); wake();
  }));

  layout(); draw();
  for (const k in items) items[k].g.visible = true; renderer.compile(scene, cam); // no stutter when a device first appears
  draw(); document.documentElement.classList.add('ready');
  window.__stage = { jump: (sy) => { scrollTo({ top: sy, behavior: 'instant' }); y = sy; draw(); }, secs, info: renderer.info };
}
