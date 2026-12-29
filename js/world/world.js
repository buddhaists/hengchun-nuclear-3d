// 場景總成：光照、相機、角色、載具、演練狀態與高亮
import * as T from '../../vendor/three.bundle.js';
import { height, coastDistance } from './geo.js';
import { nightMats, M, Flow, mesh, lamp } from './kit.js';
import { makeSky, makeOcean, makeTerrain, makeRoads, makeVegetation } from './terrain.js';
import { buildPlant, drawPoolScreen, drawWallScreen } from './plant.js';
import { buildRegion } from './region.js';
import { makePerson } from './people.js';
import { build, Mover } from './vehicles.js';
import { PEOPLE, POI } from '../content.js';
import { SRC } from '../sim.js';

const TIMES = {
  day: { sun: [.52, .62, .58], sunCol: '#fff3dc', i: 3.6, top: '#1f6fbe', hor: '#b4d9e8', fog: '#b9d8e2', hemi: .55, night: 0, exp: .92 },
  dusk: { sun: [-.82, .17, .5], sunCol: '#ffa55e', i: 2.9, top: '#3d5f98', hor: '#f3b98c', fog: '#dfb396', hemi: .8, night: .35, exp: .95 },
  night: { sun: [.4, .55, -.5], sunCol: '#a9c4f2', i: .75, top: '#0a1a38', hor: '#1d3a58', fog: '#152c44', hemi: .42, night: 1, exp: 1.05 }
};

