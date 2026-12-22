(function () {
  window.MuseumHeist = window.MuseumHeist || {};

  class AudioManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastStepTime = 0;
    }

    unlock() {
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

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _playTone({ type = "sine", freq = 440, endFreq = null, duration = 0.12, gain = 0.1, delay = 0 }) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playStep(isSprinting) {
      if (this.muted || !this.ctx) return;
      const now = performance.now();
      const interval = isSprinting ? 230 : 360;
      if (now - this.lastStepTime < interval) return;
      this.lastStepTime = now;
      this._playTone({
        type: "triangle",
        freq: isSprinting ? 140 : 95,
        endFreq: 55,
        duration: 0.06,
        gain: isSprinting ? 0.06 : 0.03,
      });
    }

    playLoot() {
      this._playTone({ type: "sine", freq: 587.33, endFreq: 880, duration: 0.14, gain: 0.11, delay: 0 });
      this._playTone({ type: "triangle", freq: 880, endFreq: 1174.66, duration: 0.18, gain: 0.09, delay: 0.08 });
    }

    playConsole() {
      this._playTone({ type: "square", freq: 320, endFreq: 640, duration: 0.09, gain: 0.06, delay: 0 });
      this._playTone({ type: "square", freq: 480, endFreq: 240, duration: 0.12, gain: 0.05, delay: 0.09 });
    }

    playDoorUnlock() {
      this._playTone({ type: "triangle", freq: 440, duration: 0.1, gain: 0.09, delay: 0 });
      this._playTone({ type: "triangle", freq: 554.37, duration: 0.1, gain: 0.09, delay: 0.08 });
      this._playTone({ type: "triangle", freq: 659.25, duration: 0.22, gain: 0.1, delay: 0.16 });
    }

    playAlert() {
      this._playTone({ type: "sawtooth", freq: 520, endFreq: 780, duration: 0.16, gain: 0.07, delay: 0 });
    }

    playCaught() {
      this._playTone({ type: "sawtooth", freq: 240, endFreq: 95, duration: 0.38, gain: 0.12, delay: 0 });
      this._playTone({ type: "square", freq: 180, endFreq: 70, duration: 0.42, gain: 0.08, delay: 0.08 });
    }

    playLevelComplete() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this._playTone({ type: "triangle", freq: n, duration: 0.2, gain: 0.09, delay: i * 0.09 });
      });
    }
  }

  window.MuseumHeist.AudioManager = AudioManager;
})();
