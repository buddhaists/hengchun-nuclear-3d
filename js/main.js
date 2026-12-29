import { createWorld } from './world/world.js';
import { VIEWS, POI, LABELS, STAGES, TOUR, PEOPLE, DRILL, SOURCES, MIX } from './content.js';
import { PoolSim, Plume } from './sim.js';
import { audio } from './audio.js';
import { Tour } from './tour.js';
import { makePanels } from './ui/panels.js';

const $ = s => document.querySelector(s), mob = () => innerWidth < 820, el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; e.innerHTML = h; return e; };
const I = { // 24px 線條圖示
  pool: '<path d="M3 8c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0M4 13v6h16v-6M8 13v6M12 13v6M16 13v6"/>', rad: '<circle cx="12" cy="12" r="2"/><path d="M12 7a5 5 0 0 1 4.3 2.5L21 6.8A10.400 10.400 0 0 0 12 1.700zM7.700 14.500A5 5 0 0 1 7.700 9.500L3 6.800a10.400 10.400 0 0 0 0 10.400zM16.300 14.500A5 5 0 0 1 12 17v5.300a10.400 10.400 0 0 0 9-5.100z"/>', drill: '<path d="M4 15v-4l11-5v14L4 15zM7 16v4h3v-3M18 9a5 5 0 0 1 0 8"/>', energy: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>', learn: '<path d="M12 6c-2-2-5-2.500-9-2v14c4-.5 7 0 9 2 2-2 5-2.500 9-2V4c-4-.5-7 0-9 2zM12 6v14"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>', pause: '<path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor" stroke="none"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>',
  snd: '<path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9zM17 10l5 5M22 10l-5 5"/>', day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', dusk: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v4M4 10l2 2M20 10l-2 2M8 22h8"/>', night: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4 7 7 0 0 0 20 14.500z"/>', tag: '<path d="M3 5h13l5 5-5 5H3zM7 15v6"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.700M12 17v.2"/>', full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
}, ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

const lite = mob() || matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) < 5;
const sim = new PoolSim(), plume = new Plume(); let world;
try { await document.fonts?.load('700 20px Huninn', '核三廠').catch(() => { }); world = createWorld($('#scene'), { lite }); }
catch (e) { console.error(e); $('#gate p:nth-of-type(2)').textContent = '這台裝置的瀏覽器無法啟動 WebGL 3D。請更新瀏覽器，或開啟硬體加速後再試一次。'; $('#g-tour').textContent = '無法載入'; throw e; }

const toast = t => { const x = $('#toast'); x.textContent = t; x.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => x.classList.remove('on'), 3200); };

// ── 演練控制 ──
const drill = {
  i: 0, auto: false, timer: 0,
  go(i, { move = true } = {}) {
    i = Math.max(0, Math.min(DRILL.length - 1, i)); const prev = this.i; this.i = i; const s = DRILL[i]; world.drill(i); clearTimeout(this.w);
    if (i === 0 || i === 7) { sim.reset(); plume.level = 0; world.setTime(time, 1.5); } else {
      sim.grid = i >= 6; sim.floor = 4.3; sim.speed = 1; sim.leak = i === 2; sim.cooling = i !== 2 && i !== 3; if (i === 1) { sim.cooling = false; this.w = setTimeout(() => { sim.cooling = true; toast('緊急電源啟動，冷卻恢復'); }, 5000); audio.rumble(); }
      if (i === 3) { sim.level = Math.min(sim.level, 4.6); sim.leak = false; this.w = setTimeout(() => { sim.makeup = true; sim.cooling = true; }, 7500); } if (i > 3) { sim.makeup = false; sim.leak = false; if (sim.level < 6.8) sim.makeup = true; sim.cooling = true; } plume.level = i === 6 ? 2 : i === 5 ? 1 : 0; if ([1, 4].includes(i) && prev !== i) audio.alarm();
    }
    world.drawPlume(plume); panels.rad.sync?.(); if (move) { fly(typeof s.v === 'string' ? (VIEWS[s.v] ? [VIEWS[s.v].p, VIEWS[s.v].t] : POI[s.v].v) : s.v); world.highlight({ 2: 'pool', 3: 'pool', 4: 'nanwan', 5: 'station', 6: 'monitor' }[i] || null); }
    document.body.classList.toggle('drilling', i > 0 && i < 7); panels.drill.tick?.(); this.schedule();
  },
  schedule() { clearTimeout(this.timer); if (this.auto) this.timer = setTimeout(() => { if (this.i >= DRILL.length - 1) { this.auto = false; panels.drill.tick?.(); toast('演練完成'); } else this.go(this.i + 1); }, 15000); },
  toggle() { this.auto = !this.auto; if (this.auto) { if (tour.playing) tour.pause(); this.go(this.i === 7 || this.i === 0 ? 1 : this.i + 1); } else clearTimeout(this.timer); panels.drill.tick?.(); }
};

