// 共用材質、幾何合批與小工具
import * as T from '../../vendor/three.bundle.js';

export const nightMats = [];            // 夜間會亮起的材質
const std = (color, roughness = .8, o = {}) => new T.MeshStandardMaterial({ color, roughness, ...o });

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.userData = { g, c }; return t;
}

function facade(wall, glass, cols, rows, tile) {
  const map = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .035})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 14); }
    const cw = w / cols, ch = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * cw + cw * .19, j * ch + ch * .22, cw * .64, ch * .54);
      g.fillStyle = glass; g.fillRect(i * cw + cw * .22, j * ch + ch * .26, cw * .58, ch * .48);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(i * cw + cw * .22, j * ch + ch * .26, cw * .58, ch * .1);
    }
  }, true);
  const emissiveMap = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const cw = w / cols, ch = h / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if ((i * 7 + j * 5) % 3) {
      g.fillStyle = (i + j) % 2 ? '#ffd58a' : '#ffe9c2'; g.fillRect(i * cw + cw * .22, j * ch + ch * .26, cw * .58, ch * .48);
    }
  }, true);
  const m = new T.MeshStandardMaterial({ map, emissiveMap, emissive: '#ffffff', emissiveIntensity: 0, roughness: .8 });
  m.userData.tile = tile; nightMats.push([m, 1.1]); return m;
}

const ribs = (a, b, tile) => {
  const map = canvasTex(64, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 3, 64); }, true);
  const m = new T.MeshStandardMaterial({ map, roughness: .6, metalness: .15 }); m.userData.tile = tile; return m;
};
const panel = () => {
  const map = canvasTex(128, 128, (g) => {
    g.fillStyle = '#12284a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1c3f74';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 2, j * 32 + 2, 28, 28);
    g.strokeStyle = 'rgba(200,220,255,.35)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 8, 0); g.lineTo(i * 8, 128); g.stroke(); }
  }, true);
  const m = new T.MeshStandardMaterial({ map, roughness: .22, metalness: .5 }); m.userData.tile = 3; return m;
};

export const M = {
  concrete: std('#d8d2c3', .88), concreteDark: std('#a9a496', .9), dome: std('#e6e1d4', .72), band: std('#c8745a', .8),
  asphalt: std('#4c5156', .95), pad: std('#b9b6a9', .95), line: std('#f3f0e2', .9), yellow: std('#f2b61b', .55), orange: std('#e2622a', .6),
  red: std('#c93a31', .55), blue: std('#2b6fb3', .5), green: std('#0b7a55', .55), white: std('#f4f4ef', .55), black: std('#23272a', .7),
  steel: std('#aeb6ba', .35, { metalness: .75 }), steelDark: std('#6c757b', .45, { metalness: .6 }), copper: std('#b9764a', .4, { metalness: .6 }),
  sand: std('#ead9ae', 1), rock: std('#8d877b', .95), wood: std('#9c6e45', .85), roof: std('#a8523c', .8), roofBlue: std('#4d7f9b', .6), brick: std('#a89c86', .95),
  olive: std('#59633e', .8), oliveDark: std('#3d4630', .8), lead: std('#3f6b4a', .8), trunk: std('#8a6b4b', .95),
  leaf: std('#3f7f43', .9), palm: std('#4c9445', .85), glassDark: std('#1f333d', .12, { metalness: .5 }), tent: std('#f6f3ea', .85), tire: std('#1d1f21', .95),
  glass: new T.MeshStandardMaterial({ color: '#cfeaf0', roughness: .05, metalness: .1, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }),
  facade: facade('#e3ddcf', '#3f5a66', 4, 4, 12), town: facade('#ece5d6', '#48606a', 3, 3, 8), town2: facade('#d9c3a5', '#4a5a5e', 3, 3, 8), town3: facade('#c5d3d2', '#3d525c', 3, 3, 8),
  hall: ribs('#c9d3d2', '#b4c0c0', 5), hallBlue: ribs('#7fa3ae', '#6c919d', 5), solar: panel()
};
export const lamp = (color, i = 2) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: .4 });

const mtx = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), v = new T.Vector3();

