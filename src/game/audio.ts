export type Sfx = "coin" | "book" | "jump" | "slide" | "boost" | "power" | "crash" | "shield" | "unlock" | "click" | "spring" | "move" | "meow";

class Sound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType = "sine", vol = 0.3, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, f0: number, f1: number, vol = 0.3, type: BiquadFilterType = "bandpass") {
    const c = this.ctx!;
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(t);
    s.stop(t + dur);
  }

  play(s: Sfx, pitch = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== "running") return;
    switch (s) {
      case "coin": {
        const k = 1 + Math.min(pitch, 12) * 0.04;
        this.tone(1319 * k, 1319 * k, 0.18, "sine", 0.16);
        this.tone(1976 * k, 1976 * k, 0.28, "sine", 0.1, 0.05);
        break;
      }
      case "book":
        [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.18, "triangle", 0.22, i * 0.05));
        break;
      case "jump":
        this.noise(0.22, 500, 2200, 0.35);
        this.tone(260, 620, 0.16, "sine", 0.18);
        break;
      case "slide":
        this.noise(0.25, 1800, 300, 0.3);
        break;
      case "move":
        this.noise(0.08, 900, 1500, 0.12);
        break;
      case "boost":
        this.tone(120, 900, 0.6, "sine", 0.14);
        this.noise(0.7, 300, 4000, 0.3);
        break;
      case "power":
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, f * 1.02, 0.12, "triangle", 0.08, i * 0.04));
        break;
      case "crash":
        this.noise(0.3, 700, 80, 0.6, "lowpass");
        this.tone(160, 55, 0.28, "sine", 0.45);
        break;
      case "shield":
        this.tone(1200, 300, 0.3, "triangle", 0.25);
        this.noise(0.2, 3000, 1000, 0.25);
        break;
      case "spring":
        this.tone(180, 900, 0.35, "sine", 0.3);
        this.tone(360, 1400, 0.3, "triangle", 0.12, 0.05);
        break;
      case "meow": {
        const k = 1 + Math.min(pitch, 10) * 0.03;
        this.tone(620 * k, 980 * k, 0.12, "sine", 0.2);
        this.tone(980 * k, 640 * k, 0.2, "sine", 0.18, 0.11);
        this.tone(1568 * k, 1568 * k, 0.25, "triangle", 0.07, 0.05);
        break;
      }
      case "click":
        this.tone(660, 880, 0.06, "sine", 0.15);
        break;
      case "unlock":
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, f, i === 5 ? 0.7 : 0.16, "triangle", 0.1, i * 0.11));
        [262, 392, 523].forEach((f) => this.tone(f, f, 0.9, "triangle", 0.15, 0.55));
        break;
    }
  }
}
export const sound = new Sound();
