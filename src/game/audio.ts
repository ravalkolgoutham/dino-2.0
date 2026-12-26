import type { SoundEvent } from './types';

class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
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
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const pitch = event.pitchScale ?? 1;

    switch (event.type) {
      case 'jump':
        this.sweepTone('triangle', 250 * pitch, 540 * pitch, 0.14, 0.16, now);
        break;
      case 'land':
        this.sweepTone('sine', 160 * pitch, 62 * pitch, 0.09, 0.14, now);
        break;
      case 'duck':
        this.sweepTone('triangle', 280, 140, 0.09, 0.09, now);
        break;
      case 'pickup':
        this.sweepTone('sine', 580 * pitch, 820 * pitch, 0.09, 0.13, now);
        this.sweepTone('sine', 870 * pitch, 1140 * pitch, 0.11, 0.11, now + 0.055);
        break;
      case 'fruit':
        this.sweepTone('triangle', 520, 740, 0.08, 0.13, now);
        this.sweepTone('triangle', 660, 920, 0.09, 0.12, now + 0.06);
        this.sweepTone('sine', 990, 1320, 0.18, 0.12, now + 0.12);
        break;
      case 'shield':
        this.sweepTone('sine', 360, 680, 0.16, 0.14, now);
        this.sweepTone('triangle', 540, 1020, 0.22, 0.11, now + 0.07);
        break;
      case 'shieldSmash':
        this.sweepTone('square', 420, 160, 0.11, 0.11, now);
        this.sweepTone('sine', 640, 960, 0.14, 0.1, now + 0.03);
        break;
      case 'milestone':
        this.sweepTone('triangle', 523, 523, 0.08, 0.11, now);
        this.sweepTone('triangle', 659, 659, 0.08, 0.11, now + 0.075);
        this.sweepTone('triangle', 784, 988, 0.16, 0.12, now + 0.15);
        break;
      case 'stumble':
        this.sweepTone('sawtooth', 190, 78, 0.22, 0.15, now);
        this.sweepTone('square', 110, 65, 0.16, 0.08, now + 0.04);
        break;
      case 'countdown':
        this.sweepTone('triangle', 420 * pitch, 420 * pitch, 0.11, 0.11, now);
        break;
      case 'go':
        this.sweepTone('triangle', 587, 880, 0.22, 0.16, now);
        break;
      case 'gameover':
        this.sweepTone('sawtooth', 290, 210, 0.18, 0.13, now);
        this.sweepTone('sawtooth', 210, 130, 0.26, 0.13, now + 0.16);
        this.sweepTone('triangle', 120, 62, 0.34, 0.14, now + 0.34);
        break;
    }
  }

  playUiClick(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.sweepTone('sine', 520, 660, 0.06, 0.07, this.ctx.currentTime);
  }

  playUnlock(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.sweepTone('triangle', 523, 523, 0.07, 0.1, now);
    this.sweepTone('triangle', 659, 659, 0.07, 0.1, now + 0.06);
    this.sweepTone('triangle', 784, 784, 0.08, 0.1, now + 0.12);
    this.sweepTone('sine', 1046, 1046, 0.22, 0.12, now + 0.18);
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
}

export const gameAudio = new GameAudio();
