// 可互動人物：以簡單幾何組成，並具備待機、行走與揮手動畫
import * as T from '../../vendor/three.bundle.js';
import { M, box, cyl, mesh } from './kit.js';

const mat = {}; const C = (c, r = .8) => mat[c] ||= new T.MeshStandardMaterial({ color: c, roughness: r });
const G = { head: new T.SphereGeometry(.36, 18, 14), hair: new T.SphereGeometry(.39, 18, 12, 0, 6.283, 0, 1.75), torso: new T.CapsuleGeometry(.36, .62, 6, 14), limb: new T.CapsuleGeometry(.12, .62, 4, 10), leg: new T.CapsuleGeometry(.155, .72, 4, 10), foot: new T.BoxGeometry(.24, .16, .42), hand: new T.SphereGeometry(.13, 10, 8), eye: new T.SphereGeometry(.045, 8, 6), helm: new T.SphereGeometry(.44, 18, 12, 0, 6.283, 0, 1.6), brim: new T.CylinderGeometry(.54, .54, .05, 20) };

export function makePerson({ skin = '#d9a67e', hair = '#2a211d', top = '#3b6ea5', pants = '#3a4048', shoe = '#22262a', helmet, hat, vest, mask, hood, tank, long, item, bare, bag } = {}) {
  const p = new T.Group(), rig = new T.Group(); p.add(rig); const sk = C(skin, .7), tp = C(top), pt = C(pants);
  const torso = mesh(G.torso, tp, 0, 1.72, 0, rig); torso.scale.z = .72;
  if (vest) { const v = mesh(new T.CapsuleGeometry(.385, .42, 6, 14), C(vest), 0, 1.74, 0, rig); v.scale.z = .76; for (const y of [1.6, 1.92]) { const s = mesh(new T.CylinderGeometry(.4, .4, .07, 18), C('#e9f4d0', .3), 0, y, 0, rig); s.scale.z = .78; } }
  const head = new T.Group(); head.position.y = 2.62; rig.add(head); mesh(G.head, hood ? C(top) : sk, 0, 0, 0, head);
  if (hood) { const f = mesh(new T.SphereGeometry(.3, 14, 10), C('#1d2a2e', .15), 0, 0, .15, head); f.scale.set(1, .8, .8); cyl(C('#30383a'), .1, .12, .18, 0, -.2, .36, head, 10).rotation.x = 1.4; }
  else {
    for (const s of [-1, 1]) mesh(G.eye, M.black, s * .13, .03, .33, head).castShadow = false;
    const h = mesh(G.hair, C(hair), 0, .04, -.045, head); h.rotation.x = -.35; if (long) { const l = mesh(new T.CapsuleGeometry(.27, .4, 4, 10), C(hair), 0, -.28, -.2, head); l.scale.z = .5; }
    if (mask) { const k = mesh(new T.SphereGeometry(.22, 12, 8), C('#f3f6f7'), 0, -.13, .22, head); k.scale.z = .75; }
  }
  if (helmet) { mesh(G.helm, C(helmet, .35), 0, .1, 0, head); const b = mesh(G.brim, C(helmet, .35), 0, .12, .08, head); b.scale.z = 1.12; }
  if (hat) { cyl(C(hat), .7, .74, .05, 0, .24, 0, head, 22); cyl(C(hat), .3, .38, .3, 0, .4, 0, head, 18); }
  if (tank) for (const s of [-1, 1]) mesh(new T.CapsuleGeometry(.14, .6, 4, 10), C('#d9a720', .4), s * .16, 1.8, -.38, rig);
  if (bag) box(C(bag), .52, .72, .3, 0, 1.78, -.4, rig);
  const limb = (x, y, geo, m, end, em, ey) => { const g = new T.Group(); g.position.set(x, y, 0); mesh(geo, m, 0, -ey / 2, 0, g); mesh(end, em, 0, -ey - .02, end === G.foot ? .08 : 0, g); rig.add(g); return g; };
  const arm = s => limb(s * .47, 2.12, G.limb, bare ? sk : tp, G.hand, hood ? C('#22282a') : sk, .84), leg = s => limb(s * .19, 1.18, G.leg, pt, G.foot, C(shoe), 1.06);
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1); aL.rotation.z = -.12; aR.rotation.z = .12;
  if (item === 'tablet') { const t = box(C('#20313a', .3), .5, .05, .36, 0, -.9, .16, aL); t.rotation.x = .3; aL.rotation.x = -.9; }
  if (item === 'meter') { box(C('#f0b51d'), .3, .26, .5, 0, -.95, .14, aL); const w = cyl(C('#30383a'), .05, .05, 1, 0, -1.05, .55, aR, 8); w.rotation.x = 1.4; aR.rotation.x = -.7; }
  if (item === 'mega') { const c = cyl(C('#f4f4ef'), .28, .08, .5, 0, -.98, .1, aR, 14); c.rotation.x = -.1; aR.rotation.x = -1.9; }
  if (item === 'ring') { const r = mesh(new T.TorusGeometry(.62, .17, 10, 24), C('#f0644b', .4), 0, 1.35, 0, rig); r.rotation.x = 1.57; }
  if (item === 'flag') { cyl(M.wood, .03, .03, 1.6, 0, -.6, .1, aR, 6); box(C('#e2422e'), .8, .5, .03, .42, -.1, .1, aR); }
  if (item === 'box') { box(C('#c89a62'), .9, .6, .6, 0, 1.62, .58, rig); aL.rotation.x = aR.rotation.x = -1.05; }
  p.scale.setScalar(1.12);
  const base = [aL.rotation.x, aR.rotation.x]; let wave = 0, phase = Math.random() * 6;
  p.userData.wave = () => { wave = 2.6; };
  p.userData.anim = (dt, t, walk = 0) => {
    const s = t * (walk ? 8 * walk : 1.6) + phase; rig.position.y = walk ? Math.abs(Math.sin(s)) * .07 : Math.sin(s) * .018; torso.scale.y = 1 + (walk ? 0 : Math.sin(s) * .012);
    const k = walk ? .62 : 0; lL.rotation.x = Math.sin(s) * k; lR.rotation.x = -Math.sin(s) * k; aL.rotation.x = base[0] - Math.sin(s) * k * .7; aR.rotation.x = base[1] + Math.sin(s) * k * .7; head.rotation.y = walk ? 0 : Math.sin(t * .5 + phase) * .28;
    if (wave > 0) { wave -= dt; const w = Math.min(1, wave * 3, (2.6 - wave) * 4); aR.rotation.z = .12 + w * (2.45 + Math.sin(t * 11) * .28); aR.rotation.x = base[1] * (1 - w); rig.position.y += Math.max(0, Math.sin((2.6 - wave) * 7)) * .16 * w; head.rotation.y = 0; } else aR.rotation.z = .12;
  };
  return p;
}
