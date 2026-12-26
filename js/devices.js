// Real-looking devices, modelled in code. 1 unit = 10 cm. Every device stands on y = 0.
import * as THREE from '../vendor/three.min.js';

const { RoundedBoxGeometry, mergeGeometries } = THREE;

export const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);

// ---------- materials ----------
export const M = {
  alu: () => new THREE.MeshPhysicalMaterial({ color: 0xc3c7cc, metalness: 0.92, roughness: 0.36, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
  aluDark: () => new THREE.MeshStandardMaterial({ color: 0x3a3e44, metalness: 0.85, roughness: 0.42 }),
  plastic: (c = 0x17191c, r = 0.55) => new THREE.MeshStandardMaterial({ color: c, metalness: 0, roughness: r }),
  glass: () => new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
  copper: () => new THREE.MeshStandardMaterial({ color: 0xc87a4a, metalness: 1, roughness: 0.32 }),
  gold: () => new THREE.MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: 0.3 }),
  chip: () => new THREE.MeshStandardMaterial({ color: 0x1b1d20, metalness: 0.1, roughness: 0.5 }),
};

// ---------- geometry helpers ----------
const roundRect = (w, d, r) => {
  const s = new THREE.Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
export const slabGeo = (w, d, h, r = 0.1, b = 0.012) => {
  const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * b, d - 2 * b, Math.max(r - b, 0.001)), { depth: h - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 14 });
  return g.rotateX(-Math.PI / 2).translate(0, b, 0);
};
export const faceGeo = (w, d, r = 0.02) => {
  const g = new THREE.ShapeGeometry(roundRect(w, d, r), 12), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5);
  return g.rotateX(-Math.PI / 2);
};
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const slab = (w, d, h, r, m, x, y, z, b) => mesh(slabGeo(w, d, h, r, b), m, x, y, z);
const cyl = (r, h, m, x, y, z, seg = 32) => mesh(new THREE.CylinderGeometry(r, r, h, seg), m, x, y + h / 2, z);

export const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const loader = new THREE.TextureLoader();
export const imgTex = (url) => { const t = loader.load(url, () => dispatchEvent(new Event('devices:texture'))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export const screenMat = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });

// ---------- keys (laptop and mechanical keyboard) ----------
const ROWS = [
  [['esc', 1], ...'1234567890-='.split('').map((k) => [k, 1]), ['delete', 2]],
  [['tab', 1.5], ...'QWERTYUIOP[]'.split('').map((k) => [k, 1]), ['\\', 1.5]],
  [['caps', 1.8], ..."ASDFGHJKL;'".split('').map((k) => [k, 1]), ['return', 2.2]],
  [['shift', 2.35], ...'ZXCVBNM,./'.split('').map((k) => [k, 1]), ['shift', 2.65]],
  [['ctrl', 1.25], ['fn', 1], ['alt', 1.25], ['', 6.25], ['alt', 1.25], ['ctrl', 1], ['‹', 1], ['›', 2]],
];
export function keys({ u, h, gap, r, color = () => '#17191c', legend = () => '#c9cdd2', taper = 0 }) {
  const geos = [], cache = {}, W = 15 * u, D = 5 * u, C = new THREE.Color();
  const tex = canvasTex(1500, 500, (g) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    ROWS.forEach((row, j) => { let x = 0; row.forEach(([k, w]) => {
      g.fillStyle = legend(k); g.font = `500 ${k.length > 1 ? 20 : 34}px Archivo, Arial, sans-serif`;
      g.fillText(k, (x + w / 2) * 100, j * 100 + 52); x += w; }); });
  });
  ROWS.forEach((row, j) => { let x = 0; row.forEach(([k, w]) => {
    const base = cache[w] ||= new RoundedBoxGeometry(w * u - gap, h, u - gap, 3, r);
    const g = base.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3); C.set(color(k));
    if (taper) { const p = g.attributes.position; for (let i = 0; i < n; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) - Math.sign(p.getX(i)) * taper, p.getY(i), p.getZ(i) * (1 - taper / u * 2)); g.computeVertexNormals(); }
    for (let i = 0; i < n; i++) C.toArray(col, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g.translate((x + w / 2) * u - W / 2, h / 2, (j + 0.5) * u - D / 2)); x += w; }); });
  const grp = new THREE.Group();
  const body = mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
  const lg = new THREE.Mesh(faceGeo(W, D, 0.001), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  lg.position.y = h + 0.0015; grp.add(body, lg); grp.userData = { W, D, body }; return grp;
}

