/** Every sound is made here, from noise and sine waves. Nothing is a recording. */
export class Sound {
  private readonly c = new AudioContext();
  private readonly out = this.c.createGain();
  private readonly echo = this.c.createGain();
  private readonly noise: AudioBuffer;
  private readonly hiss: BiquadFilterNode; private readonly hissLevel: GainNode; private readonly deep: GainNode; private readonly pad: OscillatorNode[] = []; private readonly padLevel: GainNode; private readonly rub: GainNode;
  constructor() {
    const { c } = this, n = (this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)), d = n.getChannelData(0);
    for (let i = 0, b = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = b * 6; }
    const soft = c.createDynamicsCompressor(); this.out.gain.value = 0; this.out.connect(soft).connect(c.destination);
    // A long, dark echo, as in very large water.
    const wet = c.createDelay(2), back = c.createGain(), dull = c.createBiquadFilter(); wet.delayTime.value = 0.47; back.gain.value = 0.56; dull.type = "lowpass"; dull.frequency.value = 1500; this.echo.connect(wet).connect(dull).connect(back).connect(wet); dull.connect(this.out);
    const loop = (f: BiquadFilterType, hz: number, q: number, level: number) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; k.type = f; k.frequency.value = hz; k.Q.value = q; g.gain.value = level; s.connect(k).connect(g).connect(this.out); s.start(0, Math.random() * 3); return [k, g] as const; };
    [this.hiss, this.hissLevel] = loop("bandpass", 700, 0.6, 0.16); this.deep = loop("lowpass", 90, 0.8, 0.0)[1]; this.rub = loop("bandpass", 1900, 1.2, 0)[1];
    this.padLevel = c.createGain(); this.padLevel.gain.value = 0.02; this.padLevel.connect(this.out); this.padLevel.connect(this.echo);
    for (const [i, k] of [1, 1.5, 2.005, 3.01].entries()) { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = 110 * k; g.gain.value = 0.5 / (i + 1); o.connect(g).connect(this.padLevel); o.start(); this.pad.push(o); }
  }
  on() { void this.c.resume(); this.out.gain.setTargetAtTime(0.75, this.c.currentTime, 0.5); }
  off() { this.out.gain.setTargetAtTime(0, this.c.currentTime, 0.15); }
  /** The sea closes in: brightness goes first, then a low hum takes over. */
  depth(metres: number) {
    const t = this.c.currentTime, k = Math.min(1, Math.log10(1 + metres / 10) / 3), root = 110 * 2 ** (-k * 1.25);
    this.hiss.frequency.setTargetAtTime(900 * (1 - k) + 110, t, 0.6); this.hissLevel.gain.setTargetAtTime(0.20 * (1 - k) + 0.03, t, 0.6); this.deep.gain.setTargetAtTime(0.10 + 0.55 * k, t, 0.8); this.padLevel.gain.setTargetAtTime(0.018 + 0.035 * k, t, 0.8);
    [1, 1.5, 2.005, 3.01].forEach((m, i) => this.pad[i]!.frequency.setTargetAtTime(root * m, t, 1.2));
  }
  brush(amount: number) { this.rub.gain.setTargetAtTime(amount * 0.16, this.c.currentTime, 0.12); }
  private note(hz: number, when: number, long: number, level: number, type: OscillatorType = "sine", slide = 1) {
    const { c } = this, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz * slide, t + long);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(t); o.stop(t + long + 0.05);
  }
  chime(kind: number) { const roots = [659, 784, 523, 392, 466, 330], r = roots[kind % 6]!; [1, 1.25, 1.5, 2].forEach((m, i) => this.note(r * m, i * 0.07, 1.6 - i * 0.2, 0.07 / (1 + i * 0.4))); }
  alarm() { for (let i = 0; i < 18; i++) this.note([523, 659, 784, 988][i % 4]! * (1 + (i % 3) * 0.002), i * 0.13, 0.5, 0.035); this.note(55, 1.6, 6, 0.28, "sine", 0.6); }
  thud() { this.note(120, 0, 0.5, 0.4, "triangle", 0.3); this.burst(0, 0.12, 900, 0.3); }
  bloom() { [196, 247, 294, 392, 494, 587, 784].forEach((h, i) => this.note(h, i * 0.19, 3.6, 0.05)); }
  /** A sperm whale's click: a few sharp pulses, then the echo coming back. */
  click(level: number) { [0, 0.006, 0.012].forEach((t, i) => this.burst(t, 0.004, 5200, 0.9 * level / (1 + i))); this.burst(0.62, 0.05, 2200, 0.07 * level); this.burst(1.05, 0.08, 1400, 0.04 * level); }
  private burst(when: number, long: number, hz: number, level: number) { const { c } = this, t = c.currentTime + when, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 0.8; g.gain.setValueAtTime(level * 4, t); g.gain.exponentialRampToValueAtTime(0.0005, t + long + 0.02); s.connect(f).connect(g); g.connect(this.out); g.connect(this.echo); s.start(t, Math.random() * 3, long + 0.1); }
  close() { void this.c.close(); }
}