// ── 面板 ──
const fly = (v, o) => world.fly(v, o), body = $('#panel-b'), panels = makePanels({ world, sim, plume, drill, body, fly }); let open = null;
function offset() { const p = open && !$('#panel').hidden; mob() ? world.setOffset(0, p ? innerHeight * .24 : innerHeight * .06) : world.setOffset(p ? 190 : 0, document.body.classList.contains('touring') ? 50 : 0); }
function openPanel(id, arg) { if (!id) { open = null; $('#panel').hidden = true; document.body.classList.remove('has-panel'); } else { closeCard(); const p = panels[id]; open = id; $('#panel-t').textContent = p.title; body.replaceChildren(p.build(arg)); body.scrollTop = 0; $('#panel').hidden = false; document.body.classList.add('has-panel'); } for (const b of document.querySelectorAll('.dock button')) { b.classList.toggle('on', b.dataset.p === id); b.setAttribute('aria-pressed', b.dataset.p === id); } offset(); }
$('#panel-x').onclick = () => openPanel(null);
$('.dock').innerHTML = [['pool', '燃料池'], ['rad', '輻射'], ['drill', '演練'], ['energy', '能源'], ['learn', '學習']].map(([k, n]) => `<button data-p="${k}" aria-pressed="false">${ic(k)}<span>${n}</span></button>`).join('');
$('.dock').onclick = e => { const b = e.target.closest('button'); if (!b) return; audio.tick(); const k = b.dataset.p, on = open === k; openPanel(on ? null : k); if (!on && !tour.playing) { const v = { pool: POI.pool.v, energy: [VIEWS.energy.p, VIEWS.energy.t], rad: [[-20, 250, 260], [0, 0, 10]] }[k]; if (v) fly(v); } };
setInterval(() => { if (open === 'pool' || open === 'drill') panels[open].tick(); }, 250); setInterval(() => { if (open === 'rad') panels.rad.tick(); world.setMonitors([[-54, 52], [-96, 114], [118, 12], [-34, -176], [-56, 172], [286, 60]].map(([x, z]) => plume.added(x, z) > .02)); }, 1500);

