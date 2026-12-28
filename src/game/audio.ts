import {
  clampVolume,
  computeAmbientMix,
  DEFAULT_AMBIENT_VOLUME,
  getEffectiveGain,
  type AmbientMix,
} from './audioPrefs';
import type { SoundEvent } from './types';

class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sfxVolume = 1;
  private musicVolume = 1;
  private ambientVolume = DEFAULT_AMBIENT_VOLUME;
  private lastPreviewAt = 0;
  private lastAmbientPreviewAt = 0;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicIntensity = 0; // 0 calm -> 1 intense danger
  private musicRiding = false;
  private musicActive = false;
  private ambientActive = false;
  private ambientWantActive = false;
  private ambientBuffer: AudioBuffer | null = null;
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private currentAmbientMix: AmbientMix = computeAmbientMix('clear', 0, 'canyon');

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
      this.stopAmbient();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = clampVolume(volume);
  }

  getSfxVolume(): number {
    return this.sfxVolume;
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = clampVolume(volume);
    if (this.musicVolume <= 0) {
      this.stopMusic();
    }
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  setAmbientVolume(volume: number): void {
    this.ambientVolume = clampVolume(volume, DEFAULT_AMBIENT_VOLUME);
    if (this.ambientVolume <= 0) {
      this.stopAmbient();
      return;
    }
    this.applyAmbientGain();
  }

  getAmbientVolume(): number {
    return this.ambientVolume;
  }

  setAmbientEnvironment(
    weatherKind: 'clear' | 'dust' | 'ash',
    weatherIntensity: number,
    terrainId: string
  ): void {
    const next = computeAmbientMix(weatherKind, weatherIntensity, terrainId);
    const prev = this.currentAmbientMix;
    this.currentAmbientMix = next;
    if (
      this.ambientWantActive &&
      !this.ambientActive &&
      !this.muted &&
      this.ambientVolume > 0 &&
      this.ctx?.state === 'running'
    ) {
      this.startAmbient();
      return;
    }
    if (
      !this.ambientActive ||
      !this.ctx ||
      !this.ambientFilter ||
      !this.ambientGain
    ) {
      return;
    }
    const freqDelta = Math.abs(next.frequency - prev.frequency);
    const gainDelta = Math.abs(next.gain - prev.gain);
    if (
      next.profile === prev.profile &&
      freqDelta < 8 &&
      gainDelta < 0.004
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    try {
      this.ambientFilter.type = next.filterType;
      this.ambientFilter.frequency.setTargetAtTime(next.frequency, now, 0.35);
      this.ambientFilter.Q.setTargetAtTime(next.q, now, 0.35);
      this.applyAmbientGain();
    } catch {
      // Ignore Web Audio scheduling issues
    }
  }

  private applyAmbientGain(): void {
    if (!this.ctx || !this.ambientGain) return;
    const g = getEffectiveGain(this.ambientVolume, this.muted);
    const target = this.ambientActive ? this.currentAmbientMix.gain * g : 0;
    try {
      this.ambientGain.gain.setTargetAtTime(Math.max(0, target), this.ctx.currentTime, 0.25);
    } catch {
      // Ignore scheduling errors
    }
  }

  private ensureAmbientBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.ambientBuffer) return this.ambientBuffer;
    try {
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * 2.5));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Warm pink-ish smoothed noise for gentle, non-harsh wind & snow ambience
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.04) * 1.4));
      }
      this.ambientBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  startAmbient(): void {
    if (this.muted || this.ambientVolume <= 0) return;
    this.ambientWantActive = true;
    if (this.ambientActive) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const buffer = this.ensureAmbientBuffer();
    if (!buffer) return;
    try {
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = this.currentAmbientMix.filterType;
      filter.frequency.value = this.currentAmbientMix.frequency;
      filter.Q.value = this.currentAmbientMix.q;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start();

      this.ambientSource = source;
      this.ambientFilter = filter;
      this.ambientGain = gain;
      this.ambientActive = true;
      this.applyAmbientGain();
    } catch {
      this.ambientActive = false;
    }
  }

  stopAmbient(): void {
    this.ambientWantActive = false;
    this.ambientActive = false;
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        // Already stopped
      }
      this.ambientSource = null;
    }
    if (this.ambientFilter) {
      try {
        this.ambientFilter.disconnect();
      } catch {
        // Ignore
      }
      this.ambientFilter = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        // Ignore
      }
      this.ambientGain = null;
    }
  }

  playAmbientPreview(): void {
    const g = getEffectiveGain(this.ambientVolume, this.muted);
    if (g <= 0) return;
    const nowMs = Date.now();
    if (nowMs - this.lastAmbientPreviewAt < 180) return;
    this.lastAmbientPreviewAt = nowMs;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const buffer = this.ensureAmbientBuffer();
    if (!buffer) return;
    try {
      const now = this.ctx.currentTime;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(860, now + 0.22);
      filter.Q.value = 1.2;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09 * g, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      source.start(now);
      source.stop(now + 0.3);
    } catch {
      // Ignore scheduling errors
    }
  }

  setMusicIntensity(closeness: number, isRiding: boolean, rage: number): void {
    const raw = Math.max(closeness, rage / 100);
    this.musicIntensity = Math.max(0, Math.min(1, raw));
    this.musicRiding = isRiding;
  }

  startMusic(): void {
    if (this.muted || this.musicVolume <= 0 || this.musicActive) return;
    if (typeof window === 'undefined') return;
    this.musicActive = true;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => {
      this.tickMusic();
    }, 155);
  }

  stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tickMusic(): void {
    const musicGain = getEffectiveGain(this.musicVolume, this.muted);
    if (!this.musicActive || musicGain <= 0 || !this.ctx || this.ctx.state !== 'running') {
      return;
    }
    const now = this.ctx.currentTime;
    const step = this.musicStep % 16;
    this.musicStep = (this.musicStep + 1) % 16;

    // Skip every other off-beat note when intensity is low to feel breezy & warm
    const intensity = this.musicIntensity;
    if (!this.musicRiding && intensity < 0.35 && step % 2 === 1) {
      return;
    }

    if (this.musicRiding) {
      // Bright heroic ride groove (C major pentatonic + driving pulse)
      const bassNotes = [130.8, 130.8, 164.8, 196.0, 146.8, 146.8, 174.6, 196.0];
      const leadNotes = [523.3, 0, 659.3, 587.3, 659.3, 784.0, 659.3, 0];
      if (step % 2 === 0) {
        this.sweepTone('triangle', bassNotes[(step / 2) % bassNotes.length], bassNotes[(step / 2) % bassNotes.length] * 0.98, 0.14, 0.045 * musicGain, now);
      }
      const lead = leadNotes[step % leadNotes.length];
      if (lead > 0) {
        this.sweepTone('sine', lead, lead * 1.005, 0.12, 0.032 * musicGain, now);
      }
      if (step % 4 === 0) {
        this.sweepTone('sine', 120, 48, 0.09, 0.06 * musicGain, now);
      }
      return;
    }

    // Canyon bass groove (D minor / Dorian adventurous prehistoric pulse)
    const calmBass = [146.8, 0, 146.8, 0, 174.6, 0, 196.0, 0, 146.8, 0, 130.8, 0, 110.0, 0, 130.8, 0];
    const tenseBass = [146.8, 146.8, 174.6, 146.8, 196.0, 174.6, 164.8, 146.8, 146.8, 146.8, 220.0, 196.0, 174.6, 164.8, 146.8, 130.8];
    const bassFreq = intensity >= 0.55 ? tenseBass[step] : calmBass[step];
    if (bassFreq > 0) {
      const bassType: OscillatorType = intensity >= 0.72 ? 'sawtooth' : 'triangle';
      const bassVol = (0.028 + intensity * 0.024) * musicGain;
      this.sweepTone(bassType, bassFreq, bassFreq * 0.97, 0.13, bassVol, now);
    }

    // Tribal tom / kick heartbeat that speeds up as the T-Rex closes in
    if (step % 4 === 0 || (intensity >= 0.55 && step % 4 === 2)) {
      this.sweepTone('sine', 112 + intensity * 26, 44, 0.085, (0.04 + intensity * 0.035) * musicGain, now);
    }

    // Marimba-like canyon melody accents
    const melody = [293.7, 0, 349.2, 440.0, 0, 392.0, 349.2, 0, 293.7, 0, 440.0, 523.3, 440.0, 0, 392.0, 329.6];
    const mFreq = melody[step];
    if (mFreq > 0 && (step % 2 === 0 || intensity >= 0.45)) {
      this.sweepTone('sine', mFreq, mFreq * 1.002, 0.1, (0.02 + intensity * 0.015) * musicGain, now);
    }

    // High tension shaker / tick pulse when Rex is dangerously near
    if (intensity >= 0.62 && step % 2 === 1) {
      this.sweepTone('square', 980 + intensity * 380, 620, 0.035, (0.012 + (intensity - 0.62) * 0.025) * musicGain, now);
    }
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Audio unavailable
    }
  }

  play(event: SoundEvent): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0 || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitch = event.pitchScale ?? 1;

    switch (event.type) {
      case 'jump':
        this.sweepTone('triangle', 250 * pitch, 540 * pitch, 0.14, 0.16 * g, now);
        break;
      case 'land':
        this.sweepTone('sine', 160 * pitch, 62 * pitch, 0.09, 0.14 * g, now);
        break;
      case 'duck':
        this.sweepTone('triangle', 280, 140, 0.09, 0.09 * g, now);
        break;
      case 'pickup':
        this.sweepTone('sine', 580 * pitch, 820 * pitch, 0.09, 0.13 * g, now);
        this.sweepTone('sine', 870 * pitch, 1140 * pitch, 0.11, 0.11 * g, now + 0.055);
        break;
      case 'fruit':
        this.sweepTone('triangle', 520, 740, 0.08, 0.13 * g, now);
        this.sweepTone('triangle', 660, 920, 0.09, 0.12 * g, now + 0.06);
        this.sweepTone('sine', 990, 1320, 0.18, 0.12 * g, now + 0.12);
        break;
      case 'shield':
        this.sweepTone('sine', 360, 680, 0.16, 0.14 * g, now);
        this.sweepTone('triangle', 540, 1020, 0.22, 0.11 * g, now + 0.07);
        break;
      case 'magnet':
        this.sweepTone('sine', 440, 660, 0.1, 0.11 * g, now);
        this.sweepTone('sine', 660, 880, 0.14, 0.12 * g, now + 0.07);
        break;
      case 'rocket':
        this.sweepTone('sawtooth', 180, 740, 0.28, 0.14 * g, now);
        this.sweepTone('triangle', 440, 1180, 0.22, 0.12 * g, now + 0.08);
        break;
      case 'heart':
        this.sweepTone('sine', 523, 659, 0.12, 0.14 * g, now);
        this.sweepTone('sine', 659, 1046, 0.2, 0.14 * g, now + 0.08);
        break;
      case 'clock':
        this.sweepTone('triangle', 840, 420, 0.18, 0.12 * g, now);
        this.sweepTone('sine', 520, 310, 0.22, 0.12 * g, now + 0.09);
        break;
      case 'shieldSmash':
        this.sweepTone('square', 420, 160, 0.11, 0.11 * g, now);
        this.sweepTone('sine', 640, 960, 0.14, 0.1 * g, now + 0.03);
        break;
      case 'milestone':
        this.sweepTone('triangle', 523, 523, 0.08, 0.11 * g, now);
        this.sweepTone('triangle', 659, 659, 0.08, 0.11 * g, now + 0.075);
        this.sweepTone('triangle', 784, 988, 0.16, 0.12 * g, now + 0.15);
        break;
      case 'stumble':
        this.sweepTone('sawtooth', 190, 78, 0.22, 0.15 * g, now);
        this.sweepTone('square', 110, 65, 0.16, 0.08 * g, now + 0.04);
        break;
      case 'roar':
        this.sweepTone('sawtooth', 148, 70, 0.36, 0.15 * g, now);
        this.sweepTone('square', 96, 56, 0.32, 0.09 * g, now + 0.04);
        // Echo canyon tail reflections
        this.sweepTone('sawtooth', 142, 68, 0.28, 0.065 * g, now + 0.23);
        this.sweepTone('triangle', 136, 66, 0.22, 0.032 * g, now + 0.43);
        break;
      case 'nearMiss':
        this.sweepTone('triangle', 680, 1080, 0.12, 0.11 * g, now);
        break;
      case 'fossil':
        this.sweepTone('triangle', 494, 659, 0.1, 0.13 * g, now);
        this.sweepTone('sine', 740, 988, 0.14, 0.12 * g, now + 0.06);
        break;
      case 'rideStart':
        this.sweepTone('sawtooth', 220, 440, 0.18, 0.13 * g, now);
        this.sweepTone('triangle', 440, 880, 0.24, 0.14 * g, now + 0.1);
        this.sweepTone('sine', 659, 1318, 0.28, 0.12 * g, now + 0.18);
        break;
      case 'countdown':
        this.sweepTone('triangle', 420 * pitch, 420 * pitch, 0.11, 0.11 * g, now);
        break;
      case 'go':
        this.sweepTone('triangle', 587, 880, 0.22, 0.16 * g, now);
        break;
      case 'geyser':
        this.sweepTone('sawtooth', 140 * pitch, 72 * pitch, 0.22, 0.085 * g, now);
        this.sweepTone('triangle', 220 * pitch, 110 * pitch, 0.18, 0.065 * g, now + 0.04);
        break;
      case 'iceSlide':
        this.sweepTone('sine', 784, 1175, 0.1, 0.095 * g, now);
        this.sweepTone('triangle', 1046, 1568, 0.14, 0.08 * g, now + 0.055);
        break;
      case 'rideVehicle':
        this.sweepTone('triangle', 330, 523, 0.09, 0.13 * g, now);
        this.sweepTone('triangle', 523, 784, 0.11, 0.13 * g, now + 0.065);
        this.sweepTone('sine', 784, 1175, 0.18, 0.11 * g, now + 0.125);
        break;
      case 'vehicleWipeout':
        this.sweepTone('sawtooth', 420, 150, 0.18, 0.11 * g, now);
        this.sweepTone('triangle', 260, 95, 0.22, 0.09 * g, now + 0.06);
        break;
      case 'slam':
        this.sweepTone('triangle', 190, 46, 0.22, 0.2 * g, now);
        this.sweepTone('sawtooth', 120, 40, 0.14, 0.11 * g, now + 0.02);
        this.sweepTone('sine', 420, 180, 0.12, 0.06 * g, now);
        break;
      case 'spring':
        this.sweepTone('sine', 240 * pitch, 720 * pitch, 0.14, 0.16 * g, now);
        this.sweepTone('triangle', 360 * pitch, 980 * pitch, 0.18, 0.11 * g, now + 0.05);
        this.sweepTone('sine', 520 * pitch, 1180 * pitch, 0.14, 0.06 * g, now + 0.1);
        break;
      case 'gameover':
        this.sweepTone('sawtooth', 290, 210, 0.18, 0.13 * g, now);
        this.sweepTone('sawtooth', 210, 130, 0.26, 0.13 * g, now + 0.16);
        this.sweepTone('triangle', 120, 62, 0.34, 0.14 * g, now + 0.34);
        break;
    }
  }

  playUiClick(): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.sweepTone('sine', 520, 660, 0.06, 0.07 * g, this.ctx.currentTime);
  }

  playSfxPreview(): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0) return;
    const nowMs = Date.now();
    if (nowMs - this.lastPreviewAt < 110) return;
    this.lastPreviewAt = nowMs;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.sweepTone('sine', 620, 900, 0.085, 0.11 * g, now);
  }

  playUnlock(): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.sweepTone('triangle', 523, 523, 0.07, 0.1 * g, now);
    this.sweepTone('triangle', 659, 659, 0.07, 0.1 * g, now + 0.06);
    this.sweepTone('triangle', 784, 784, 0.08, 0.1 * g, now + 0.12);
    this.sweepTone('sine', 1046, 1046, 0.22, 0.12 * g, now + 0.18);
  }

  private sweepTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    volume: number,
    startTime: number
  ): void {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, startFreq), startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore audio scheduling errors
    }
  }
  playCrateShake(): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const notes = [280, 320, 295, 360];
      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.11);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + i * 0.11 + 0.08);
        gain.gain.setValueAtTime(0.0001, now + i * 0.11);
        gain.gain.linearRampToValueAtTime(0.08 * g, now + i * 0.11 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.09);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.1);
      });
    } catch {
      // Ignore scheduling issues
    }
  }

  playCrateReveal(highRarity: boolean): void {
    const g = getEffectiveGain(this.sfxVolume, this.muted);
    if (g <= 0) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const chord = highRarity ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = highRarity ? 'sine' : 'triangle';
        const t = now + i * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime((highRarity ? 0.11 : 0.09) * g, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (highRarity ? 0.55 : 0.34));
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + (highRarity ? 0.58 : 0.36));
      });
    } catch {
      // Ignore scheduling issues
    }
  }
}

export const gameAudio = new GameAudio();
