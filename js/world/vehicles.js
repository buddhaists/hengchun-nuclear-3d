// 車輛、直升機、無人機、船舶與火車。模型車頭一律朝 +z。
import * as T from '../../vendor/three.bundle.js';
import { M, Batch, box, cyl, mesh, lamp, curve } from './kit.js';
import { height } from './geo.js';

const wheels = (g, xs, zs, r = .55) => { const out = []; for (const z of zs) for (const x of [-xs, xs]) { const w = mesh(new T.CylinderGeometry(r, r, .42, 16).rotateZ(Math.PI / 2), M.tire, x, r, z, g); mesh(new T.CylinderGeometry(r * .5, r * .5, .46, 10).rotateZ(Math.PI / 2), M.steel, 0, 0, 0, w); out.push(w); } g.userData.wheels = out; };
const strobe = (g, x, y, z, c) => { const l = mesh(new T.BoxGeometry(.5, .28, .4), lamp(c, 2), x, y, z, g); l.castShadow = false; (g.userData.strobes ||= []).push(l); };
const glassy = M.glassDark;

function truck(cab, len = 7) { const g = new T.Group(), b = new Batch(g); b.box(M.steelDark, 2, .35, len, 0, .7, 0); b.box(cab, 2.4, 2.2, 1.9, 0, .8, len / 2 - .8); b.box(glassy, 2.44, .85, 1.2, 0, 1.9, len / 2 - .4); b.box(M.white, .5, .25, .1, -.8, 1.05, len / 2 + .16); b.box(M.white, .5, .25, .1, .8, 1.05, len / 2 + .16); wheels(g, 1.05, [len / 2 - 1, -len / 2 + 1, -len / 2 + 2.2]); return [g, b]; }