// ── 快速視角與工具 ──
$('.views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}">${v.n}</button>`).join('');
const goView = k => { if (tour.playing) tour.pause(); world.highlight(null); fly([VIEWS[k].p, VIEWS[k].t]); audio.tick(); }; $('.views').onclick = e => { const b = e.target.closest('button'); if (b) goView(b.dataset.v); };
let time = 'day', labelsOn = true; const T = { day: ['白天', 'dusk'], dusk: ['黃昏', 'night'], night: ['夜晚', 'day'] };
$('.tools').innerHTML = `<button id="b-snd" aria-label="音效開關" title="音效">${ic('snd')}</button><button id="b-time" aria-label="切換時段" title="時段">${ic('day')}</button><button id="b-tag" class="on" aria-label="路牌標示" title="路牌標示">${ic('tag')}</button><button id="b-full" aria-label="全螢幕" title="全螢幕">${ic('full')}</button><button id="b-help" aria-label="說明與資料來源" title="說明與資料來源">${ic('help')}</button><button id="b-inst" class="txt" hidden>安裝 App</button>`;
$('#b-snd').onclick = async () => { await audio.start(); audio.muted = !audio.muted; $('#b-snd').innerHTML = ic(audio.muted ? 'mute' : 'snd'); toast(audio.muted ? '環境音已關閉' : '環境音已開啟'); };
$('#b-time').onclick = () => { time = T[time][1]; world.setTime(time); $('#b-time').innerHTML = ic(time); toast('時段：' + T[time][0]); audio.tick(); };
$('#b-tag').onclick = () => { labelsOn = !labelsOn; $('#b-tag').classList.toggle('on', labelsOn); $('#labels').hidden = !labelsOn; };
$('#b-full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => toast('此瀏覽器不支援全螢幕')); };
const help = $('#help'); $('#b-help').onclick = () => help.showModal(); help.onclick = e => { if (e.target === help || e.target.closest('.x')) help.close(); }; $('#src').innerHTML = SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('');

// ── 人物、地標、載具卡片 ──
const card = $('#card'); function closeCard() { card.hidden = true; document.body.classList.remove('has-card'); } card.onclick = e => { if (e.target.closest('.x')) closeCard(); };
function showCard(html) { if (mob() && open) openPanel(null); card.innerHTML = `<button class="x" aria-label="關閉">✕</button>${html}`; card.hidden = false; card.scrollTop = 0; document.body.classList.add('has-card'); }
function person(id, move = true) {
  const p = world.people.find(x => x.d.id === id), d = p.d; if (tour.playing) tour.pause(); p.o.userData.wave(); audio.ok(true); world.highlight(null); if (move) { const f = p.o.rotation.y, [x, y, z] = p.o.position.toArray(); fly([[x + Math.sin(f + .25) * 12, y + 4.6, z + Math.cos(f + .25) * 12], [x, y + 2, z]], { dur: 1.8 }); setTimeout(() => p.o.userData.wave(), 1700); }
  showCard(`<span class="role">${d.role}</span><h3>${d.n}</h3><div class="talk" id="talk"><p>${d.qa[0][1]}</p></div><div class="qs">${d.qa.map((q, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${q[0]}</button>`).join('')}</div>`);
  card.querySelector('.qs').onclick = e => { const b = e.target.closest('button'); if (!b) return; for (const x of b.parentNode.children) x.classList.toggle('on', x === b); $('#talk').innerHTML = `<p>${d.qa[+b.dataset.i][1]}</p>`; p.o.userData.wave(); audio.tick(); };
}
const RELATED = { pool: ['pool', '開啟監控面板'], control: ['pool', '開啟監控面板'], energy: ['energy', '開啟能源面板'], monitor: ['rad', '開啟輻射面板'], nanwan: ['drill', '開啟演練看板'], station: ['drill', '開啟演練看板'], daguang: ['drill', '開啟演練看板'], dry: ['learn', '前往學習任務'], repository: ['learn', '前往學習任務'] };
function poi(id, move = true) {
  const p = POI[id]; if (tour.playing) tour.pause(); audio.tick(); world.highlight(id); if (move) fly(p.v); const r = RELATED[id], x = id === 'unit2'; showCard(`<span class="role">地標</span><h3>${p.n}</h3><p>${p.d}</p>${r ? `<button class="primary" id="c-r">${r[1]}</button>` : ''}${x ? `<button class="primary" id="c-x">${world.xrayOn ? '恢復外牆' : '透視圍阻體內部'}</button>` : ''}`);
  if (r) $('#c-r').onclick = () => openPanel(r[0]); if (x) $('#c-x').onclick = e => { world.xray(!world.xrayOn); e.target.textContent = world.xrayOn ? '恢復外牆' : '透視圍阻體內部'; };
}
world.onPick = d => { if (d.type === 'person') person(d.id); else if (d.type === 'poi') poi(d.id); else { if (tour.playing) tour.pause(); audio.tick(); world.highlight(null); showCard(`<span class="role">移動裝備</span><h3>${d.n}</h3><p>${d.t}</p>`); } };

// 路牌與人物標記
const tags = [...LABELS.map(id => { const p = POI[id], b = el('button', 'tag', p.n); b.onclick = () => poi(id); return { b, x: p.x, y: p.y, z: p.z, far: 900, near: 24, pr: 1 }; }), ...PEOPLE.map((d, i) => { const b = el('button', 'who-pin', `<span>${d.n.split(' ').pop()}</span>`); b.setAttribute('aria-label', `和${d.n}對話`); b.onclick = () => person(d.id); const o = world.people[i].o; return { b, x: o.position.x, y: o.position.y + 4.3, z: o.position.z, far: 150, near: 9, pr: 0 }; })]; $('#labels').append(...tags.map(t => t.b));
function placeTags() {
  if (!labelsOn) return; const near = world.camera.position.distanceTo(world.controls.target), used = []; for (const t of tags) t.s = world.project(t.x, t.y, t.z); const list = [...tags].sort((a, b) => a.s.d - b.s.d);
  for (const t of list) { const s = t.s, lim = Math.max(150, near * 2.6); t.w ??= t.b.offsetWidth || 90; let ok = s.ok && s.d < Math.min(t.far, lim) && s.d > t.near && s.y > 70; if (ok) { const w = t.w / 2 + 3; if (used.some(u => Math.abs(u.x - s.x) < u.w + w && Math.abs(u.y - s.y) < 28)) ok = false; else used.push({ x: s.x, y: s.y, w }); } t.b.classList.toggle('show', ok); if (ok) t.b.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%)`; }
}

