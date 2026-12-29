// 恆春半島示意地形：x 向東、z 向南、y 向上。距離經過壓縮，非實際比例尺。
export const COAST = [
  [-330, -620], [470, -620], [460, 200], [440, 262], [405, 268], [375, 232], [340, 165], [300, 112], [255, 76], [215, 56],
  [180, 46], [150, 43], [120, 48], [98, 58], [84, 66], [60, 74], [20, 78], [-20, 82], [-50, 98], [-64, 122], [-58, 140],
  [-84, 150], [-62, 164], [-58, 190], [-72, 236], [-98, 266], [-135, 254], [-190, 208], [-232, 140], [-240, 60], [-252, -40],
  [-270, -150], [-300, -300]
];

export const ROADS = {
  r26: [[-78, -470], [-72, -385], [-60, -300], [-22, -240], [-22, -190], [-50, -140], [-86, -100], [-62, -78], [-10, -72], [50, -74], [104, -44], [140, 6], [172, 14], [215, 22], [262, 42], [312, 96], [356, 160], [404, 226]],
  daguang: [[-86, -100], [-118, -70], [-142, -20], [-140, 50], [-112, 92], [-92, 128]],
  airport: [[-140, 50], [-152, 72], [-148, 92]],
  gate: [[-10, -72], [-8, -58], [-8, -40]],
  energy: [[104, -44], [118, -72], [122, -92]]
};

const FLATS = [
  { x: 20, z: -2, w: 74, d: 64, f: 16, h: 2.6 },   // 核三廠區
  { x: -10, z: -216, w: 44, d: 36, f: 26, h: 4 },   // 恆春古城
  { x: -166, z: 122, w: 20, d: 44, f: 18, h: 2.2 }, // 恆春機場
  { x: 138, z: -122, w: 48, d: 34, f: 24, h: 5 },   // 能源轉型示範區（示意）
  { x: -104, z: -112, w: 18, d: 16, f: 14, h: 3.6 },// 備用防護站
  { x: -76, z: -400, w: 52, d: 34, f: 26, h: 3 },   // 枋寮
  { x: -108, z: 104, w: 22, d: 14, f: 14, h: 2.8 }  // 大光里
];

const HILLS = [
  [-90, 6, 17, 19], [-100, 42, 16, 15],             // 馬鞍山（馬鞍狀雙峰）
  [318, -96, 17, 62], [326, -110, 70, 26],          // 大尖石山
  [270, -260, 100, 46], [390, -200, 90, 60], [400, 20, 60, 30],
  [-200, -80, 34, 26], [-205, 10, 28, 20],          // 關山台地
  [130, -360, 90, 48], [-210, -330, 60, 40], [60, -500, 120, 60], [380, -430, 130, 90], [-240, -520, 70, 60]
];

export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function coastDistance(x, z) {
  let min = 1e9, inside = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const [x1, z1] = COAST[j], [x2, z2] = COAST[i];
    const dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    const px = x - x1 - t * dx, pz = z - z1 - t * dz, d = px * px + pz * pz;
    if (d < min) min = d;
    if ((z1 > z) !== (z2 > z) && x < dx * (z - z1) / dz + x1) inside = !inside;
  }
  return Math.sqrt(min) * (inside ? 1 : -1);
}

const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
export const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 7, z * 2.1) * .28 + noise(x * 4.3, z * 4.3 + 3) * .17;

export function roadDistance(x, z) {
  let min = 1e9;
  for (const pts of Object.values(ROADS)) for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1], [x2, z2] = pts[i], dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    min = Math.min(min, (x - x1 - t * dx) ** 2 + (z - z1 - t * dz) ** 2);
  }
  return Math.sqrt(min);
}

export function flatness(x, z) {
  let best = 0, h = 0;
  for (const f of FLATS) {
    const dx = Math.max(0, Math.abs(x - f.x) - f.w), dz = Math.max(0, Math.abs(z - f.z) - f.d);
    const k = 1 - smooth(0, f.f, Math.hypot(dx, dz));
    if (k > best) { best = k; h = f.h; }
  }
  return [best, h];
}

export function height(x, z) {
  const d = coastDistance(x, z);
  if (d < 0) return -Math.min(16, .25 + -d * .16);
  let hills = 0;
  for (const [cx, cz, r, h] of HILLS) {
    const q = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r);
    if (q < 9) hills += h * Math.exp(-q);
  }
  hills += fbm(x * .018, z * .018) * 13 * smooth(35, 150, d);
  hills += (fbm(x * .06 + 9, z * .06) - .5) * 3 * smooth(20, 70, d) + hills * (fbm(x * .05, z * .05) - .5) * .35;
  const rd = smooth(8, 46, roadDistance(x, z));
  hills = hills * rd + (1 - rd) * Math.min(hills, 1.6);
  const base = -.2 + 2.8 * smooth(0, 24, d) + Math.max(0, hills);
  const [k, fh] = flatness(x, z);
  const shore = smooth(3, 14, d);
  return base + (fh - base) * k * shore;
}
