/**
 * Lightweight procedural Web Audio sound effects manager.
 * Zero external assets required; unlocks automatically on first user gesture.
 */
class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  _playTone(freqStart, freqEnd, duration, type = "sine", volume = 0.08) {
    if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playJump() {
    this._playTone(260, 520, 0.12, "triangle", 0.09);
  }

  playLand(intensity = 0.5) {
    const vol = Math.min(0.1, 0.03 + intensity * 0.07);
    this._playTone(130, 65, 0.08, "sine", vol);
  }

  playRotate(clockwise = true) {
    if (clockwise) {
      this._playTone(300, 440, 0.16, "sine", 0.07);
    } else {
      this._playTone(440, 300, 0.16, "sine", 0.07);
    }
  }

  playSwitch() {
    this._playTone(523.25, 783.99, 0.18, "triangle", 0.1);
  }

  playDeath() {
    this._playTone(240, 80, 0.28, "sawtooth", 0.08);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this._playTone(freq, freq * 1.01, 0.22, "triangle", 0.08);
      }, i * 85);
    });
  }
}