// ── 語音導覽 ──
const cap = $('#cap'), play = $('#t-play'); $('#t-prev').innerHTML = ic('prev'); $('#t-next').innerHTML = ic('next'); play.innerHTML = ic('play');
$('#route').innerHTML = STAGES.map((s, k) => `<div class="leg" style="--n:${TOUR.filter(t => t.stage === k).length}"><span>${s.n}</span><div>${TOUR.map((t, i) => t.stage === k ? `<button data-c="${i}" aria-label="第 ${i + 1} 章：${t.n}" title="${t.n}">${i + 1}</button>` : '').join('')}</div></div>`).join('');
$('#t-ch').innerHTML = STAGES.map((s, k) => `<optgroup label="${s.n}">${TOUR.map((t, i) => t.stage === k ? `<option value="${i}">${i + 1}. ${t.n}</option>` : '').join('')}</optgroup>`).join('');
const setMode = on => { document.body.classList.toggle('touring', on); $('#m-tour').classList.toggle('on', on); $('#m-free').classList.toggle('on', !on); offset(); };
const tour = new Tour({
  state(on) { play.innerHTML = ic(on ? 'pause' : 'play'); play.setAttribute('aria-label', on ? '暫停' : '播放'); if (!on) world.drifting = false; },
  chapter(i, c) {
    closeCard(); drill.auto = false; clearTimeout(drill.timer); setMode(true); $('#t-ch').value = i; document.querySelectorAll('#route button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    world.highlight(c.hi); if (world.xrayOn !== !!c.fx?.xray) world.xray(!!c.fx?.xray); const want = c.fx?.drill ?? 0; if (drill.i !== want) drill.go(want, { move: false }); if (c.panel) { const [a, b] = c.panel === 'views' ? ['learn', 'believe'] : c.panel === 'learn' ? ['learn', 'act'] : [c.panel]; if (!mob()) openPanel(a, b); else openPanel(null); } else openPanel(null); if (!tour.playing) fly(c.shots[0]);
  },
  line(t, i, n) { if (tour.ch === 6 && (i === 1 || i === 2)) { const k = i === 1 ? 'y2024' : 'y2025'; world.setBars(MIX[k].v); panels.energy.show?.(k); } cap.innerHTML = `<b>${tour.ch + 1}. ${tour.chapter.n}</b><p>${t}</p><i style="transform:scaleX(${(i + 1) / n})"></i>`; }, shot(s) { fly(s, { drift: true }); }, speaking(on) { audio.duck(on); },
  voices(v, cur, tw) { $('#t-vs').innerHTML = v.map(x => `<option value="${x.name}" ${x === cur ? 'selected' : ''}>${x.name.replace(/Microsoft |Online \(Natural\) - .*/g, '')}</option>`).join('') || '<option>無中文語音，僅顯示字幕</option>'; },
  end() { toast('導覽完成，現在可以自由探索'); setMode(false); openPanel('learn', 'act'); }
});
play.onclick = () => { setMode(true); tour.toggle(); }; $('#t-prev').onclick = () => tour.step(-1); $('#t-next').onclick = () => tour.step(1); $('#t-ch').onchange = e => tour.go(+e.target.value, true); $('#route').onclick = e => { const b = e.target.closest('button'); if (b) tour.go(+b.dataset.c, true); }; $('#t-rate').onchange = e => tour.setRate(+e.target.value); $('#t-vs').onchange = e => tour.setVoice(e.target.value);
const tog = (b, f) => { b.onclick = () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); f(on); }; }; tog($('#t-cc'), on => cap.classList.toggle('off', !on)); tog($('#t-voice'), on => tour.setVoiceOn(on));
$('#m-tour').onclick = () => { setMode(true); tour.play(); }; $('#m-free').onclick = () => { tour.pause(); setMode(false); world.highlight(null); };
world.controls.addEventListener('start', () => { world.drifting = false; }); $('#scene').addEventListener('wheel', () => { if (!world.busy) world.drifting = false; }, { passive: true });
addEventListener('keydown', e => { if (/SELECT|INPUT|TEXTAREA|BUTTON/.test(e.target.tagName) || help.open || document.body.classList.contains('intro')) { if (e.key === 'Escape' && !help.open) { closeCard(); openPanel(null); } return; } if (e.code === 'Space') { e.preventDefault(); play.click(); } else if (e.key === 'ArrowRight') tour.step(1); else if (e.key === 'ArrowLeft') tour.step(-1); else if (e.key === 'Escape') { closeCard(); openPanel(null); } else if (+e.key >= 1 && +e.key <= 5) goView(Object.keys(VIEWS)[e.key - 1]); });
document.addEventListener('visibilitychange', () => { if (document.hidden && tour.playing) tour.pause(); }); addEventListener('pagehide', () => window.speechSynthesis?.cancel()); addEventListener('resize', () => { clearTimeout(offset.t); offset.t = setTimeout(offset, 200); });

