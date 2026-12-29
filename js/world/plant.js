// 核三廠區示意模型（教學用簡化配置，非實際廠區圖面）
import * as T from '../../vendor/three.bundle.js';
import { M, Batch, Flow, box, cyl, mesh, sign, lamp, canvasTex, nightMats, curve } from './kit.js';

const Y = 2.6;                                    // 廠區整地高程
export const POOL = { x: 25, z: 32, w: 16, d: 8, h: 8 };

export function buildPlant(ctx) {
  const root = new T.Group(); root.position.y = Y; root.name = 'plant';
  const b = new Batch(root), upd = [], pick = ctx.pick;

  // 鋪面與廠內道路
  b.box(M.pad, 140, .12, 104, 20, 0, 0); b.box(M.asphalt, 136, .1, 5, 20, .1, 46); b.box(M.asphalt, 136, .1, 5, 20, .1, -36); b.box(M.asphalt, 5, .1, 82, -8 - 42, .1, 5); b.box(M.asphalt, 5, .1, 82, 44, .1, 5);
  for (let i = 0; i < 22; i++) { b.box(M.line, 2.4, .04, .2, -44 + i * 6, .2, 46); b.box(M.line, 2.4, .04, .2, -44 + i * 6, .2, -36); }

  // ── 兩座反應爐圍阻體與廠房 ──
  const domeMat = M.dome.clone(), units = {};
  [[-18, 1], [25, 2]].forEach(([x, no]) => {
    const g = new T.Group(); g.position.set(x, 0, 8); root.add(g);
    const shell = domeMat.clone(); shell.transparent = true;
    const wall = mesh(new T.CylinderGeometry(8, 8, 17, 56, 1, true), shell, 0, 8.5, 0, g);
    const cap = mesh(new T.SphereGeometry(8, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2), shell, 0, 17, 0, g);
    const ringM = M.concreteDark.clone(); ringM.transparent = true;
    const rings = [2.5, 9.5, 16.8].map(y => { const r = mesh(new T.CylinderGeometry(8.14, 8.14, .5, 56), ringM, 0, y, 0, g); return r; });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; rings.push(mesh(new T.BoxGeometry(.9, 17, 1.2), ringM, Math.sin(a) * 8.1, 8.5, Math.cos(a) * 8.1, g)); rings[rings.length - 1].rotation.y = a; }
    cyl(M.steel, .25, .3, 4, 0, 26.4, 0, g, 8); const beacon = mesh(new T.SphereGeometry(.4, 10, 8), lamp('#ff4b3a', 1.5), 0, 28.6, 0, g);
    upd.push((dt, t) => { beacon.material.emissiveIntensity = (Math.sin(t * 2.4 + no) > .3 ? 3 : .3); });
    // 透視內部：反應爐壓力槽、蒸汽產生器、調壓槽（西屋三迴路 PWR）
    const inner = new T.Group(); inner.visible = false; g.add(inner);
    cyl(M.steel, 1.5, 1.5, 5, 0, 5, 0, inner, 28); mesh(new T.SphereGeometry(1.5, 28, 12, 0, 6.283, 0, 1.571), M.steel, 0, 7.5, 0, inner); const bot = mesh(new T.SphereGeometry(1.5, 28, 12, 0, 6.283, 1.571, 1.571), M.steel, 0, 2.5, 0, inner);
    const coreM = new T.MeshStandardMaterial({ color: '#8b969b', roughness: .5, wireframe: true }); cyl(coreM, 1.62, 1.62, 3, 0, 4.6, 0, inner, 20);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + .3, sx = Math.sin(a) * 5, sz = Math.cos(a) * 5;
      cyl(M.steelDark, .9, .9, 6, sx, 5.6, sz, inner, 20); cyl(M.steelDark, 1.4, .9, 1.6, sx, 9.4, sz, inner, 20); cyl(M.steelDark, 1.4, 1.4, 3.2, sx, 11.8, sz, inner, 20); mesh(new T.SphereGeometry(1.4, 20, 10, 0, 6.283, 0, 1.571), M.steelDark, sx, 13.4, sz, inner);
      const mk = (pts, m) => mesh(new T.TubeGeometry(curve(pts), 20, .32, 10), m, 0, 0, 0, inner);
      mk([[Math.sin(a) * 1.4, 6, Math.cos(a) * 1.4], [sx * .6, 5.6, sz * .6], [sx, 3.4, sz]], M.red);
      mk([[sx, 3, sz], [sx * .75 + 1, 3, sz * .75], [Math.sin(a + .35) * 1.4, 5.4, Math.cos(a + .35) * 1.4]], M.blue);
    }
    cyl(M.copper, .7, .7, 4.6, 3.4, 10, 2.2, inner, 18);
    units[no] = { g, shell, ringM, inner, set(k) { shell.opacity = 1 - k * .86; ringM.opacity = 1 - k * .9; shell.depthWrite = ringM.depthWrite = k < .4; inner.visible = k > .05; wall.castShadow = cap.castShadow = k < .5; } };
    pick(g, { type: 'poi', id: no === 1 ? 'unit1' : 'unit2' });
    // 輔助廠房、汽機廠房
    b.box(M.facade, 13, 11, 7, x + 14.5, 0, 6); b.box(M.concrete, 13.6, .6, 7.6, x + 14.5, 11, 6);
    b.box(M.hall, 34, 13, 15, x, 0, -17); b.box(M.hallBlue, 34.4, 2.4, 15.4, x, 10.4, -17); b.box(M.concreteDark, 35, .6, 15.8, x, 13, -17);
    for (let i = 0; i < 5; i++) { b.cyl(M.steel, .9, .9, 1.4, x - 13 + i * 6.5, 13.6, -17, 14); b.cyl(M.steelDark, 1.3, .9, .5, x - 13 + i * 6.5, 15, -17, 14); }
    for (let i = 0; i < 4; i++) b.box(M.steelDark, 3.6, 4.4, .2, x - 12 + i * 8, .1, -24.6);
    b.pipe(M.steel, [[x - 3, 8, 0], [x - 3, 9.4, -4], [x - 3, 9.4, -9.6]], .55); b.pipe(M.steel, [[x + 3, 8, 0], [x + 3, 9.4, -4], [x + 3, 9.4, -9.6]], .55);
    // 主變壓器
    for (let i = 0; i < 3; i++) { const tx = x - 8 + i * 7; b.box(M.steelDark, 3.6, 3, 2.6, tx, .1, -29.5); b.box(M.steel, .5, 2.4, 3, tx - 2.2, .4, -29.5); b.box(M.steel, .5, 2.4, 3, tx + 2.2, .4, -29.5); for (const o of [-1, 0, 1]) b.cyl(M.copper, .12, .2, 1.6, tx + o, 3.1, -29.5, 8); }
  });
  // 1 號機燃料廠房（外觀）
  b.box(M.concrete, 15, 12, 11, -26, 0, 24.5); b.box(M.band, 15.2, .8, 11.2, -26, 9.6, 24.5); b.box(M.concreteDark, 15.6, .5, 11.6, -26, 12, 24.5);

  // ── 開關場與輸電 ──
  b.box(M.brick, 78, .14, 15, 14, .12, -50);
  for (let i = 0; i < 7; i++) { const x = -20 + i * 11; for (const z of [-54, -46]) { b.box(M.steel, .35, 9, .35, x, .1, z); b.box(M.steel, .35, 9, .35, x + 6, .1, z); b.box(M.steel, 6.4, .35, .35, x + 3, 8.8, z); for (const o of [1, 3, 5]) b.cyl(M.copper, .13, .13, 1.6, x + o, 7.2, z, 6); } }
  const spark = []; for (let i = 0; i < 7; i++) { const l = mesh(new T.SphereGeometry(.42, 10, 8), lamp('#6dff9c', 2.2), -17 + i * 11, 9.6, -54, root); l.castShadow = false; spark.push(l); }
  const pylons = [[2, -66], [22, -98], [44, -160], [50, -230], [42, -310]], wires = new T.Group();
  const py = new Batch(wires);
  pylons.forEach(([x, z]) => {
    const y0 = ctx.h(x, z) - Y;
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) py.add(new T.CylinderGeometry(.13, .2, 25.4, 5), M.steel, x + a * 1.35, y0 + 12.4, z + c * 1.35, 0, -c * .092, a * .092);
    for (let k = 0; k < 5; k++) { const w = 4.4 - k * .82; py.box(M.steel, w, .16, .16, x, y0 + 3 + k * 4.4, z + w / 2); py.box(M.steel, w, .16, .16, x, y0 + 3 + k * 4.4, z - w / 2); py.box(M.steel, .16, .16, w, x + w / 2, y0 + 3 + k * 4.4, z); py.box(M.steel, .16, .16, w, x - w / 2, y0 + 3 + k * 4.4, z); }
    for (const k of [16, 19.5, 23]) py.box(M.steel, 10 - (k - 16) * .5, .3, .5, x, y0 + k, z);
  });
  py.flush(); const wm = new T.LineBasicMaterial({ color: '#46525a' });
  for (let i = 1; i < pylons.length; i++) for (const k of [16, 19.5, 23]) for (const s of [-1, 1]) {
    const [x1, z1] = pylons[i - 1], [x2, z2] = pylons[i], o = (5 - (k - 16) * .25) * s, pts = [];
    for (let j = 0; j <= 16; j++) { const t = j / 16; pts.push(new T.Vector3(x1 + (x2 - x1) * t + o, (ctx.h(x1, z1) - Y + k) * (1 - t) + (ctx.h(x2, z2) - Y + k) * t - Math.sin(t * Math.PI) * 4, z1 + (z2 - z1) * t)); }
    wires.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wm));
  }
  root.add(wires);

  // ── 進水口與排水口 ──
  b.box(M.concrete, 20, 5, 7, 62, -.4, 55); b.box(M.hallBlue, 20.4, 1, 7.4, 62, 4.6, 55); for (let i = 0; i < 4; i++) { b.box(M.steelDark, 3, 3, .3, 55 + i * 4.7, -1, 58.6); b.cyl(M.steelDark, .8, .8, 2, 55 + i * 4.7, 5.6, 55, 12); }
  const rocks = [], R = (x, z, s) => rocks.push([x, z, s]);
  for (let i = 0; i < 46; i++) { const t = i / 45; R(82 + Math.sin(t * 2.4) * 16, 66 + t * 44, 1.9); R(44 - Math.sin(t * 1.5) * 3 + t * 14, 78 + t * 34, 1.8); }
  for (let i = 0; i < 26; i++) { R(-34 - i * .1, 78 + i * .8, 1.3); R(-18 + i * .1, 78 + i * .8, 1.3); }
  const rg = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), M.rock, rocks.length * 2), o = new T.Object3D();
  rocks.forEach(([x, z, s], i) => { for (const k of [0, 1]) { o.position.set(x + Math.sin(i * 9 + k * 4) * 1.6, -2.2 + k * 1, z + Math.cos(i * 7 + k) * 1.6); o.scale.setScalar(s * (.8 + ((i * 37 + k * 11) % 10) * .05)); o.rotation.set(i, i * 2 + k, k); o.updateMatrix(); rg.setMatrixAt(i * 2 + k, o.matrix); } });
  rg.castShadow = rg.receiveShadow = true; root.add(rg);
  b.box(M.concrete, 1, 3.2, 34, -32, -2.4, 66); b.box(M.concrete, 1, 3.2, 34, -20, -2.4, 66); b.box(M.concrete, 13, 4.2, 2, -26, -2.4, 49.5);
  const chan = new T.MeshStandardMaterial({ color: '#2d9aa6', roughness: .15, metalness: .2, transparent: true, opacity: .88 }); const cw = box(chan, 11, .3, 33, -26, .2, 66, root);
  const outflow = new Flow(root, [[-26, .6, 51], [-27, .5, 60], [-25, .4, 72], [-26, -1.8, 86], [-29, -2.2, 104], [-24, -2.3, 122]], { n: 40, color: '#e9fbff', r: .32, speed: .07, glow: .3 });
  const inflow = new Flow(root, [[72, -2.2, 116], [66, -2.2, 96], [60, -2.2, 78], [58, -2, 61]], { n: 26, color: '#7fe3ff', r: .3, speed: .06, glow: .5 });

  // ── 其他：行政、氣渦輪、水槽、生水池光電、車棚光電 ──
  b.box(M.facade, 18, 11, 10, 72, 0, -24); b.box(M.concrete, 18.6, .6, 10.6, 72, 11, -24); b.box(M.facade, 9, 6, 8, 58, 0, -24);
  b.box(M.hall, 14, 6, 8, 56, 0, 10); b.cyl(M.steelDark, .7, .8, 12, 51, 0, 17, 12); b.cyl(M.steelDark, .7, .8, 12, 56, 0, 17, 12); // 緊急柴油／氣渦輪
  for (const [x, z] of [[68, 8], [68, 18]]) { b.cyl(M.white, 3.6, 3.6, 6, x, 0, z, 28); b.cyl(M.steel, .5, 3.7, 1, x, 6, z, 28); }
  b.box(M.concrete, 26, 1.4, 1, 72, 0, 25); b.box(M.concrete, 26, 1.4, 1, 72, 0, 41); b.box(M.concrete, 1, 1.4, 16, 59.5, 0, 33); b.box(M.concrete, 1, 1.4, 16, 84.5, 0, 33);
  box(chan, 25, .2, 15.6, 72, 1, 33, root); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) b.box(M.solar, 5, .12, 5.4, 63 + i * 6, 1.5, 29.6 + j * 6.8, 0, .16);
  for (let i = 0; i < 3; i++) { b.box(M.solar, 22, .16, 5, 71, 4, -44 - i * 7, 0, .13); for (let k = 0; k < 4; k++) b.box(M.steel, .25, 4, .25, 62 + k * 6, 0, -44 - i * 7); for (let k = 0; k < 6; k++) b.box([M.white, M.blue, M.red, M.steelDark][(k + i) % 4], 1.7, 1.2, 3.4, 62.5 + k * 3.3, .3, -44 - i * 7); }
  b.box(M.concrete, 8, 4, 5, -20, 0, -58); b.box(M.yellow, 9, .3, .3, -8, 1.4, -60); const s1 = sign('台灣電力公司　第三核能發電廠', { w: 20, h: 3.2, sub: '馬鞍山　教學示意模型', post: 1 }); s1.position.set(6, 0, -62); s1.rotation.y = Math.PI; root.add(s1);

  // ── 主控制室剖面 ──
  const cr = new T.Group(); cr.position.set(1.5, 0, 32); root.add(cr); const c = new Batch(cr);
  c.box(M.concreteDark, 20, .8, 13, 0, 0, 0); c.box(M.concrete, 20, 8.4, .6, 0, .8, -6.2); c.box(M.concrete, .6, 8.4, 13, -9.7, .8, 0); c.box(M.concrete, .6, 8.4, 13, 9.7, .8, 0); c.box(M.concrete, 20, .5, 4, 0, 9, -4.5); c.box(M.steelDark, 20, .3, .3, 0, 9, 6.2);
  const wallScr = canvasTex(1024, 320, () => { }), scr = new T.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: wallScr, emissiveIntensity: 1.05 });
  box(M.black, 18, 5.6, .3, 0, 5.4, -5.8, cr); const ws = mesh(new T.PlaneGeometry(17.4, 5.2), scr, 0, 5.4, -5.62, cr); ws.castShadow = false;
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .27, x = Math.sin(a) * 9.6, z = -5.6 + (1 - Math.cos(a)) * 9 + 2.5; c.box(M.steel, 2.5, 1.5, 1.4, x, .8, z, -a); c.box(M.black, 2.4, .12, 1.3, x, 2.3, z, -a, .25); }
  const btn = new T.InstancedMesh(new T.BoxGeometry(.16, .08, .16), new T.MeshBasicMaterial({ color: '#fff' }), 84); { let k = 0; const cs = ['#49e08c', '#ffd34d', '#ff6a55', '#6cc7ff'].map(x => new T.Color(x)); for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) { const a = (i - 3) * .27, x = Math.sin(a) * 9.6 + (j % 6 - 2.5) * .34, z = -3.1 + (1 - Math.cos(a)) * 9 + (j > 5 ? .3 : -.12); o.position.set(x, 2.52, z); o.scale.setScalar(1); o.rotation.set(.25, -a, 0); o.updateMatrix(); btn.setMatrixAt(k, o.matrix); btn.setColorAt(k++, cs[(i * 5 + j * 3) % 7 === 0 ? 2 : (i + j) % 4 === 0 ? 1 : (j % 3 ? 0 : 3)]); } } cr.add(btn);
  c.box(M.wood, 4, .15, 1.6, 0, 2, 3); c.box(M.steelDark, 3.6, 1.2, .2, 0, .8, 3); c.flush();
  const crl = new T.PointLight('#fff1d8', 60, 26, 1.8); crl.position.set(0, 8, 1); cr.add(crl);
  box(M.glass, 19, 8, .1, 0, 4.9, 6.3, cr); const s2 = sign('主控制室', { w: 9, h: 1.9, post: 0, bg: '#1d4f91' }); s2.position.set(0, 9.4, 6.3); cr.add(s2); pick(cr, { type: 'poi', id: 'control' });

  // ── 用過燃料池剖面 ──
  const fp = new T.Group(); fp.position.set(POOL.x, 0, POOL.z); root.add(fp); const f = new Batch(fp), { w, d, h } = POOL;
  f.box(M.concreteDark, w + 11, .6, d + 6, 3, 0, 0); f.box(M.concrete, w + 1.6, h, 1.2, 0, .6, -d / 2 - .6); f.box(M.concrete, 1.2, h, d + 1.2, -w / 2 - .6, .6, -.0); f.box(M.concrete, 1.2, h, d + 1.2, w / 2 + .6, .6, 0); f.box(M.concrete, w + 2.4, 1, 1, 0, .6, d / 2 + .3);
  f.box(M.concrete, 27, 17, .6, 3, .6, -d / 2 - 2.8); f.box(M.concrete, .6, 17, d + 4, -10.2, .6, -1); f.box(M.concreteDark, 28, .5, 5, 3, 17.6, -d / 2 - .6);
  f.box(M.steelDark, w + 2.4, .2, 1.8, 0, h + .5, -d / 2 - 1.6); f.box(M.yellow, w + 2.4, .1, .1, 0, h + 1.8, -d / 2 - .5); for (let i = 0; i < 8; i++) f.box(M.yellow, .1, 1.2, .1, -8 + i * 2.3, h + .6, -d / 2 - .5);
  f.box(M.steelDark, 3, .2, d + 3, w / 2 + 2.6, h + .5, 0); f.box(M.steelDark, .3, h, .3, w / 2 + 3.8, .5, 3.6); f.box(M.steel, w + 6, .4, .4, 1, 14.4, -5.6); f.box(M.steel, w + 6, .4, .4, 1, 14.4, 3.6);
  // 燃料格架
  const nR = 14 * 7, rack = new T.InstancedMesh(new T.BoxGeometry(.84, 2.8, .84), new T.MeshStandardMaterial({ color: '#7d8f98', metalness: .6, roughness: .4 }), nR), top = new T.InstancedMesh(new T.BoxGeometry(.5, .28, .5), new T.MeshStandardMaterial({ color: '#d7b36a', metalness: .7, roughness: .3, emissive: '#1b5aa8', emissiveIntensity: .5 }), nR);
  let filled = 0; for (let i = 0; i < nR; i++) { const x = -7.4 + (i % 14) * 1.14, z = -3.3 + Math.floor(i / 14) * 1.1; o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.position.set(x, 2.3, z); o.updateMatrix(); rack.setMatrixAt(i, o.matrix); if ((i * 31) % 100 < 88) { o.position.y = 3.8; o.updateMatrix(); top.setMatrixAt(filled++, o.matrix); } } top.count = filled; fp.add(rack, top);
  const waterM = new T.MeshPhysicalMaterial({ color: '#1f8fe0', roughness: .05, transparent: true, opacity: .42, emissive: '#0b56b0', emissiveIntensity: .42, depthWrite: false });
  const water = mesh(new T.BoxGeometry(w - .05, 1, d - .05).translate(0, .5, 0), waterM, 0, .9, 0, fp); water.castShadow = false; water.renderOrder = 2;
  const surf = mesh(new T.PlaneGeometry(w - .1, d - .1, 24, 12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#7fd4ff', roughness: .08, metalness: .2, transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }), 0, 8, 0, fp); surf.castShadow = false; surf.renderOrder = 3;
  box(M.glass, w, h - 1, .12, 0, h / 2 + .9, d / 2 + .1, fp); const pl = new T.PointLight('#4db4ff', 90, 22, 1.7); pl.position.set(0, 4.8, 1); fp.add(pl);
  const pl2 = new T.PointLight('#fff0d0', 40, 24, 1.8); pl2.position.set(3, 14, 0); fp.add(pl2);
  // 水位標尺
  for (let i = 0; i <= 6; i++) f.box(i === 5 ? M.green : i <= 2 ? M.red : M.white, i % 2 ? .5 : .9, .12, .08, -w / 2 + .5, 1.6 + i * 1.1, d / 2 + .22);
  // 吊車橋
  const crane = new T.Group(); fp.add(crane); box(M.yellow, .7, .8, d + 1.6, 0, 14.9, -1, crane); box(M.yellow, 1.6, 1, 1.6, 0, 15.6, -1, crane); cyl(M.steelDark, .06, .06, 4, 0, 12.6, -1, crane, 6); box(M.orange, .7, .6, .7, 0, 10.5, -1, crane);
  upd.push((dt, t) => { crane.position.x = Math.sin(t * .13) * 6; });
  // 冷卻循環：池水 → 泵 → 熱交換器 → 回池
  const px = w / 2; f.cyl(M.steelDark, 1.1, 1.1, 5, px + 4.6, .6, 1.4, 22); f.add(new T.SphereGeometry(1.1, 20, 8, 0, 6.283, 0, 1.571), M.steelDark, px + 4.6, 5.6, 1.4); f.box(M.blue, 1.6, 1.2, 1.2, px + 3, .6, 4); f.add(new T.CylinderGeometry(.55, .55, 1.4, 16), M.steel, px + 4.4, 1.3, 4, 0, 0, Math.PI / 2);
  const hot = [[px - 1, 6.6, 2.6], [px + 1.4, 6.8, 2.6], [px + 2, 4, 3.8], [px + 2.4, 1.6, 4], [px + 4.8, 1.4, 4], [px + 4.6, 2, 2]], cold = [[px + 4.6, 5.4, .8], [px + 4.4, 6.6, -1], [px + 1.6, 6.6, -2.6], [px - 1, 6, -2.6], [px - 1.2, 2.2, -2.6]];
  const ht = M.glass.clone(); ht.color.set('#ffb39a'); ht.opacity = .3; const ct = M.glass.clone(); ct.color.set('#8fd8ff'); ct.opacity = .3; f.add(new T.TubeGeometry(curve(hot), 50, .36, 10), ht); f.add(new T.TubeGeometry(curve(cold), 50, .36, 10), ct);
  const flowH = new Flow(fp, hot, { n: 18, color: '#ff8a5c', r: .2, speed: .14 }), flowC = new Flow(fp, cold, { n: 18, color: '#58c6ff', r: .2, speed: .14 });
  const flowIn = new Flow(fp, [[-13.6, 2.4, 13.4], [-12, 9.4, 8], [-8, 12.2, 3], [-4.6, 7.6, 0]], { n: 34, color: '#c9f1ff', r: .2, speed: .6, glow: .5 }); flowIn.on = 0;
  f.flush(); const s3 = sign('用過燃料池剖面', { w: 13, h: 2, post: 0, bg: '#1d4f91' }); s3.position.set(3, 18.2, 2); fp.add(s3);
  // 場內顯示器
  const poolTex = canvasTex(512, 288, () => { }), pm = new T.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: poolTex, emissiveIntensity: 1.1 }); box(M.black, 7, 4.1, .3, 11.9, 12.6, -6.2, fp); const ps = mesh(new T.PlaneGeometry(6.6, 3.7), pm, 11.9, 12.6, -6.03, fp); ps.castShadow = false; pick(fp, { type: 'poi', id: 'pool' });

  // ── 乾式貯存概念區（室內，屋頂剖開）──
  const ds = new T.Group(); ds.position.set(-38, 0, -4); root.add(ds); const k = new Batch(ds);
  k.box(M.concreteDark, 21, .6, 24, 0, 0, 0); k.box(M.concrete, 21, 10, .8, 0, .6, -11.6); k.box(M.concrete, .8, 10, 24, -10.1, .6, 0); for (let i = 0; i < 4; i++) { k.box(M.concrete, .8, 10, 1.4, 10.1, .6, -9 + i * 6.6); k.box(M.steel, 21, .4, .4, 0, 10.4, -9 + i * 6.6); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { if (i === 2 && j === 3) continue; const x = -6.4 + i * 6, z = -8 + j * 5.4; k.cyl(M.concrete, 2, 2, 6.4, x, .6, z, 28); k.cyl(M.concreteDark, 2.15, 2.15, .6, x, 7, z, 28); for (const a of [0, 1.57, 3.14, 4.71]) { k.box(M.black, .8, .5, .2, x + Math.sin(a) * 2, 1, z + Math.cos(a) * 2, a); k.box(M.black, .8, .4, .2, x + Math.sin(a) * 2, 6.2, z + Math.cos(a) * 2, a); } }
  // 剖開的護箱：混凝土外層 → 密封鋼筒 → 燃料束
  const cx = 5.6, cz = 8.2, half = (m, r, hh, y) => { const mm = m.clone(); mm.side = T.DoubleSide; return mesh(new T.CylinderGeometry(r, r, hh, 30, 1, true, Math.PI * .3, Math.PI * 1.25), mm, cx, y, cz, ds); };
  half(M.concrete, 2.1, 6.4, 3.8); half(M.concrete, 1.65, 6.4, 3.8); half(M.steel, 1.35, 5.6, 3.8); k.cyl(M.concreteDark, 2.1, 2.1, .3, cx, .6, cz, 30);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) k.box(M.copper, .5, 4.6, .5, cx + i * .66, 1.2, cz + j * .66);
  k.flush(); const air = new Flow(ds, [[cx + 3.6, 1, cz + 1], [cx + 1.7, 1.2, cz + .8], [cx + 1.5, 4, cz + .8], [cx + 1.7, 7, cz + .8], [cx + 1, 10.5, cz + 1.6]], { n: 16, color: '#ffc36b', r: .16, speed: .18, glow: .9 });
  const s4 = sign('乾式貯存概念區', { w: 13, h: 2, post: 0, bg: '#1d4f91', sub: '' }); s4.position.set(0, 10.8, -11); ds.add(s4); pick(ds, { type: 'poi', id: 'dry' });

  // ── 風機（沿岸示意）──
  const turbines = [[-47, 60, 26], [84, 48, 26], [92, 26, 26]].map(([x, z, H]) => { const t = makeTurbine(H); t.position.set(x, ctx.h(x, z) - Y, z); t.rotation.y = .5; root.add(t); pick(t, { type: 'poi', id: 'wind' }); return t; });
  upd.push((dt) => turbines.forEach((t, i) => { t.userData.rotor.rotation.z += dt * (1.1 + i * .12) * ctx.wind.speed / 7; }));

  // 圍籬與海堤
  for (let i = 0; i < 68; i++) b.box(M.steelDark, .12, 2, .12, -50 + i * 2.1, 0, -62.5); b.box(M.steel, 140, .08, .05, 20, 1.9, -62.5); b.box(M.steel, 140, .08, .05, 20, 1.1, -62.5);
  b.box(M.concrete, 60, 2.6, 1.4, 14, -.6, 57.5); b.flush();
  for (const [x, z] of [[-48, 40], [-10, 42], [14, 49], [42, -40], [-10, -32], [50, 42]]) { cyl(M.steelDark, .12, .16, 9, x, 4.5, z, root, 6); const l = mesh(new T.SphereGeometry(.5, 8, 6), lamp('#fff0c8', .2), x, 9.1, z, root); l.castShadow = false; nightMats.push([l.material, 4, .2]); }

  upd.push((dt) => { outflow.update(dt); inflow.update(dt); flowH.update(dt); flowC.update(dt); flowIn.update(dt); air.update(dt); });
  const sp = surf.geometry.attributes.position;
  upd.push((dt, t) => { if (!ctx.near(POOL.x, POOL.z, 160)) return; for (let i = 0; i < sp.count; i++) sp.setY(i, Math.sin(sp.getX(i) * 1.3 + t * 1.6) * .04 + Math.sin(sp.getZ(i) * 2 - t * 2) * .035); sp.needsUpdate = true; });

  return {
    root, units, upd, wallScr, poolTex, spark, flowH, flowC, flowIn, outflow,
    setPool(level) { const y = 3 + level * .6; water.scale.y = Math.max(.05, y); surf.position.y = .9 + y; pl.intensity = 30 + level * 9; },
    setGrid(on) { spark.forEach(s => { s.material.emissive.set(on ? '#6dff9c' : '#ff3b2f'); s.material.color.set(on ? '#6dff9c' : '#5a1b16'); s.material.emissiveIntensity = on ? 2.2 : .7; }); }
  };
}

