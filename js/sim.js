// 教學用簡化模型。參數為合理量級，並非核三廠即時或設計數據。
export class PoolSim {
  constructor() { this.level = 7; this.temp = 32; this.cooling = true; this.makeup = false; this.leak = false; this.speed = 1; this.hLevel = Array(120).fill(7); this.hTemp = Array(120).fill(32); this.grid = true; this.acc = 0; this.hours = 0; this.floor = 0; }
  // 1 秒 = 0.5 小時；池水約 1,300 噸、衰變熱約 2.5 MW、水面約 110 平方公尺
  step(dt) {
    const h = dt * .5 * this.speed; if (!h) return; this.hours += h;
    const mass = 110 * (this.level + 4.5), heat = 2.5e6 * 3600 / (mass * 1000 * 4186);
    this.temp += heat * h; if (this.cooling && this.level > .5) this.temp += (32 - this.temp) * (1 - Math.exp(-h * .24)) - heat * h * .96;
    let dl = 0; if (this.leak && this.level > this.floor) dl -= .42 * h * Math.sqrt(Math.max(0, this.level + 1) / 8);
    if (this.temp >= 100) { this.temp = 100; dl -= .036 * h; }
    if (this.makeup) { const add = .78 * h; dl += add; this.temp += (25 - this.temp) * add * 110 / mass; }
    this.level = Math.max(0, Math.min(7.2, this.level + dl)); this.temp = Math.max(24, this.temp); if (this.makeup && this.level >= 7.1) this.makeup = false;
    if ((this.acc += dt) > .5) { this.acc = 0; this.hLevel.push(this.level); this.hLevel.shift(); this.hTemp.push(this.temp); this.hTemp.shift(); }
  }
  get state() { return this.level < 3 || this.temp > 85 ? 2 : this.level < 6 || this.temp > 50 ? 1 : 0; }
  get status() { return ['正常', '注意', '警戒'][this.state]; }
  get color() { return ['#0b7a55', '#a86400', '#b3322a'][this.state]; }
  reset() { this.level = 7; this.temp = 32; this.cooling = true; this.makeup = this.leak = false; this.grid = true; this.hours = 0; this.floor = 0; }
}

export const PLACES = [['核三廠界', 44, 62], ['南灣', 160, 32], ['大光', -108, 102], ['後壁湖', -74, 150], ['恆春市區', -10, -216], ['墾丁', 312, 100]];
export const SRC = [25, 32];
const Q = [0, 9000, 90000], BG = .056;

export class Plume {
  constructor() { this.dir = 35; this.speed = 7; this.level = 0; }         // dir：風的來向（度，北=0，東=90）
  axis() { const a = this.dir * Math.PI / 180; return [-Math.sin(a), Math.cos(a)]; }  // 去向（x 東、z 南）
  added(x, z) {
    if (!this.level) return 0; const [ax, az] = this.axis(), dx = x - SRC[0], dz = z - SRC[1], s = dx * ax + dz * az, l = -dx * az + dz * ax; if (s < 2) return 0;
    const sy = 5 + .16 * s, sz = 4 + .07 * s; return Q[this.level] / (2 * Math.PI * sy * sz * this.speed * 12) * Math.exp(-l * l / (2 * sy * sy));
  }
  at(x, z, jitter = 0) { return BG + this.added(x, z) + jitter; }
  get from() { return ['北', '東北', '東', '東南', '南', '西南', '西', '西北'][Math.round(this.dir / 45) % 8]; }
}