// ---------- circuit board texture ----------
const pcbTex = (w, h, seed, base = '#12352c', trace = '#1d5345') => canvasTex(w, h, (g) => {
  const R = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); g.lineWidth = 2; g.strokeStyle = trace;
  for (let i = 0; i < 230; i++) { let x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { const L = 20 + R() * 90, a = Math.floor(R() * 8) * Math.PI / 4; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); } g.stroke();
    g.fillStyle = '#b99a55'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  g.fillStyle = '#cfd8d3'; g.font = '13px monospace'; for (let i = 0; i < 46; i++) g.fillText('RCULQ'[i % 5] + Math.floor(R() * 900), R() * w, R() * h);
});

function board() {
  const g = new THREE.Group(), R = rng(7), chip = M.chip(), alu = M.aluDark(), cu = M.copper();
  g.add(slab(2.86, 0.98, 0.016, 0.04, M.plastic(0x12352c, 0.6), 0, 0, 0, 0.003));
  const top = mesh(faceGeo(2.86, 0.98, 0.04), new THREE.MeshStandardMaterial({ map: pcbTex(1430, 490, 3), roughness: 0.55 }), 0, 0.0165, 0); top.castShadow = false; g.add(top);
  // fans
  for (const s of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(s * 1.13, 0.017, -0.05);
    f.add(slab(0.54, 0.62, 0.05, 0.2, alu, 0, 0, 0, 0.006), cyl(0.21, 0.004, M.plastic(0x060708), 0, 0.05, 0), cyl(0.07, 0.012, alu, 0, 0.05, 0));
    const blades = []; for (let i = 0; i < 27; i++) { const b = new THREE.BoxGeometry(0.13, 0.008, 0.006); b.translate(0.135, 0, 0).rotateY(i / 27 * Math.PI * 2); blades.push(b); }
    f.add(mesh(mergeGeometries(blades), M.plastic(0x2b2f34, 0.4), 0, 0.056, 0)); g.add(f);
  }
  // heat pipe and processor plate
  const curve = new THREE.CatmullRomCurve3([[-1.1, 0.055, -0.36], [-0.6, 0.055, -0.36], [-0.25, 0.055, -0.14], [0.25, 0.055, -0.14], [0.6, 0.055, -0.36], [1.1, 0.055, -0.36]].map((p) => new THREE.Vector3(...p)));
  const pipe = mesh(new THREE.TubeGeometry(curve, 80, 0.032, 10), cu); pipe.scale.y = 0.8; pipe.position.y = 0.01; g.add(pipe);
  g.add(slab(0.46, 0.4, 0.03, 0.03, cu, 0, 0.02, -0.14, 0.004));
  for (const x of [-0.52, 0.5]) g.add(slab(0.2, 0.2, 0.022, 0.01, chip, x, 0.016, 0.02, 0.003));
  for (let i = 0; i < 4; i++) g.add(slab(0.17, 0.1, 0.018, 0.008, chip, -0.36 + i * 0.22, 0.016, 0.27, 0.002));
  // small parts
  const parts = []; const cols = [0xb79a6b, 0x2a2d31, 0xd4d6d8, 0x8d7a58].map((c) => new THREE.Color(c));
  for (let i = 0; i < 230; i++) { const w = 0.012 + R() * 0.02, b = new THREE.BoxGeometry(w * 1.6, 0.014, w), c = cols[i % 4], n = b.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) c.toArray(a, k * 3);
    b.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (R() > 0.5) b.rotateY(Math.PI / 2); parts.push(b.translate((R() - 0.5) * 1.6, 0.023, (R() - 0.5) * 0.86)); }
  g.add(mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2 })));
  return g;
}

