/**
 * Procedural Web Audio Zen Soundscape for "Trường Sinh Tu Đạo" v2
 * - 100% offline, zero external audio assets required.
 * - Gentle sanctuary-adaptive ambient bed (mountain wind, cave water, bamboo breeze, cosmic drone).
 * - Sparse meditative pentatonic guqin/chime plucks.
 * - Subtle SFX for Điều Tức (breath), Mặc Ngọc jade chime, Breakthrough/Ascension thunder & temple bell, and Warnings.
 */
(function (global) {
  'use strict';

  const TSTD = (global.TSTD = global.TSTD || {});
  const AUDIO_PREF_KEY = 'truong_sinh_tu_dao_audio_v2';

  // D Minor / Chinese Pentatonic (D, E, G, A, B across octaves)
  const PENTATONIC = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99];

  const SANCTUARY_TONE = {
    hut: { cutoff: 420, q: 0.7, gain: 0.045, drone: 146.83 },
    cave: { cutoff: 310, q: 1.4, gain: 0.05, drone: 110.0 },
    valley: { cutoff: 620, q: 0.6, gain: 0.052, drone: 164.81 },
    hidden_grove: { cutoff: 540, q: 1.0, gain: 0.045, drone: 146.83 },
    spirit_peak: { cutoff: 760, q: 0.8, gain: 0.048, drone: 196.0 },
    secret_grotto: { cutoff: 360, q: 1.5, gain: 0.045, drone: 130.81 },
    immortal_isle: { cutoff: 820, q: 0.9, gain: 0.04, drone: 220.0 },
    void_pavilion: { cutoff: 480, q: 1.2, gain: 0.038, drone: 146.83 },
    chaos_sea: { cutoff: 260, q: 1.8, gain: 0.05, drone: 98.0 }
  };

  class ZenAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseFilter = null;
      this.noiseGain = null;
      this.droneOsc = null;
      this.droneGain = null;
      this.chimeTimer = null;
      this.sanctuaryId = 'hut';
      this.mood = 'calm';
      this.soundscape = 'auto';
      this.enabled = this.loadPref();
      this.unlocked = false;
    }

    loadPref() {
      try {
        return localStorage.getItem(AUDIO_PREF_KEY) === '1';
      } catch (_) {
        return false;
      }
    }

    savePref() {
      try {
        localStorage.setItem(AUDIO_PREF_KEY, this.enabled ? '1' : '0');
      } catch (_) {}
    }

    ensureContext() {
      if (this.ctx) return true;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.55 : 0.0001;
        this.master.connect(this.ctx.destination);
        this.buildAmbientBed();
        this.unlocked = true;
        return true;
      } catch (_) {
        return false;
      }
    }

    buildAmbientBed() {
      const ctx = this.ctx;
      // 3-second soft pink-ish noise buffer for wind/mist/stream
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 3;
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      this.noiseFilter = ctx.createBiquadFilter();
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.value = 420;
      this.noiseFilter.Q.value = 0.7;

      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.value = 0.045;

      src.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.master);
      src.start();

      // Ultra-soft meditative harmonic drone
      this.droneOsc = ctx.createOscillator();
      this.droneOsc.type = 'sine';
      this.droneOsc.frequency.value = 146.83;

      this.droneGain = ctx.createGain();
      this.droneGain.gain.value = 0.018;

      this.droneOsc.connect(this.droneGain);
      this.droneGain.connect(this.master);
      this.droneOsc.start();

      this.applySanctuaryProfile(this.sanctuaryId);
      this.scheduleAmbientNote();
    }

    scheduleAmbientNote() {
      if (this.chimeTimer) clearTimeout(this.chimeTimer);
      const delay = this.soundscape === 'temple_bell' ? 7500 + Math.random() * 5500 : 4800 + Math.random() * 6500;
      this.chimeTimer = setTimeout(() => {
        if (this.enabled && this.ctx && this.ctx.state === 'running' && this.soundscape !== 'silence') {
          if (this.soundscape === 'temple_bell') this.playTempleBell(false);
          else this.playGuqinNote();
        }
        this.scheduleAmbientNote();
      }, delay);
    }

    playGuqinNote() {
      if (!this.ctx || !this.enabled) return;
      const now = this.ctx.currentTime;
      const freq = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      // Slight gentle pitch glide like a guqin string slide
      osc.frequency.exponentialRampToValueAtTime(freq * 1.004, now + 0.35);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 3.2);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.6);

      osc.connect(filter);
      overtone.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 3.7);
      overtone.stop(now + 3.7);
    }

    setSanctuary(sanctuaryId) {
      this.sanctuaryId = sanctuaryId || 'hut';
      if (this.soundscape === 'auto') this.applySanctuaryProfile(this.sanctuaryId);
    }

    setSoundscape(mode, autoEnable = false) {
      const allowed = new Set(['auto', 'rain_bamboo', 'night_stream', 'mountain_wind', 'temple_bell', 'silence']);
      this.soundscape = allowed.has(mode) ? mode : 'auto';
      if (this.soundscape === 'silence') {
        if (this.ctx && this.noiseGain && this.droneGain) {
          const now = this.ctx.currentTime;
          this.noiseGain.gain.setTargetAtTime(0.0001, now, 0.4);
          this.droneGain.gain.setTargetAtTime(0.0001, now, 0.4);
        }
        return this.enabled;
      }
      if (autoEnable && !this.enabled) {
        this.enabled = true;
        this.savePref();
      }
      if (this.enabled && this.ensureContext()) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.25);
      }
      this.applySoundscapeProfile();
      return this.enabled;
    }

    applySoundscapeProfile() {
      if (!this.ctx || !this.noiseFilter || !this.droneOsc) return;
      const now = this.ctx.currentTime;
      if (this.soundscape === 'auto') {
        this.droneGain.gain.setTargetAtTime(0.018, now, 0.8);
        this.applySanctuaryProfile(this.sanctuaryId);
        return;
      }
      const profiles = {
        rain_bamboo: { type: 'bandpass', cutoff: 520, q: 0.9, gain: 0.085, drone: 130.81, droneGain: 0.012 },
        night_stream: { type: 'bandpass', cutoff: 880, q: 1.4, gain: 0.068, drone: 164.81, droneGain: 0.014 },
        mountain_wind: { type: 'lowpass', cutoff: 340, q: 2.2, gain: 0.075, drone: 196.0, droneGain: 0.02 },
        temple_bell: { type: 'lowpass', cutoff: 260, q: 0.8, gain: 0.028, drone: 110.0, droneGain: 0.024 }
      };
      const p = profiles[this.soundscape];
      if (!p) return;
      this.noiseFilter.type = p.type;
      this.noiseFilter.frequency.setTargetAtTime(p.cutoff, now, 0.8);
      this.noiseFilter.Q.setTargetAtTime(p.q, now, 0.8);
      this.noiseGain.gain.setTargetAtTime(p.gain, now, 0.8);
      this.droneOsc.frequency.setTargetAtTime(p.drone, now, 1.0);
      this.droneGain.gain.setTargetAtTime(p.droneGain, now, 0.8);
      if (this.soundscape === 'temple_bell') this.playTempleBell(false);
    }

    playTeaPour() {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.045, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.9);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.95);
      });
    }

    setMood(mood) {
      const allowed = new Set(['calm', 'focus', 'rain', 'warm', 'celebrate']);
      this.mood = allowed.has(mood) ? mood : 'calm';
      if (!this.ctx || !this.noiseFilter || !this.droneOsc) return;
      const now = this.ctx.currentTime;
      const base = SANCTUARY_TONE[this.sanctuaryId] || SANCTUARY_TONE.hut;
      if (this.mood === 'rain') {
        this.noiseFilter.frequency.setTargetAtTime(Math.max(220, base.cutoff * 0.72), now, 1.0);
        this.noiseGain.gain.setTargetAtTime(Math.min(0.08, base.gain * 1.45), now, 1.0);
        this.droneOsc.frequency.setTargetAtTime(base.drone * 0.94, now, 1.2);
      } else if (this.mood === 'warm') {
        this.noiseFilter.frequency.setTargetAtTime(base.cutoff * 0.88, now, 1.0);
        this.droneOsc.frequency.setTargetAtTime(base.drone * 1.05, now, 1.2);
      } else if (this.mood === 'focus') {
        this.noiseFilter.frequency.setTargetAtTime(base.cutoff * 1.15, now, 0.8);
        this.droneOsc.frequency.setTargetAtTime(base.drone, now, 1.0);
      } else if (this.mood === 'celebrate') {
        this.applySanctuaryProfile(this.sanctuaryId);
        this.playJadeChime();
      } else {
        this.applySanctuaryProfile(this.sanctuaryId);
      }
    }

    applySanctuaryProfile(sanctuaryId) {
      if (!this.ctx || !this.noiseFilter || !this.droneOsc) return;
      const p = SANCTUARY_TONE[sanctuaryId] || SANCTUARY_TONE.hut;
      const now = this.ctx.currentTime;
      this.noiseFilter.frequency.setTargetAtTime(p.cutoff, now, 0.8);
      this.noiseFilter.Q.setTargetAtTime(p.q, now, 0.8);
      this.noiseGain.gain.setTargetAtTime(p.gain, now, 0.8);
      this.droneOsc.frequency.setTargetAtTime(p.drone, now, 1.2);
    }

    toggle() {
      this.enabled = !this.enabled;
      this.savePref();
      if (this.enabled) {
        if (this.ensureContext()) {
          if (this.ctx.state === 'suspended') this.ctx.resume();
          this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.25);
          this.playJadeChime();
        }
      } else if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.2);
      }
      return this.enabled;
    }

    unlockIfEnabled() {
      if (!this.enabled) return;
      if (this.ensureContext() && this.ctx.state === 'suspended') {
        this.ctx.resume();
        this.master.gain.setTargetAtTime(0.55, this.ctx.currentTime, 0.3);
      }
    }

    playBreath() {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(329.63, now + 0.45);
      osc.frequency.exponentialRampToValueAtTime(293.66, now + 1.4);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.55);
    }

    playJadeChime() {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      [880, 1318.5].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.linearRampToValueAtTime(0.055, now + idx * 0.09 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 1.1);
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 1.15);
      });
    }

    playThunder() {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 1.1);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(75, now + 1.1);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 1.35);
    }

    playTempleBell(ascended = false) {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      const freqs = ascended ? [196, 293.66, 392, 587.33] : [220, 329.63, 440];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.12 : 0.06, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + (ascended ? 3.8 : 2.5));
        osc.connect(gain);
        gain.connect(this.master);
        osc.start(now);
        osc.stop(now + (ascended ? 3.9 : 2.6));
      });
    }

    playWarning() {
      if (!this.enabled || !this.ensureContext()) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.55);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.65);
    }
  }

  const freeze = TSTD.Security ? TSTD.Security.deepFreeze : Object.freeze;
  freeze(PENTATONIC);
  freeze(SANCTUARY_TONE);
  Object.freeze(ZenAudioEngine.prototype);
  TSTD.ZenAudio = Object.freeze(ZenAudioEngine);
})(window);