export const build = {
  water() { const [g, b] = truck(M.red); b.add(new T.CylinderGeometry(1.15, 1.15, 4.6, 24).rotateX(Math.PI / 2), M.red, 0, 2.25, -1.1); b.box(M.white, 2.42, .35, 1.92, 0, 1.35, 2.7); b.box(M.steel, 2.2, .8, .9, 0, 1, -3.6); b.cyl(M.steel, .25, .25, .5, 0, 3.2, -1, 12); b.flush(); strobe(g, -.6, 3.15, 2.7, '#ff3b30'); strobe(g, .6, 3.15, 2.7, '#ff3b30'); return g; },
  gen() { const [g, b] = truck(M.yellow); b.box(M.white, 2.4, 2.5, 4.6, 0, .95, -1.1); for (let i = 0; i < 5; i++) b.box(M.steelDark, 2.44, .12, 1.4, 0, 1.4 + i * .32, -2.2); b.cyl(M.black, .16, .16, 1, .7, 3.4, -.2, 10); b.box(M.orange, 2.43, .3, 4.62, 0, 1.1, -1.1); b.flush(); strobe(g, 0, 3.15, 2.7, '#ffb000'); return g; },
  cbrn() { const g = new T.Group(), b = new Batch(g); b.box(M.olive, 2.6, 1.5, 6, 0, .9, 0); b.box(M.olive, 2.2, .9, 4.2, 0, 2.4, -.5); b.box(glassy, 1.9, .5, .1, 0, 2.5, 1.65, 0, -.4); b.box(M.oliveDark, 2.64, .3, 6.04, 0, 1.4, 0); b.cyl(M.steelDark, .5, .5, .5, 0, 3.3, -1, 16); b.cyl(M.white, .28, .28, .5, -.7, 3.3, .6, 12); b.cyl(M.steelDark, .04, .04, 3, .9, 3.3, -2, 6); b.box(M.yellow, .7, .7, .06, 0, 1.2, -3.05); b.flush(); wheels(g, 1.2, [2, 0, -2], .68); strobe(g, .7, 3.4, .8, '#ffb000'); return g; },
  bus(c = M.blue) { const g = new T.Group(), b = new Batch(g); b.box(M.white, 2.6, 2.5, 9, 0, .7, 0); b.box(glassy, 2.64, .95, 7.6, 0, 1.75, -.3); b.box(glassy, 2.3, 1.3, .1, 0, 1.6, 4.48); b.box(c, 2.65, .5, 9.04, 0, .95, 0); b.box(M.steel, 1.6, .3, 3, 0, 3.2, -1.4); b.box(M.yellow, 2, .3, .06, 0, 2.95, 4.53); b.flush(); wheels(g, 1.12, [2.9, -2.9], .58); return g; },
  car(c = M.white) { const g = new T.Group(), b = new Batch(g); b.box(c, 1.9, .75, 4.2, 0, .45, 0); b.box(glassy, 1.65, .65, 2.2, 0, 1.2, -.2); b.box(c, 1.6, .08, 1.8, 0, 1.84, -.25); b.flush(); wheels(g, .85, [1.3, -1.3], .4); return g; },
  speaker() { const g = build.car(M.white), b = new Batch(g); b.box(M.blue, 1.95, .25, 4.25, 0, .7, 0); b.add(new T.CylinderGeometry(.5, .12, .8, 14).rotateX(Math.PI / 2), M.steel, -.4, 2.25, .2); b.add(new T.CylinderGeometry(.5, .12, .8, 14).rotateX(-Math.PI / 2), M.steel, .4, 2.25, -.5); b.flush(); strobe(g, 0, 2.05, -.1, '#2e7bff'); return g; },
  heli() {
    const g = new T.Group(), b = new Batch(g), body = new T.SphereGeometry(1, 22, 14); body.scale(1.25, 1.15, 3.6); b.add(body, M.oliveDark, 0, 1.9, .4); const nose = new T.SphereGeometry(.9, 16, 10); nose.scale(1.05, .72, 1.2); b.add(nose, glassy, 0, 2.15, 3); b.box(M.oliveDark, 1.5, .8, 3, 0, 2.7, .2); b.box(glassy, 2.4, .7, 1.4, 0, 1.75, .9);
    b.add(new T.CylinderGeometry(.55, .2, 5.4, 12).rotateX(Math.PI / 2), M.oliveDark, 0, 2.3, -5); b.box(M.oliveDark, .2, 2.2, 1, 0, 2.3, -7.6, 0, -.3); b.box(M.oliveDark, 3, .12, .8, 0, 2.2, -7.4); b.cyl(M.steelDark, .14, .14, .8, 0, 3.4, .2, 10); wheels(g, 1.15, [1.4], .35); b.flush();
    const rotor = new T.Group(); rotor.position.set(0, 4.2, .2); g.add(rotor); for (let i = 0; i < 4; i++) { const p = new T.Group(); p.rotation.y = i * Math.PI / 2; box(M.black, .32, .06, 6.6, 0, 0, 3.4, p); rotor.add(p); }
    const disc = mesh(new T.CircleGeometry(6.7, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#222', transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide }), 0, 4.2, .2, g); disc.castShadow = false;
    const tail = new T.Group(); tail.position.set(.25, 4.2, -7.9); g.add(tail); for (let i = 0; i < 4; i++) { const p = new T.Group(); p.rotation.x = i * Math.PI / 2; box(M.black, .05, 1.4, .18, 0, .7, 0, p); tail.add(p); }
    const sling = new T.Group(); g.add(sling); cyl(M.black, .03, .03, 6, 0, -2.2, .2, sling, 5); box(M.wood, 1.8, 1.4, 1.8, 0, -5.8, .2, sling); box(M.white, 1.84, .3, 1.84, 0, -5.6, .2, sling); g.userData.sling = sling;
    g.userData.spin = dt => { rotor.rotation.y += dt * 24; tail.rotation.x += dt * 30; }; strobe(g, 0, .75, .4, '#ff3b30'); return g;
  },
  drone() {
    const g = new T.Group(); mesh(new T.SphereGeometry(.55, 16, 10), M.white, 0, 0, 0, g).scale.y = .55; const r = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const a = box(M.steelDark, .12, .1, 1.5, x * .5, .05, z * .5, g); a.rotation.y = Math.atan2(x, z); const p = box(M.black, 1.3, .03, .12, x, .22, z, g); r.push(p); cyl(M.steelDark, .09, .09, .3, x, .1, z, g, 8); }
    cyl(M.yellow, .2, .2, .6, 0, -.5, 0, g, 12); g.userData.spin = dt => r.forEach((p, i) => p.rotation.y += dt * (i % 2 ? 38 : -38)); strobe(g, 0, .38, 0, '#48ff9b');
    const beam = mesh(new T.ConeGeometry(3.4, 9, 28, 1, true), new T.MeshBasicMaterial({ color: '#ffe066', transparent: true, opacity: .17, depthWrite: false, side: T.DoubleSide }), 0, -5.2, 0, g); beam.castShadow = false; g.scale.setScalar(1.3); return g;
  },
  boat(c = M.white, big) { const g = new T.Group(), s = new T.Shape(); s.moveTo(-1.2, -3.4); s.lineTo(1.2, -3.4); s.lineTo(1.3, 1); s.quadraticCurveTo(1.1, 3, 0, 4.4); s.quadraticCurveTo(-1.1, 3, -1.3, 1); s.closePath(); const h = new T.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: false }); h.rotateX(Math.PI / 2); mesh(h, c, 0, 1.2, 0, g); box(M.blue, 2.62, .24, 4.3, 0, .95, -1.2, g); box(M.white, 1.7, 1.5, 2, 0, 2, -.8, g); box(glassy, 1.74, .55, 1.5, 0, 2.25, -.4, g); cyl(M.steelDark, .05, .05, 2.6, 0, 3.8, -1, g, 6); if (big) { g.scale.setScalar(1.7); strobe(g, 0, 3, -.8, '#2e7bff'); } return g; },
  jetski() { const g = new T.Group(); const h = mesh(new T.CapsuleGeometry(.5, 1.6, 6, 12).rotateX(Math.PI / 2), M.yellow, 0, .35, 0, g); h.scale.y = .7; box(M.black, .4, .3, 1, 0, .8, -.3, g); box(M.steelDark, .9, .08, .1, 0, 1.2, .5, g); return g; },
  train() { const g = new T.Group(); for (let i = 0; i < 3; i++) { const b = new Batch(g), z = -i * 11.4; b.box(M.white, 2.8, 2.6, 10.8, 0, .9, z); b.box(glassy, 2.84, .9, 9.6, 0, 2, z); b.box(M.orange, 2.85, .35, 10.84, 0, 1.3, z); b.box(M.steelDark, 2.4, .5, 9.6, 0, .4, z); b.box(M.steelDark, 2, .3, 7, 0, 3.5, z); b.flush(); } return g; }
};

