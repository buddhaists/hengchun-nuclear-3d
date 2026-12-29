// Tone.js 合成環境音：海浪、機組低鳴、水流、風、直升機、演練提示音
let T = null, ready = false, muted = false, N = {}, duck = 1;
const load = () => new Promise((ok, no) => { if (window.Tone) return ok(); const s = document.createElement('script'); s.src = './vendor/Tone.js'; s.onload = ok; s.onerror = no; document.head.append(s); });

export const audio = {
  async start() {
    if (ready) return; try {
      await load(); T = window.Tone; await T.start(); const out = N.out = new T.Gain(muted ? 0 : .8).toDestination(), g = v => new T.Gain(v).connect(out);
      N.sea = g(0); const sf = new T.Filter(620, 'lowpass').connect(N.sea), sg = new T.Gain(.5).connect(sf); new T.Noise('brown').connect(sg).start(); new T.LFO(.11, .22, .95).connect(sg.gain).start(); const hs = new T.Filter(2400, 'highpass').connect(N.sea), hg = new T.Gain(.03).connect(hs); new T.Noise('pink').connect(hg).start(); new T.LFO(.11, 0, .07).connect(hg.gain).start('+1.4');
      N.hum = g(0); const hf = new T.Filter(260, 'lowpass').connect(N.hum); [[60, .28], [120, .16], [181, .05]].forEach(([f, v]) => new T.Oscillator(f, 'triangle').connect(new T.Gain(v).connect(hf)).start());
      N.water = g(0); const wf = new T.Filter(950, 'bandpass').connect(N.water); wf.Q.value = .7; new T.Noise('pink').connect(wf).start(); new T.LFO(.7, 700, 1300).connect(wf.frequency).start();
      N.wind = g(0); const nf = new T.Filter(420, 'bandpass').connect(N.wind); nf.Q.value = 2; new T.Noise('pink').connect(nf).start(); new T.LFO(.07, 260, 720).connect(nf.frequency).start();
      N.heli = g(0); const cf = new T.Filter(300, 'lowpass').connect(N.heli), cg = new T.Gain(.5).connect(cf); new T.Noise('brown').connect(cg).start(); new T.LFO({ frequency: 13, min: .05, max: 1, type: 'sawtooth' }).connect(cg.gain).start();
      N.ui = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: .004, decay: .16, sustain: 0, release: .2 }, volume: -20 }).connect(out);
      N.alarm = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: .03, decay: 0, sustain: 1, release: .08 }, volume: -21 }).connect(out); N.rumble = new T.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: .3, decay: 3.6, sustain: 0 }, volume: -9 }).connect(new T.Filter(120, 'lowpass').connect(out)); ready = true;
    } catch (e) { console.warn('音訊無法啟動', e); }
  },
  set muted(v) { muted = v; if (ready) N.out.gain.rampTo(v ? 0 : .8, .3); }, get muted() { return muted; },
  duck(on) { duck = on ? .4 : 1; },
  mix(v) { if (!ready) return; for (const k of ['sea', 'hum', 'water', 'wind', 'heli']) N[k].gain.rampTo(Math.max(0, v[k] ?? 0) * duck, .4); },
  tick(up = true) { if (ready && !muted) try { N.ui.triggerAttackRelease(up ? 'G5' : 'D5', .06); } catch { } },
  ok(good) { if (ready && !muted) { const t = T.now(); (good ? ['C5', 'E5', 'G5'] : ['E4', 'D4']).forEach((n, i) => N.ui.triggerAttackRelease(n, .12, t + i * .1)); } },
  rumble() { if (ready && !muted) N.rumble.triggerAttackRelease(3); },
  // 演習警報節奏：響 1 秒、停 1 秒（正式為 25 次，此處只播放 4 次）
  alarm() { if (!ready || muted) return; const t = T.now() + .1; for (let i = 0; i < 4; i++) N.alarm.triggerAttackRelease('A4', 1, t + i * 2); }
};