// ---------- laptop. setOpen(angle), setExplode(0..1) ----------
export function laptop({ screen }) {
  const W = 3.12, D = 2.18, root = new THREE.Group(), alu = M.alu(), P = {};
  const part = (n, y) => { const g = new THREE.Group(); g.position.y = y; g.userData.y0 = y; root.add(g); return (P[n] = g); };

  const bottom = part('bottom', 0.02);
  bottom.add(slab(W, D, 0.04, 0.13, alu, 0, 0, 0, 0.014));
  const inner = slab(W - 0.12, D - 0.12, 0.012, 0.09, M.aluDark(), 0, 0.032, 0, 0.003); bottom.add(inner);
  for (const [x, z] of [[-1.3, -0.85], [1.3, -0.85], [-1.3, 0.85], [1.3, 0.85]]) bottom.add(cyl(0.09, 0.02, M.plastic(0x101214, 0.9), x, -0.02, z));

  const bat = part('battery', 0.052), bm = M.plastic(0x1d2023, 0.48);
  for (const [x, w] of [[-0.94, 0.88], [0, 0.92], [0.94, 0.88]]) bat.add(slab(w, 0.84, 0.03, 0.05, bm, x, 0, 0.56, 0.008));
  const bl = mesh(faceGeo(0.7, 0.3, 0.01), new THREE.MeshStandardMaterial({ roughness: 0.7, transparent: true, map: canvasTex(700, 300, (g) => { g.fillStyle = '#c4c9cd'; g.font = '600 44px Archivo, Arial'; g.fillText('Li-ion 69.6 Wh', 24, 70); g.font = '26px Archivo, Arial'; g.fillText('15.4 V   4520 mAh', 24, 118); g.fillText('Do not puncture or crush.', 24, 158); g.fillRect(24, 200, 380, 4); }) }), 0, 0.031, 0.5); bl.castShadow = false; bat.add(bl);

  const bd = part('board', 0.052); const pcb = board(); pcb.position.z = -0.5; bd.add(pcb);

  const ssd = part('ssd', 0.09), sg = new THREE.Group(); sg.position.set(0.5, 0, -0.12); ssd.add(sg);
  sg.add(slab(0.8, 0.22, 0.012, 0.008, M.plastic(0x10261f), 0, 0, 0, 0.002));
  for (const x of [-0.24, 0.02]) sg.add(slab(0.2, 0.17, 0.016, 0.006, M.chip(), x, 0.01, 0, 0.002));
  sg.add(slab(0.11, 0.12, 0.014, 0.006, M.chip(), 0.22, 0.01, 0, 0.002), slab(0.05, 0.2, 0.013, 0.002, M.gold(), 0.39, 0, 0, 0.001));

  const sec = part('security', 0.09), cg = new THREE.Group(); cg.position.set(-0.62, 0, -0.18); sec.add(cg);
  cg.add(slab(0.3, 0.3, 0.03, 0.012, M.chip(), 0, 0, 0, 0.004));
  const pins = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(0.014, 0.006, 0.05); b.translate((i - 4) * 0.03, 0.006, 0.17).rotateY(s * Math.PI / 2); pins.push(b); }
  cg.add(mesh(mergeGeometries(pins), M.gold()));
  const cl = mesh(faceGeo(0.26, 0.26, 0.005), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, map: canvasTex(256, 256, (g) => { g.strokeStyle = g.fillStyle = '#d5d9dc'; g.lineWidth = 9; g.beginPath(); g.arc(128, 88, 30, Math.PI, 0); g.stroke(); g.beginPath(); g.roundRect(82, 92, 92, 70, 10); g.fill(); g.font = '600 26px Archivo, Arial'; g.textAlign = 'center'; g.fillText('TPM 2.0', 128, 212); }) }), 0, 0.0312, 0); cl.castShadow = false; cg.add(cl);

  const top = part('keyboard', 0.066);
  top.add(slab(W, D, 0.05, 0.13, alu, 0, 0, 0, 0.012));
  const u = 0.183, well = slab(15 * u + 0.05, 5 * u + 0.05, 0.004, 0.04, M.plastic(0x0b0c0e, 0.7), 0, 0.0478, -0.34, 0.001), kb = keys({ u, h: 0.02, gap: 0.022, r: 0.008 });
  kb.position.set(0, 0.05, -0.34); top.add(well, kb);
  const pad = mesh(faceGeo(1.22, 0.74, 0.05), new THREE.MeshPhysicalMaterial({ color: 0xb4b8be, metalness: 0.75, roughness: 0.3 }), 0, 0.0508, 0.62), rim = mesh(faceGeo(1.236, 0.756, 0.055), M.plastic(0x7b7f85), 0, 0.0504, 0.62); pad.castShadow = rim.castShadow = false; top.add(rim, pad);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const p = mesh(new RoundedBoxGeometry(0.01, 0.02, 0.1, 2, 0.004), M.plastic(0x050505), s * (W / 2 - 0.002), 0.024, -0.6 + i * 0.2); top.add(p); }

  // The lid turns on the back edge. Its own +z points from the hinge to the top edge when flat.
  const lift = part('display', 0.112), hinge = new THREE.Group(); hinge.position.set(0, 0, -D / 2 + 0.05); lift.add(hinge);
  const lid = new THREE.Group(); hinge.add(lid); const LD = D - 0.06; lid.position.z = 0;
  const shell = slab(W, LD, 0.034, 0.13, alu, 0, 0.004, LD / 2, 0.012), glass = mesh(faceGeo(W - 0.05, LD - 0.05, 0.11), M.glass(), 0, 0, LD / 2);
  glass.geometry.rotateX(Math.PI); glass.position.y = 0.003; glass.castShadow = false;
  const sw = W - 0.17, sh = sw / 1.6, scr = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat(screen)); scr.rotation.set(Math.PI / 2, 0, 0); scr.position.set(0, 0.0, LD / 2 + 0.015);
  lid.add(shell, glass, scr);
  const bar = mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 20).rotateZ(Math.PI / 2), M.plastic(0x1a1c1f), 0, 0.01, 0); hinge.add(bar);

  const E = { bottom: 0, battery: 0.42, board: 0.84, security: 1.42, ssd: 1.42, keyboard: 2.3, display: 3.02 };
  let open = 1.9, ex = 0;
  const apply = () => { for (const k in P) P[k].position.y = P[k].userData.y0 + E[k] * ex; hinge.rotation.x = -(open + (Math.PI - open) * ex); lift.position.z = ex * (D - 0.05); const q = 0.25 + 0.75 * Math.min(1, ex * 4); for (const k of ['board', 'ssd', 'security', 'battery']) { P[k].visible = ex > 0.004; P[k].scale.y = q; } };
  const api = { root, parts: P, screen: scr, glass, setOpen(a) { open = a; apply(); }, setExplode(e) { ex = e; apply(); }, hinge };
  apply(); return api;
}