/** 沿地形路徑移動；t 為 0..1 的弧長位置。 */
export class Mover {
  constructor(obj, pts, { speed = 8, y = null, loop = true, ping = false, lift = .5, closed = false, size = 1, start = 0, sea = false } = {}) { Object.assign(this, { obj, speed, y, loop, ping, lift, sea, t: start, dir: 1, active: true, wait: 0 }); obj.scale.multiplyScalar(size); this.path(pts, closed); }
  path(pts, closed = false) { this.c = curve(pts.map(p => p.length === 2 ? [p[0], 0, p[1]] : p), closed); this.c.arcLengthDivisions = 400; this.len = this.c.getLength(); }
  go(on = true, reset = false) { this.active = on; if (reset) this.t = 0; }
  update(dt, time) {
    if (this.active) { this.t += dt * this.speed / this.len * this.dir; if (this.t > 1) { if (this.ping) { this.t = 1; this.dir = -1; } else if (this.loop) this.t -= 1; else { this.t = 1; this.active = false; this.done?.(); } } if (this.t < 0) { this.t = 0; this.dir = 1; } }
    const p = P, q = Q; this.c.getPointAt(Math.min(this.t, 1), p); this.c.getTangentAt(Math.min(this.t, .9999), q);
    if (this.y === null) p.y = (this.sea ? Math.sin(time * 1.1 + p.x) * .22 - .15 : height(p.x, p.z) + this.lift);
    this.obj.position.copy(p); if (Math.abs(q.x) + Math.abs(q.z) > 1e-4) this.obj.rotation.y = Math.atan2(q.x * this.dir, q.z * this.dir); if (this.sea) this.obj.rotation.z = Math.sin(time * .9 + p.z) * .05;
    const u = this.obj.userData; u.spin?.(dt); if (this.active) u.wheels?.forEach(w => { w.rotation.x += dt * this.speed * 1.5; }); u.strobes?.forEach((s, i) => { s.material.emissiveIntensity = Math.sin(time * 9 + i * 3.1) > 0 ? 4 : .3; });
  }
}
const P = new T.Vector3(), Q = new T.Vector3();