export function makeTurbine(H = 26) {
  const g = new T.Group(); cyl(M.white, .38, .85, H, 0, H / 2, 0, g, 18); box(M.white, 1.5, 1.4, 3.6, 0, H + .3, .1, g);
  const r = new T.Group(); r.position.set(0, H + .3, 2.2); g.add(r); const hub = mesh(new T.SphereGeometry(.8, 14, 10), M.white, 0, 0, 0, r); hub.scale.z = 1.2;
  const s = new T.Shape(); s.moveTo(-.3, 0); s.quadraticCurveTo(-1, 2.4, -.2, H * .46); s.lineTo(.1, H * .46); s.quadraticCurveTo(.55, 3, .35, 0); s.closePath();
  const bg = new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }); for (let i = 0; i < 3; i++) { const p = new T.Group(); p.rotation.z = i * 2.0944; const bl = mesh(bg, M.white, 0, .3, 0, p); bl.rotation.y = .22; r.add(p); }
  g.userData.rotor = r; return g;
}

/** 場內顯示器內容，每 0.5 秒更新 */
export function drawPoolScreen(tex, s) {
  const { g, c } = tex.userData, W = c.width, H = c.height, F = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
  g.fillStyle = '#07202b'; g.fillRect(0, 0, W, H); g.fillStyle = s.color; g.fillRect(0, 0, W, 46); g.fillStyle = '#fff'; g.font = `700 26px ${F}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('用過燃料池　' + s.status, 16, 24);
  g.fillStyle = '#9fc7d6'; g.font = `20px ${F}`; g.fillText('燃料頂部以上水深', 24, 82); g.fillText('池水溫度', 290, 82);
  g.fillStyle = '#fff'; g.font = `700 60px ${F}`; g.fillText(s.level.toFixed(2), 24, 136); g.fillText(s.temp.toFixed(1), 290, 136); g.font = `24px ${F}`; g.fillText('m', 168, 146); g.fillText('°C', 434, 146);
  g.fillStyle = '#9fc7d6'; g.font = `20px ${F}`; g.fillText('冷卻循環', 24, 200); g.fillText('緊急補水', 290, 200); g.font = `700 32px ${F}`; g.fillStyle = s.cooling ? '#5fe3a1' : '#ff8674'; g.fillText(s.cooling ? '運轉' : '停止', 24, 238); g.fillStyle = s.makeup ? '#6ed0ff' : '#7f9aa5'; g.fillText(s.makeup ? '注水中' : '待命', 290, 238); tex.needsUpdate = true;
}
export function drawWallScreen(tex, s, t) {
  const { g, c } = tex.userData, W = c.width, H = c.height, F = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif'; g.fillStyle = '#061a22'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'left';
  const cell = (x, t1, t2, ok) => { g.fillStyle = '#0d303d'; g.fillRect(x, 14, 240, 92); g.fillStyle = '#9cc3cf'; g.font = `20px ${F}`; g.fillText(t1, x + 14, 38); g.fillStyle = ok ? '#63e6a5' : '#ff7a66'; g.font = `700 34px ${F}`; g.fillText(t2, x + 14, 78); };
  cell(14, '1 號機', '爐心已淨空', true); cell(266, '2 號機', '爐心已淨空', true); cell(518, '廠外電源', s.grid ? '正常' : '喪失', s.grid); cell(770, '用過燃料池', s.level.toFixed(2) + ' m', s.level > 6);
  g.strokeStyle = '#17495a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14, 130 + i * 42); g.lineTo(W - 14, 130 + i * 42); g.stroke(); } g.lineWidth = 3;
  const plot = (h, a, b, col) => { g.strokeStyle = col; g.beginPath(); h.forEach((v, i) => { const x = 20 + i / 119 * (W - 40), y = 300 - (v - a) / (b - a) * 160; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }; plot(s.hLevel, 0, 8, '#5cc8ff'); plot(s.hTemp, 20, 105, '#ffb15c');
  g.font = `20px ${F}`; g.fillStyle = '#5cc8ff'; g.fillText('水深趨勢', 24, 124); g.fillStyle = '#ffb15c'; g.fillText('水溫趨勢', 130, 124); tex.needsUpdate = true;
}
