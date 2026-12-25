// Procedural WebAudio soundscape: footsteps, horse gallop hoofbeats, pickup chimes,
// windmill bell, brazier ignite, quest fanfare, and gentle ambient wind + birdsong.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientGain = null;
    this.birdTimer = 3.5;
    this.stepTimer = 0;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this._startAmbientWind();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.muted ? 0 : 0.045, this.ctx.currentTime, 0.15);
    }
    return this.muted;
  }

  _startAmbientWind() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = this.muted ? 0 : 0.045;

    src.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.ctx.destination);
    src.start();
  }

  update(dt, moving, mounted, sprinting, isDaytime) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;

    if (moving) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        if (mounted) {
          this.playGallop();
          this.stepTimer = sprinting ? 0.21 : 0.30;
        } else {
          this.playFootstep();
          this.stepTimer = sprinting ? 0.28 : 0.40;
        }
      }
    } else {
      this.stepTimer = 0.08;
    }

    if (isDaytime) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 5 + Math.random() * 7;
        this.playBirdChirp();
      }
    }
  }

  playFootstep() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115 + Math.random() * 25, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.065);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  playGallop() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (const offset of [0, 0.075]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150 + offset * 280, t + offset);
      osc.frequency.exponentialRampToValueAtTime(55, t + offset + 0.06);
      gain.gain.setValueAtTime(0.085, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.065);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.07);
    }
  }

  playChime(pitch = 660) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (const [mult, delay, dur] of [[1, 0, 0.45], [1.5, 0.06, 0.52]]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch * mult, t + delay);
      gain.gain.setValueAtTime(0.09, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, t + delay + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + dur + 0.02);
    }
  }

  playBell() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (const freq of [392, 784, 1176]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.075 / (freq / 392), t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 1.45);
    }
  }

  playBrazierIgnite() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.25);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.38);
    this.playChime(523.25);
  }

  playQuestFanfare() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.11;
      osc.frequency.setValueAtTime(f, st);
      gain.gain.setValueAtTime(0.095, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.6);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(st);
      osc.stop(st + 0.62);
    });
  }

  playBirdChirp() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = 1850 + Math.random() * 600;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.16);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.025, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}