/** 把同材質的靜態幾何合併成單一 Mesh，大幅減少 draw call。 */
export class Batch {
  constructor(parent) { this.parent = parent; this.map = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    e.set(rx, ry, rz, 'YXZ'); g.applyMatrix4(mtx.compose(v.set(x, y, z), q.setFromEuler(e), one));
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g); return this;
  }
  box(mat, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d), t = mat.userData.tile;
    if (t) {
      const uv = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let i = 0; i < 24; i++) { const [a, b] = s[i >> 2]; uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(a / t)), uv.getY(i) * Math.max(1, Math.round(b / t))); }
    }
    return this.add(g, mat, x, y + h / 2, z, ry, rx, rz);
  }
  cyl(mat, r1, r2, h, x = 0, y = 0, z = 0, seg = 20, rx = 0, rz = 0) { return this.add(new T.CylinderGeometry(r1, r2, h, seg), mat, x, y + h / 2, z, 0, rx, rz); }
  gable(mat, w, h, d, x, y, z, ry = 0) {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return this.add(g, mat, x, y, z, ry);
  }
  pipe(mat, pts, r = .3, seg = 40) { return this.add(new T.TubeGeometry(curve(pts), seg, r, 8), mat); }
  flush(shadow = true) {
    const out = [];
    for (const [mat, list] of this.map) {
      const m = new T.Mesh(T.mergeGeometries(list), mat);
      m.castShadow = shadow && !mat.transparent; m.receiveShadow = true; this.parent.add(m); out.push(m);
    }
    this.map.clear(); return out;
  }
}

export const curve = (pts, closed = false) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', .4);

/** 文字立牌（中文以 canvas 繪製） */
export function sign(text, { w = 14, h = 4, bg = '#00694b', fg = '#ffffff', sub = '', post = 5, border = true } = {}) {
  const g = new T.Group(), k = 48;
  const tex = canvasTex(Math.round(w * k), Math.round(h * k), (c, W, H) => {
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    if (border) { c.strokeStyle = fg; c.lineWidth = H * .035; c.strokeRect(H * .06, H * .06, W - H * .12, H - H * .12); }
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    const font = '"Huninn","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif';
    let fs = H * (sub ? .4 : .5); c.font = `700 ${fs}px ${font}`;
    const max = W * .88, mw = c.measureText(text).width; if (mw > max) { fs *= max / mw; c.font = `700 ${fs}px ${font}`; }
    c.fillText(text, W / 2, H * (sub ? .4 : .52));
    if (sub) { let s = H * .19; c.font = `${s}px ${font}`; const m2 = c.measureText(sub).width; if (m2 > max) c.font = `${s * max / m2}px ${font}`; c.fillText(sub, W / 2, H * .76); }
  });
  const face = new T.MeshStandardMaterial({ map: tex, roughness: .6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .12 });
  nightMats.push([face, .55, .12]);
  const b = new T.Mesh(new T.BoxGeometry(w, h, .3), [M.steelDark, M.steelDark, M.steelDark, M.steelDark, face, M.steelDark]);
  b.position.y = post + h / 2; b.castShadow = true; g.add(b);
  if (post) for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(.18, .18, post + h * .5, 6), M.steelDark); p.position.set(s * w * .32, (post + h * .5) / 2, -.35); g.add(p); }
  return g;
}

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !mat.transparent; m.receiveShadow = true; parent?.add(m); return m;
}
export const box = (mat, w, h, d, x, y, z, parent) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
export const cyl = (mat, r1, r2, h, x, y, z, parent, seg = 16) => mesh(new T.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, parent);

/** 沿曲線流動的水珠／電流粒子 */
export class Flow {
  constructor(parent, pts, { n = 24, color = '#37b7ff', r = .22, speed = .12, closed = false, glow = 1.4 } = {}) {
    this.c = curve(pts, closed); this.n = n; this.speed = speed; this.t = 0; this.on = 1; this.o = new T.Object3D();
    this.m = new T.InstancedMesh(new T.SphereGeometry(r, 8, 6), lamp(color, glow), n); this.m.frustumCulled = false; parent.add(this.m); this.update(0);
  }
  update(dt) {
    this.m.visible = this.on > .02; if (!this.m.visible) return;
    this.t += dt * this.speed * this.on;
    for (let i = 0; i < this.n; i++) { this.c.getPoint((this.t + i / this.n) % 1, this.o.position); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