// ---------- phone / tablet: lies flat, screen up ----------
export function tablet({ w, d, h = 0.075, r = 0.12, bezel = 0.035, screen, body }) {
  const g = new THREE.Group(); g.add(slab(w, d, h, r, body || M.aluDark(), 0, 0, 0, 0.022));
  const gl = mesh(faceGeo(w - 0.03, d - 0.03, r - 0.015), M.glass(), 0, h + 0.0006, 0); gl.castShadow = false;
  const s = new THREE.Mesh(faceGeo(w - 0.03 - bezel * 2, d - 0.03 - bezel * 2, Math.max(r - bezel - 0.01, 0.01)), screenMat(screen)); s.position.y = h + 0.0016;
  g.add(gl, s); g.userData.screen = s;
  for (const z of [-0.3, -0.12]) g.add(mesh(new RoundedBoxGeometry(0.014, 0.03, 0.13, 2, 0.006), M.aluDark(), w / 2, h / 2, z * d));
  return g;
}

// ---------- network gateway with antennas, and a small sensor ----------
export function gateway({ label = 'GATEWAY A', body = 0xe6e8ea } = {}) {
  const g = new THREE.Group(), pl = M.plastic(body, 0.42), dk = M.plastic(0x15171a, 0.5), leds = [];
  g.add(slab(1.5, 0.92, 0.26, 0.08, pl, 0, 0, 0, 0.03));
  for (const x of [-0.6, 0.6]) { const a = new THREE.Group(); a.position.set(x, 0.17, -0.5); a.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 20).rotateX(Math.PI / 2), dk)); const rod = mesh(new THREE.CapsuleGeometry(0.036, 1.05, 6, 16), dk, 0, 0.56, -0.05); a.add(rod); a.rotation.z = -x * 0.22; g.add(a); }
  const gold = M.gold();
  for (let i = 0; i < 5; i++) { const x = -0.1 + i * 0.155; g.add(mesh(new THREE.BoxGeometry(0.125, 0.115, 0.02), M.plastic(0x08090a), x, 0.12, 0.452)); const p = []; for (let k = 0; k < 8; k++) p.push(new THREE.BoxGeometry(0.006, 0.03, 0.004).translate((k - 3.5) * 0.012, 0, 0)); g.add(mesh(mergeGeometries(p), gold, x, 0.155, 0.464));
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0x35e07a, toneMapped: false })); l.position.set(x, 0.205, 0.462); g.add(l); leds.push(l); }
  const t = mesh(new THREE.PlaneGeometry(0.46, 0.12), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(460, 120, (c) => { c.fillStyle = '#22262a'; c.font = '700 50px Archivo, Arial'; c.fillText(label, 0, 76); }) }), -0.46, 0.13, 0.4625); t.castShadow = false; g.add(t);
  const slots = []; for (let i = 0; i < 16; i++) slots.push(new THREE.BoxGeometry(0.018, 0.004, 0.34).translate((i - 7.5) * 0.06, 0, 0)); g.add(mesh(mergeGeometries(slots), M.plastic(0x8f9498), 0, 0.2605, -0.12));
  g.userData.leds = leds; return g;
}
export function sensor(color = 0xe6e8ea, text = '22.5°C') {
  const g = new THREE.Group(); g.add(slab(0.46, 0.46, 0.16, 0.1, M.plastic(color, 0.42), 0, 0, 0, 0.03));
  const f = mesh(faceGeo(0.32, 0.2, 0.03), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(320, 200, (c) => { c.fillStyle = '#aab8a4'; c.fillRect(0, 0, 320, 200); c.fillStyle = '#1c241b'; c.font = '600 76px Archivo, Arial'; c.textAlign = 'center'; c.fillText(text, 160, 126); }) }), 0, 0.161, 0); f.castShadow = false; g.add(f); return g;
}