// ── 入口 ──
const gate = $('#gate'), leave = async t => { document.body.classList.remove('intro'); gate.classList.add('bye'); setTimeout(() => gate.remove(), 700); audio.start(); if (t) { setMode(true); tour.go(0, true); if (!tour.voices.length) toast('找不到中文語音，將以字幕導覽'); } else { fly([VIEWS.plant.p, VIEWS.plant.t]); toast('拖曳旋轉，點選路牌或人物開始探索'); } };
$('#g-tour').onclick = () => leave(true); $('#g-free').onclick = () => leave(false);

// ── 主迴圈 ──
let last = performance.now(), n = 0; const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const dt = Math.min(.06, Math.max(0, (now - last) / 1000)); last = now; sim.step(dt); world.update(dt, now / 1000, sim); if (n++ % 2 === 0) placeTags();
  if (n % 20 === 0) { const c = world.camera.position.toArray(), k = (p, r) => Math.max(0, 1 - hyp(c, p) / r); audio.mix({ sea: .16 + .5 * Math.max(k([150, 0, 60], 190), k([30, 0, 100], 160)), hum: .5 * k([15, 6, 5], 90), water: .5 * k([30, 6, 34], 55) * (sim.cooling ? 1 : .15) + (sim.makeup ? .3 * k([18, 6, 40], 90) : 0), wind: .1 + Math.min(.3, c[1] / 900) + plume.speed / 90, heli: .8 * k(world.movers.heli.obj.position.toArray(), 110) }); }
}
world.setBars(({ coal: 35.4, gas: 47.8, re: 13.1, nuke: 1.1, other: 2.6 })); world.camera.position.set(-190, 150, 400); world.controls.target.set(10, 6, 0); world.drifting = true; requestAnimationFrame(frame);
requestAnimationFrame(() => setTimeout(() => { $('#g-tour').textContent = '開始語音導覽'; $('#g-tour').disabled = $('#g-free').disabled = false; document.body.classList.add('ready'); }, 200));
if (/[?&]debug/.test(location.search)) window.app = { world, sim, plume, drill, tour, openPanel, person, poi };

// ── PWA ──
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) navigator.serviceWorker.register('./sw.js').catch(e => console.warn('Service Worker 註冊失敗', e));
let prompt = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('#b-inst').hidden = false; }); $('#b-inst').onclick = async () => { await prompt?.prompt(); $('#b-inst').hidden = true; };
