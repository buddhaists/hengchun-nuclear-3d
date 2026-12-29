// 自動導覽：語音（zh-TW）、字幕、章節與鏡頭同步
import { TOUR } from './content.js';
const S = window.speechSynthesis;
const speechText = t => t.replace(/(\d),(?=\d{3})/g, '$1').replace(/(\d{4}) 年/g, (_, y) => [...y].map(c => '零一二三四五六七八九'[c]).join('') + '年').replace(/(\d) (?=[束月日號年])/g, '$1');

export class Tour {
  constructor(on) { Object.assign(this, { on, ch: 0, i: 0, playing: false, rate: 1, voiceOn: true, token: 0, voice: null, voices: [] }); if (S) { const f = () => this.pickVoice(); f(); S.addEventListener?.('voiceschanged', f); } }
  pickVoice() {
    const all = S.getVoices(), tw = all.filter(v => /zh[-_]TW|zh[-_]Hant/i.test(v.lang)); this.voices = tw.length ? tw : all.filter(v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue/i.test(v.lang));
    const rank = v => [/HsiaoChen|曉臻/i, /HsiaoYu|曉雨/i, /YunJhe|雲哲/i, /國語|Google/i, /Mei-?Jia|美佳/i, /Hanhan|Yating|Zhiwei/i].findIndex(r => r.test(v.name)); this.voices.sort((a, b) => (rank(a) + 99) % 99 - (rank(b) + 99) % 99);
    if (!this.voice || !this.voices.includes(this.voice)) this.voice = this.voices[0] || null; this.on.voices?.(this.voices, this.voice, !!tw.length);
  }
  get chapter() { return TOUR[this.ch]; }
  play() { if (this.playing) return; this.playing = true; this.on.state(true); this.i === 0 && !this.entered ? this.enter() : this.say(); }
  pause() { if (!this.playing) return; this.playing = false; this.stopVoice(); this.on.state(false); }
  toggle() { this.playing ? this.pause() : this.play(); }
  go(c, play = this.playing) { this.stopVoice(); this.ch = Math.max(0, Math.min(TOUR.length - 1, c)); this.i = 0; this.entered = false; if (play) { this.playing = true; this.on.state(true); } this.enter(play); }
  enter(speak = true) { this.entered = true; this.on.chapter(this.ch, this.chapter); if (speak && this.playing) this.say(); else this.on.line(this.chapter.s[0], 0, this.chapter.s.length); }
  stopVoice() { this.token++; clearTimeout(this.timer); clearTimeout(this.guard); S?.cancel(); this.on.speaking?.(false); }
  setRate(r) { this.rate = r; if (this.playing) this.say(); }
  setVoice(name) { this.voice = this.voices.find(v => v.name === name) || this.voice; if (this.playing) this.say(); }
  setVoiceOn(v) { this.voiceOn = v; if (this.playing) this.say(); }
  step(d) { const n = this.i + d; if (n < 0) return this.go(this.ch - 1); if (n >= this.chapter.s.length) return this.go(this.ch + 1); this.i = n; this.playing ? this.say() : (this.stopVoice(), this.on.line(this.chapter.s[n], n, this.chapter.s.length)); if (this.chapter.shots[n]) this.on.shot(this.chapter.shots[n]); }
  next() {
    if (!this.playing) return; this.i++; if (this.i < this.chapter.s.length) { this.timer = setTimeout(() => this.say(), 260); return; }
    if (this.ch < TOUR.length - 1) this.timer = setTimeout(() => this.go(this.ch + 1, true), 1100); else { this.playing = false; this.i = 0; this.entered = false; this.on.state(false); this.on.end(); }
  }
  say() {
    this.stopVoice(); const id = this.token, text = this.chapter.s[this.i]; this.on.line(text, this.i, this.chapter.s.length); if (this.chapter.shots[this.i]) this.on.shot(this.chapter.shots[this.i]);
    const est = (text.length * 215 + 700) / this.rate, done = () => { if (id === this.token) { clearTimeout(this.guard); this.on.speaking?.(false); this.token++; this.next(); } };
    if (!S || !this.voiceOn || !this.voices.length) { this.timer = setTimeout(done, est); return; }
    const u = new SpeechSynthesisUtterance(speechText(text)); this.u = u; u.lang = 'zh-TW'; if (this.voice) u.voice = this.voice; u.rate = this.rate; let began = false; const t0 = performance.now();
    u.onstart = () => { began = true; if (id === this.token) this.on.speaking?.(true); }; // 有些環境（無聲裝置、部分內嵌瀏覽器）會立刻回報結束：改以字幕閱讀時間補足
    u.onend = () => { if (id !== this.token) return; const used = performance.now() - t0; if (began && used > est * .3) return done(); clearTimeout(this.timer); this.timer = setTimeout(done, Math.max(0, est - used)); }; u.onerror = e => { if (id === this.token && !['interrupted', 'canceled'].includes(e.error)) this.timer = setTimeout(done, est); };
    setTimeout(() => { if (id === this.token) S.speak(u); }, 60); this.guard = setTimeout(() => { if (id === this.token) { S.cancel(); done(); } }, est * 2.2 + 5000);
    this.timer = setTimeout(() => { if (id === this.token && !began) { S.cancel(); this.timer = setTimeout(done, Math.max(0, est - 3000)); } }, 3000);
  }
}