export function createWorld(canvas, { lite }) {
  const gsap = window.gsap, V3 = T.Vector3;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !lite || devicePixelRatio < 2, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
  let ratio = Math.min(devicePixelRatio, lite ? 1.5 : 2); renderer.setPixelRatio(ratio);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(42, 1, 1, 4200); camera.position.set(-150, 210, 460);
  const controls = new T.OrbitControls(camera, canvas); Object.assign(controls, { enableDamping: true, dampingFactor: .07, minDistance: 7, maxDistance: 640, maxPolarAngle: 1.53, rotateSpeed: .55, zoomSpeed: .9, screenSpacePanning: false }); controls.target.set(0, 10, 0);
  controls.touches = { ONE: T.TOUCH.ROTATE, TWO: T.TOUCH.DOLLY_PAN };

  // ── 環境光照 ──
  const env = { top: { value: new T.Color() }, horizon: { value: new T.Color() }, fog: { value: new T.Color() }, sunDir: { value: new V3() }, sunCol: { value: new T.Color() }, time: { value: 0 }, night: { value: 0 }, surge: { value: 0 }, fogD: { value: .00062 } };
  scene.fog = new T.FogExp2('#fff', .00062); const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#dff0ff', '#8d8a62', 1); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .35; scene.add(sun, sun.target, hemi);
  const sky = makeSky(env), ocean = makeOcean(env), terrain = makeTerrain(); scene.add(sky, ocean, terrain, makeRoads(), makeVegetation(lite));
  const pm = new T.PMREMGenerator(renderer), skyScene = new T.Scene(); const sky2 = new T.Mesh(sky.geometry, sky.material); skyScene.add(sky2); let envRT;
  const bakeEnv = () => { const rt = pm.fromScene(skyScene, .02, 1, 3000); scene.environment = rt.texture; envRT?.dispose(); envRT = rt; };
  const cur = { x: 0, y: 1, z: 0, i: 3, hemi: 1, night: 0, exp: 1 };
  const applyTime = () => {
    env.sunDir.value.set(cur.x, cur.y, cur.z).normalize(); env.night.value = cur.night; sun.intensity = cur.i; sun.color.copy(env.sunCol.value); hemi.intensity = cur.hemi; scene.fog.color.copy(env.fog.value); renderer.toneMappingExposure = cur.exp; scene.environmentIntensity = .42 - cur.night * .26;
    for (const [m, k, base = 0] of nightMats) m.emissiveIntensity = base + (k - base) * cur.night;
  };
  function setTime(name, dur = 2.4) {
    const t = TIMES[name], o = { duration: dur, ease: 'sine.inOut' }, C = (u, c) => { const k = new T.Color(c); gsap.to(u.value, { r: k.r, g: k.g, b: k.b, ...o }); };
    C(env.top, t.top); C(env.horizon, t.hor); C(env.fog, t.fog); C(env.sunCol, t.sunCol);
    gsap.to(cur, { x: t.sun[0], y: t.sun[1], z: t.sun[2], i: t.i, hemi: t.hemi, night: t.night, exp: t.exp, ...o, onUpdate: applyTime, onComplete: () => { applyTime(); bakeEnv(); } });
  }

  // ── 點選 ──
  const picks = []; const pick = (obj, data) => { obj.userData.pick = data; picks.push(obj); };
  const ctx = { pick, h: height, wind: { speed: 7 }, near: (x, z, r) => (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2 < r * r };
  const plant = buildPlant(ctx), region = buildRegion(ctx); scene.add(plant.root, region.root);

  // ── 可互動人物 ──
  const people = PEOPLE.map(d => {
    const o = makePerson(d.look), y = d.at[1] > height(d.at[0], d.at[2]) + 1 || ['op1', 'op2'].includes(d.id) ? d.at[1] : height(d.at[0], d.at[2]) + .15;
    o.position.set(d.at[0], y, d.at[2]); o.rotation.y = d.face; scene.add(o); const hit = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 4, 8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.8; o.add(hit); pick(o, { type: 'person', id: d.id }); return { d, o, hit };
  });

  // ── 群眾：把人物烘焙成單一 Mesh ──
  const bake = look => { const p = makePerson(look); p.updateMatrixWorld(true); const gs = []; p.traverse(m => { if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([m.material.color.r, m.material.color.g, m.material.color.b], i * 3); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); g.setAttribute('color', new T.BufferAttribute(c, 3)); gs.push(g); }); return T.mergeGeometries(gs); };
  const crowdMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  const kinds = [{ top: '#e07a5f', pants: '#3d5a80', bare: 1 }, { top: '#f2cc8f', pants: '#5b8e7d', bare: 1, hat: '#efe3c0' }, { top: '#81b29a', pants: '#f4f1de', bare: 1, long: 1 }, { top: '#5a7fc0', pants: '#33383f', hair: '#5b3b26' }, { top: '#d99cb1', pants: '#4a4f66', long: 1, bag: '#3a6ea5' }].map(bake);
  const crowd = (n, from, to, wp) => Array.from({ length: n }, (_, i) => { const m = new T.Mesh(kinds[i % 5], crowdMat); m.castShadow = true; scene.add(m); const a = from(i), b = to(i); return { m, a, b, wp: wp?.(i), t: 0, on: false, d: i * .32, ph: i * 1.7, face: i * 2.3 }; });
  const tourists = crowd(24, i => { const x = 114 + (i % 12) * 7.8; return [x + Math.sin(i * 3) * 2, 27 + (i > 11 ? 8 : 2) + Math.cos(i * 5) * 2 + Math.max(0, x - 180) * .14]; }, i => [147 + (i % 6) * 1.6, 11 + Math.floor(i / 6) * 1.5]);
  const evac = crowd(12, i => [-90 + (i % 4) * 2, -84 - Math.floor(i / 4) * 2], i => [-98, -103.5 + (i % 2)], () => [-88, -104]);
  const arrive = crowd(12, i => [-97, -414 + i * 2.6], i => [-54 + (i % 4) * 2.2, -386 + Math.floor(i / 4) * 2.2], () => [-84, -380]);
  const stepCrowd = (list, dt, t, hideAtEnd) => list.forEach(p => {
    if (p.on) { if (p.d2 > 0) p.d2 -= dt; else p.t = Math.min(1, p.t + dt / 9); }
    const w = p.wp, k = p.t; let x, z; if (w) { const q = k < .5 ? k * 2 : k * 2 - 1, a = k < .5 ? p.a : w, b = k < .5 ? w : p.b; x = a[0] + (b[0] - a[0]) * q; z = a[1] + (b[1] - a[1]) * q; } else { x = p.a[0] + (p.b[0] - p.a[0]) * k; z = p.a[1] + (p.b[1] - p.a[1]) * k; }
    const mv = p.on && k > 0 && k < 1, y = height(x, z); if (mv) p.m.rotation.y = Math.atan2(x - (p.lx ?? x), z - (p.lz ?? z)) || p.m.rotation.y; else p.m.rotation.y = p.face + Math.sin(t * .3 + p.ph) * .3;
    p.lx = x; p.lz = z; p.m.position.set(x, Math.max(y, -.7) + .1 + (mv ? Math.abs(Math.sin(t * 8 + p.ph)) * .16 : 0), z); p.m.rotation.z = mv ? Math.sin(t * 8 + p.ph) * .06 : 0; p.m.visible = !(hideAtEnd && k >= 1) && (p.show ?? true);
  });
  const run = (list, on, show = true) => list.forEach(p => { p.on = on; p.show = show; if (!on) p.t = 0; else if (p.t === 0) p.d2 = p.d; });

  // ── 載具 ──
  const mv = {}, add = (k, o, pts, opt, info) => { scene.add(o); mv[k] = new Mover(o, pts, opt); if (info) pick(o, { type: 'vehicle', id: k, ...info }); return mv[k]; };
  const R26 = [[-72, -372], [-60, -300], [-22, -240], [-22, -190], [-50, -140], [-86, -100], [-62, -78], [-10, -72], [50, -74], [104, -44], [140, 6], [172, 14], [215, 22], [262, 42], [312, 96], [356, 160], [400, 218]];
  const lane = (pts, off) => pts.map(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [x - dz / l * off, z + dx / l * off]; });
  ['#c9d2d6', '#b8453a', '#2f6f9f', '#e8e4d8', '#4c5a52'].forEach((c, i) => { const m = new T.MeshStandardMaterial({ color: c, roughness: .4, metalness: .2 }), dir = i % 2; add('car' + i, build.car(m), dir ? lane([...R26].reverse(), 1.6) : lane(R26, 1.6), { speed: 13 + i, start: i / 5 }); });
  add('bus', build.bus(M.green), lane(R26, 1.6), { speed: 11, start: .34 }, { n: '台 26 線公車', t: '平時往返恆春、南灣與墾丁的公車。演練時，大眾運輸車輛可以依計畫徵調，投入疏散接駁。' });
  const inPlant = [[96, 47], [70, 47], [44, 47], [26, 46.6], [14, 46.4]];
  add('water', build.water(), inPlant, { speed: 13, loop: false }, { n: '移動式補水車', t: '可以直接把水注入燃料池。固定管線若在地震中損壞，移動式設備就是另一層備援。' }).go(false);
  add('gen', build.gen(), [[44, -33], [44, 10], [44, 38], [43.2, 43]], { speed: 11, loop: false }, { n: '移動式發電機車', t: '外電與固定柴油發電機都失效時，替冷卻泵、儀表與照明供電。' }).go(false);
  add('cbrn', build.cbrn(), [[-86, -98], [-118, -70], [-142, -20], [-140, 50], [-112, 90], [-94, 122]], { speed: 8, ping: true }, { n: '核生化偵檢車', t: '國軍 99 式核生化偵檢車會沿道路量測地面輻射，把數值與位置傳回監測中心，拼成輻射分布圖。' });
  add('speaker', build.speaker(), [[-124, 78], [-112, 92], [-96, 122]], { speed: 4.5, ping: true }, { n: '巡迴廣播車', t: '警報涵蓋不到、停電或手機沒訊號時，由車輛巡迴廣播，確保訊息送到每一戶。' });
  add('shuttle1', build.bus(M.blue), lane([[172, 14], [140, 6], [104, -44], [50, -74], [-10, -72], [-62, -78], [-86, -100], [-50, -140], [-22, -190], [-22, -240], [-60, -300], [-72, -372]], 1.6), { speed: 17, loop: false }, { n: '疏散接駁專車（南灣）', t: '載送沒有交通工具的遊客離開。車輛調度的關鍵，是平常就談好的徵調契約與司機名單。' }).go(false);
  add('shuttle2', build.bus(M.orange), lane([[-112, 92], [-140, 50], [-142, -20], [-118, -70], [-86, -100], [-50, -140], [-22, -190], [-22, -240], [-60, -300], [-72, -372]], 1.6), { speed: 14, loop: false }, { n: '無障礙疏散專車（大光）', t: '附輪椅升降設備，優先接送行動不便、聽障與視障民眾，並有專人陪同。' }).go(false);
  add('train', build.train(), [[-106, 3.6, -446], [-106, 3.6, -385]], { speed: 14, loop: false, y: 1 }, { n: '疏散列車', t: '演習以鐵路協助疏散，民眾在枋寮車站下車後轉乘接駁車。道路若因地震受損，鐵路就是重要的替代路線。' }); mv.train.t = 1; mv.train.go(false);
  add('heli', build.heli(), [[-30, 58, -190], [70, 66, -150], [120, 60, -10], [40, 62, 120], [-90, 58, 110], [-150, 62, -40]], { speed: 24, closed: true, y: 1 }, { n: '物資運補直升機', t: '道路中斷形成孤島時，黑鷹直升機把食物、飲水和藥品送進社區。恆春國小操場曾被規劃為起降處。' });
  add('drone', build.drone(), [[-60, 18, 60], [10, 21, 66], [70, 19, 64], [100, 18, 20], [40, 34, -20], [-50, 24, 0]], { speed: 10, closed: true, y: 1 }, { n: '輻射監測無人機', t: '搭載偵檢器，演習時在離地約 10 公尺的高度飛行量測，可進入人員不適合進入的區域，快速找出下風範圍。' });
  [[[-30, 210], [40, 250], [90, 210], [20, 232]], [[190, 120], [250, 180], [200, 230], [140, 170]], [[-150, 330], [40, 360], [260, 330], [60, 400]]].forEach((p, i) => add('boat' + i, build.boat([M.white, M.blue, M.white][i]), p, { speed: 4 + i, closed: true, sea: true }));
  add('coast', build.boat(M.white, 1), [[96, 150], [180, 140], [250, 190], [150, 230], [60, 260]], { speed: 8, closed: true, sea: true }, { n: '海巡艇', t: '在海上勸離船隻與水上活動，也協助採集海水樣品、量測海域輻射。' });
  add('jet', build.jetski(), [[130, 82], [160, 74], [190, 84], [165, 98]], { speed: 12, closed: true, sea: true });
  const genFlow = new Flow(scene, [[42, 5, 41], [40, 3.2, 38], [36, 3.4, 36.6], [34, 4, 36]], { n: 12, color: '#ffe15a', r: .18, speed: .7 }); genFlow.on = 0;

  // ── 高亮標記 ──
  const hiMat = new T.MeshBasicMaterial({ color: '#ffc20e', transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide }), beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { a: { value: 0 } }, vertexShader: 'varying float h;void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform float a;void main(){gl_FragColor=vec4(1.,.78,.12,a*pow(1.-h,2.)*.42);}' });
  const hi = new T.Group(); hi.visible = false; scene.add(hi); const ring = new T.Mesh(new T.RingGeometry(.94, 1, 72).rotateX(-Math.PI / 2), hiMat), ring2 = ring.clone(); const beam = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 60, 1, true).translate(0, .5, 0), beamMat); hi.add(ring, ring2, beam); ring2.material = hiMat.clone();
  function highlight(id) { const p = POI[id]; hi.visible = !!p; if (!p) return; const y = id === 'repository' ? 8 : Math.max(.6, height(p.x, p.z)) + .7; hi.position.set(p.x, y, p.z); hi.userData.r = p.r; beam.scale.set(p.r, Math.max(10, p.r * .7), p.r); gsap.fromTo(beamMat.uniforms.a, { value: 0 }, { value: 1, duration: 1.2 }); }

  // ── EPZ 圈與擴散色帶 ──
  const overlay = new T.Group(); overlay.visible = false; scene.add(overlay);
  const drape = (r, c) => { const pts = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2, x = SRC[0] + Math.sin(a) * r, z = SRC[1] + Math.cos(a) * r; pts.push(new V3(x, Math.max(0, height(x, z)) + 2.2, z)); } const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, .55, 5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .85 })); overlay.add(m); }; drape(172, '#e2422e'); drape(300, '#f2a01b');
  const NX = 54, NY = 28, pg = new T.PlaneGeometry(1, 1, NX - 1, NY - 1), pc = new T.BufferAttribute(new Float32Array(NX * NY * 4), 4); pg.setAttribute('color', pc); const plumeM = new T.Mesh(pg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); plumeM.frustumCulled = false; plumeM.renderOrder = 4; plumeM.visible = false; scene.add(plumeM);
  const dustN = 260, dust = new T.InstancedMesh(new T.SphereGeometry(.42, 6, 5), new T.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: .75 }), dustN), dO = new T.Object3D(), dS = Array.from({ length: dustN }, () => [Math.random(), (Math.random() + Math.random() + Math.random() - 1.5) * 1.3, Math.random()]); dust.visible = false; dust.frustumCulled = false; scene.add(dust);
  const c1 = new T.Color('#f7d154'), c2 = new T.Color('#c22a4b'), cc = new T.Color(); let plume = null;
  function drawPlume(p) {
    plume = p; ctx.wind.speed = p.speed; plumeM.visible = dust.visible = p.level > 0; if (!p.level) return; const [ax, az] = p.axis(), pos = pg.attributes.position;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const k = j * NX + i, s = 3 + Math.pow(i / (NX - 1), 1.3) * 330, sy = 5 + .16 * s, l = (j / (NY - 1) - .5) * 5.2 * sy, x = SRC[0] + ax * s - az * l, z = SRC[1] + az * s + ax * l; pos.setXYZ(k, x, Math.max(0, height(x, z)) + 3, z); const v = Math.min(1, Math.max(0, (Math.log10(p.added(x, z) + 1e-5) + 2.1) / 2.6)); cc.copy(c1).lerp(c2, v); pc.setXYZW(k, cc.r, cc.g, cc.b, Math.pow(v, .7) * .62 * (i > NX - 8 ? (NX - 1 - i) / 7 : 1)); }
    pos.needsUpdate = pc.needsUpdate = true;
  }

  // ── 演練狀態 ──
  const cam = { shake: 0 }; let drillStep = 0;
  function drill(n) {
    const prev = drillStep; drillStep = n; const S = env.surge; gsap.killTweensOf(S);
    if (n === 1 && prev !== 1) { gsap.fromTo(cam, { shake: 1 }, { shake: 0, duration: 4.5, ease: 'power2.in' }); gsap.to(S, { value: 1, duration: 4, delay: 3 }); gsap.to(S, { value: .25, duration: 6, delay: 9 }); } else gsap.to(S, { value: n >= 1 && n < 4 ? .25 : 0, duration: 3 });
    const active = n >= 1 && n < 7; plant.setGrid(!active || n >= 6);
    const go = (k, on, from) => { const m = mv[k]; if (on) { if (from) m.t = 0; m.go(true); } else { m.t = 0; m.go(false); } };
    if (n >= 3 && n < 7) { if (prev < 3 || prev === 7) { go('water', true, true); go('gen', true, true); } } else { go('water', false); go('gen', false); } genFlow.on = 0; plant.flowIn.on = 0;
    run(tourists.slice(0, 7), n >= 2 && n < 7); run(tourists.slice(7), n >= 4 && n < 7); if (n >= 5 && n < 7) tourists.forEach(p => { p.t = 1; });
    if (n >= 4 && n < 7) { if (prev < 4 || prev === 7) go('shuttle1', true, true); } else go('shuttle1', false);
    if (n >= 5 && n < 7) { if (prev < 5 || prev === 7) go('shuttle2', true, true); } else go('shuttle2', false);
    region.flood.visible = n >= 5 && n < 7; region.station.visible = n >= 5 || n === 0; run(evac, n >= 5 && n < 7, n >= 5 && n < 7); run(arrive, n >= 5 && n < 7, n >= 5 && n < 7);
    if (n === 5 && prev !== 5) { mv.train.t = 0; mv.train.go(true); } mv.heli.obj.userData.sling.visible = n >= 5 && n < 7; mv.jet.obj.visible = !(n >= 2 && n < 7);
    overlay.visible = overlay.userData.force || n >= 4 && n < 7;
  }
  region.station.visible = true; mv.heli.obj.userData.sling.visible = false; plant.setPool(7);

  // ── 相機 ──
  let flight = null; const drift = { on: false }; const tmp = new V3(), off = { x: 0, y: 0 };
  function fly([p, t], { dur, drift: d = false } = {}) {
    flight?.kill(); drift.on = false; const a = camera.position.clone(), ta = controls.target.clone(), tb = new V3(...t), b = new V3(...p), asp = camera.aspect;
    b.sub(tb).multiplyScalar(asp < 1.15 ? Math.min(1.75, Math.pow(1.15 / asp, .8)) : 1).add(tb); b.y = Math.max(b.y, Math.max(0, height(b.x, b.z)) + 3); const dist = a.distanceTo(b), o = { k: 0 }, lift = Math.min(70, dist * .13);
    dur ??= Math.min(5.5, 1.6 + dist / 130); if (matchMedia('(prefers-reduced-motion: reduce)').matches) dur = .01;
    controls.enabled = false; flight = gsap.to(o, { k: 1, duration: dur, ease: 'power2.inOut', onUpdate() { camera.position.lerpVectors(a, b, o.k); camera.position.y += Math.sin(o.k * Math.PI) * lift; controls.target.lerpVectors(ta, tb, Math.min(1, o.k * 1.12)); }, onComplete() { controls.enabled = true; flight = null; drift.on = d; } }); return dur;
  }
  const stopFlight = () => { flight?.kill(); flight = null; controls.enabled = true; drift.on = false; };
  function setOffset(x, y) { gsap.to(off, { x, y, duration: .7, ease: 'power2.out', onUpdate: project2 }); }
  function resize() { renderer.setSize(innerWidth, innerHeight, false); project2(); }
  function project2() { const w = innerWidth, h = innerHeight; camera.aspect = w / h; if (off.x || off.y) camera.setViewOffset(w, h, off.x, off.y, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ── 點擊判定（拖曳不觸發）──
  const ray = new T.Raycaster(), m2 = new T.Vector2(); let down = null, onPick = () => { };
  const cast = e => { m2.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(m2, camera); ray.far = 900; for (const h of ray.intersectObjects([terrain, ...picks.filter(p => p.visible)], true)) { let o = h.object; if (o === terrain) return null; if (o.material === M.glass) continue; while (o && !o.userData.pick) o = o.parent; if (o) return o.userData.pick; } return null; };
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now(), e.isPrimary]; if (drift.on) drift.on = false; });
  canvas.addEventListener('pointerup', e => { if (down && down[3] && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7 && performance.now() - down[2] < 500) { const h = cast(e); if (h) onPick(h); } down = null; });
  let hv = 0; canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || performance.now() - hv < 90) return; hv = performance.now(); canvas.style.cursor = cast(e) ? 'pointer' : 'grab'; });

  // ── 每幀更新 ──
  let scr = 0, slow = 0, frames = 0;
  function update(dt, t, sim) {
    env.time.value = t; plant.setPool(sim.level); plant.flowH.on = plant.flowC.on += ((sim.cooling ? 1 : 0) - plant.flowC.on) * Math.min(1, dt * 2);
    const wet = mv.water.t > .98 && sim.makeup; plant.flowIn.on = wet || sim.makeup ? 1 : 0; genFlow.on = mv.gen.t > .98 ? 1 : 0; genFlow.update(dt);
    if ((scr += dt) > .5) { scr = 0; if (ctx.near(20, 32, 220)) { drawPoolScreen(plant.poolTex, sim); drawWallScreen(plant.wallScr, sim, t); } }
    for (const f of plant.upd) f(dt, t); for (const f of region.upd) f(dt, t); for (const k in mv) mv[k].update(dt, t);
    for (const p of people) { const n = ctx.near(p.d.at[0], p.d.at[2], 240); p.o.visible = n; if (n) p.o.userData.anim(dt, t); }
    stepCrowd(tourists, dt, t, true); stepCrowd(evac, dt, t, false); stepCrowd(arrive, dt, t, false);
    if (hi.visible) { const r = hi.userData.r, k = (t * .45) % 1; ring.scale.setScalar(r); ring2.scale.setScalar(r * (1 + k * .35)); ring2.material.opacity = (1 - k) * .8; }
    if (dust.visible && plume) { const [ax, az] = plume.axis(); for (let i = 0; i < dustN; i++) { const d = dS[i]; d[0] = (d[0] + dt * plume.speed * .012) % 1; const s = 3 + d[0] * 300, l = d[1] * (5 + .16 * s) * 1.3, x = SRC[0] + ax * s - az * l, z = SRC[1] + az * s + ax * l; dO.position.set(x, Math.max(0, height(x, z)) + 4 + d[2] * (4 + s * .06), z); dO.scale.setScalar(.5 + (1 - d[0]) * .9); dO.updateMatrix(); dust.setMatrixAt(i, dO.matrix); } dust.instanceMatrix.needsUpdate = true; }
    if (drift.on) { tmp.copy(camera.position).sub(controls.target).applyAxisAngle(camera.up, dt * .028); camera.position.copy(controls.target).add(tmp); }
    controls.target.x = Math.max(-300, Math.min(430, controls.target.x)); controls.target.z = Math.max(-480, Math.min(300, controls.target.z)); controls.target.y = Math.max(0, Math.min(60, controls.target.y)); if (!flight) controls.update(); else camera.lookAt(controls.target);
    const gy = Math.max(.5, height(camera.position.x, camera.position.z)) + 1.8; if (camera.position.y < gy) camera.position.y = gy;
    const d = camera.position.distanceTo(controls.target), sz = Math.max(38, Math.min(300, d * .85)); sun.target.position.copy(controls.target); sun.position.copy(controls.target).addScaledVector(env.sunDir.value, 420); const sc = sun.shadow.camera; if (Math.abs(sc.right - sz) > 4) { sc.left = sc.bottom = -sz; sc.right = sc.top = sz; sc.near = 60; sc.far = 900; sc.updateProjectionMatrix(); }
    sky.position.copy(camera.position); let sx = 0, sy = 0; if (cam.shake > .01) { sx = Math.sin(t * 41) * cam.shake * .7; sy = Math.sin(t * 53 + 1) * cam.shake * .5; camera.position.x += sx; camera.position.y += sy; }
    renderer.render(scene, camera); camera.position.x -= sx; camera.position.y -= sy;
    // 自動降解析度，維持流暢
    frames++; if (dt > .034) slow++; if (frames > 90) { if (slow > 60 && ratio > .8) { ratio = Math.max(.8, ratio * .8); renderer.setPixelRatio(ratio); resize(); } frames = slow = 0; }
  }
  const project = (x, y, z) => { tmp.set(x, y, z); const d = tmp.distanceTo(camera.position); tmp.project(camera); return { x: (tmp.x * .5 + .5) * innerWidth, y: (-tmp.y * .5 + .5) * innerHeight, ok: tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05, d }; };

  Object.entries({ top: 'top', horizon: 'hor', fog: 'fog', sunCol: 'sunCol' }).forEach(([a, b]) => env[a].value.set(TIMES.day[b])); Object.assign(cur, { x: TIMES.day.sun[0], y: TIMES.day.sun[1], z: TIMES.day.sun[2], i: TIMES.day.i, hemi: TIMES.day.hemi, exp: TIMES.day.exp }); applyTime(); bakeEnv();
  const setMonitors = arr => region.monitors.forEach((m, i) => { const c = arr[i] ? '#ff5a3c' : '#48e08c'; m.material.emissive.set(c); m.material.color.set(c); });
  return {
    renderer, scene, camera, controls, people, movers: mv, plant, region, update, fly, stopFlight, setTime, highlight, drill, drawPlume, project, setOffset, setMonitors, setBars: region.setBars,
    epz(on) { overlay.userData.force = on; overlay.visible = on || drillStep >= 4 && drillStep < 7; }, xray(on) { const o = { k: on ? 0 : 1 }; plant.units[2].set(o.k); gsap.to(o, { k: on ? 1 : 0, duration: 1.6, onUpdate: () => plant.units[2].set(o.k) }); this.xrayOn = on; },
    set onPick(f) { onPick = f; }, get busy() { return !!flight; }, get drillStep() { return drillStep; }, set drifting(v) { drift.on = v; }
  };
}