// ---------- mechanical keyboard with a key-frequency heatmap ----------
export function mechKeyboard() {
  const heat = { E: 1, T: 0.86, A: 0.8, O: 0.76, I: 0.7, N: 0.68, S: 0.64, R: 0.6, H: 0.58, L: 0.42, D: 0.42, C: 0.3, U: 0.3, M: 0.26, '': 0.95 };
  const lo = new THREE.Color('#2a2d31'), mid = new THREE.Color('#a33b1f'), hi = new THREE.Color('#ffc23d');
  const g = new THREE.Group(), u = 0.2, col = (k) => { const v = heat[k] || 0, c = lo.clone(); return v ? (v < 0.5 ? c.lerp(mid, v * 2) : c.copy(mid).lerp(hi, v * 2 - 1)) : c; };
  g.add(slab(15 * u + 0.18, 5 * u + 0.18, 0.14, 0.08, M.aluDark(), 0, 0, 0, 0.024));
  const k = keys({ u, h: 0.1, gap: 0.018, r: 0.016, taper: 0.014, color: col, legend: (x) => (heat[x] > 0.55 ? '#17130c' : '#e4e6e8') }); k.position.y = 0.135; g.add(k); return g;
}

// ---------- blood pressure monitor (HealthMe) ----------
export function bpMonitor() {
  const g = new THREE.Group(); g.add(slab(0.98, 1.12, 0.28, 0.16, M.plastic(0xf0f1f2, 0.35), 0, 0, 0, 0.05));
  const f = mesh(faceGeo(0.72, 0.62, 0.05), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(720, 620, (c) => { c.fillStyle = '#b4c1b0'; c.fillRect(0, 0, 720, 620); c.fillStyle = '#1b231a'; c.textAlign = 'right'; c.font = '600 210px Archivo, Arial'; c.fillText('118', 660, 220); c.fillText('76', 660, 430); c.font = '600 90px Archivo, Arial'; c.fillText('72', 660, 560); c.textAlign = 'left'; c.font = '600 40px Archivo, Arial'; c.fillText('SYS', 40, 200); c.fillText('DIA', 40, 410); c.fillText('PULSE', 40, 555); }) }), 0, 0.2815, -0.16); f.castShadow = false; g.add(f);
  g.add(cyl(0.13, 0.03, M.plastic(0x2f6f8f, 0.4), 0, 0.27, 0.36)); return g;
}

// ---------- light ----------
// Studio softboxes, seen only in reflections.
export function studio(renderer, scene, { sky = 0xdfe6ec, floor = 0x8f979e, key = 9, rimc = 5, warm = 0xffffff, level = 1 } = {}) {
  const s = new THREE.Scene(), box = (w, h, x, y, z, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(sky).multiplyScalar(level) }, b: { value: new THREE.Color(floor).multiplyScalar(level) } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.35,.6,p.y)),1.);}' })); s.add(dome);
  box(7, 4, -5, 8, 3, key, warm); box(2, 9, 9, 3, -2, rimc); box(9, 1.2, 0, 5, -9, rimc);
  const p = new THREE.PMREMGenerator(renderer), rt = p.fromScene(s, 0.03); scene.environment = rt.texture; p.dispose();
}
export function keyLight(scene, { x = -4, y = 8, z = 4, i = 2.4, color = 0xffffff, size = 6, map = 2048, blur = 6 } = {}) {
  const l = new THREE.DirectionalLight(color, i); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(map, map);
  Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 30 }); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.radius = blur; scene.add(l, l.target); return l;
}
