// Procedural WebAudio engine for authentic CS 1.6 sound effects
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(1.2);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _createNoiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  playShot(weaponId, silenced = false, distance = 0) {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const atten = Math.max(0.06, 1 / (1 + distance * 0.055));

    const master = this.ctx.createGain();
    master.gain.value = atten * 0.45;
    master.connect(this.ctx.destination);

    if (weaponId === 'knife') {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.35, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(filter).connect(g).connect(master);
      src.start(now);
      src.stop(now + 0.13);
      return;
    }

    // Noise crack
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    // Low punch oscillator
    const osc = this.ctx.createOscillator();
    const oscG = this.ctx.createGain();

    if (weaponId === 'awp') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.36);
      g.gain.setValueAtTime(1.0, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);
      oscG.gain.setValueAtTime(0.85, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    } else if (weaponId === 'ak47') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.Q.value = 0.7;
      g.gain.setValueAtTime(0.88, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
      oscG.gain.setValueAtTime(0.7, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (weaponId === 'm4a1') {
      filter.type = silenced ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(silenced ? 1800 : 700, now);
      g.gain.setValueAtTime(silenced ? 0.32 : 0.72, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (silenced ? 0.08 : 0.15));
      osc.type = 'sine';
      osc.frequency.setValueAtTime(silenced ? 260 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
      oscG.gain.setValueAtTime(silenced ? 0.22 : 0.5, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (weaponId === 'deagle') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.24);
      g.gain.setValueAtTime(0.92, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.type = 'square';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      oscG.gain.setValueAtTime(0.65, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    } else if (weaponId === 'mp5') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      g.gain.setValueAtTime(0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);
      oscG.gain.setValueAtTime(0.35, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    } else {
      // USP / Glock
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1600, now);
      g.gain.setValueAtTime(0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      oscG.gain.setValueAtTime(0.4, now);
      oscG.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }

    noise.connect(filter).connect(g).connect(master);
    osc.connect(oscG).connect(master);
    noise.start(now);
    noise.stop(now + 0.45);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playHeadshot() {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    // Classic metallic "dink"
    [1380, 2120].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.12);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  playHit() {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.07);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playFootstep(volume = 0.14) {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460 + Math.random() * 140;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(now);
    src.stop(now + 0.07);
  }

  playReload() {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    [0, 0.35, 0.85].forEach((offset, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 2 ? 780 : 480, now + offset);
      g.gain.setValueAtTime(0.09, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.06);
    });
  }

  playBuy() {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.setValueAtTime(1240, now + 0.045);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playC4Beep(distance = 0) {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const atten = Math.max(0.06, 1 / (1 + distance * 0.08));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2480, now);
    g.gain.setValueAtTime(0.18 * atten, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playExplosion() {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);
    filter.frequency.exponentialRampToValueAtTime(45, now + 0.9);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    noise.connect(filter).connect(g).connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + 1.05);
  }

  playRadioBeep(isWin = false) {
    if (this.muted) return;
    this.init();
    const now = this.ctx.currentTime;
    const notes = isWin ? [523, 659, 784] : [880, 1175];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.09);
      g.gain.setValueAtTime(0.12, now + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.14);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.15);
    });
  }
}

export const sound = new SoundEngine();
