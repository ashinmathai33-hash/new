import { AlarmSoundId } from '../../types';
import { getCustomAlarmSound } from './customAudioStorage';

export const BUILTIN_ALARM_SOUNDS: { id: Exclude<AlarmSoundId, 'custom'>; label: string; desc: string }[] = [
  { id: 'gentle_chime', label: 'Gentle Chime (Default)', desc: 'Soft harmonic C-E-G morning chime' },
  { id: 'sunrise_arpeggio', label: 'Sunrise Melody', desc: 'Calm 4-note ascending tone' },
  { id: 'warm_pulse', label: 'Warm Hostel Pulse', desc: 'Low-volume warm tone for quiet rooms' },
  { id: 'soft_bell', label: 'Soft Bell', desc: 'Smooth sustained bell decay' }
];

class AlarmAudioPlayer {
  private audioCtx: AudioContext | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.audioCtx) this.audioCtx = new Ctx();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public unlock(): void {
    this.getCtx();
  }

  public playBuiltIn(soundId: AlarmSoundId, gainLevel: number = 0.25): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const clamped = Math.max(0.02, Math.min(0.6, gainLevel));
    const notes =
      soundId === 'sunrise_arpeggio'
        ? [523.25, 659.25, 783.99, 1046.5]
        : soundId === 'warm_pulse'
        ? [392.0, 493.88]
        : soundId === 'soft_bell'
        ? [587.33, 880.0]
        : [523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.22;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = soundId === 'soft_bell' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(clamped, start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.95);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }

  public async startCustomLoop(volume: number = 0.35): Promise<boolean> {
    this.stop();
    const record = await getCustomAlarmSound();
    if (!record) return false;

    try {
      const url = URL.createObjectURL(record.blob);
      this.objectUrl = url;
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = Math.max(0.05, Math.min(1, volume));
      this.htmlAudio = audio;
      await audio.play();
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  public setLoopVolume(volume: number): void {
    if (this.htmlAudio) {
      this.htmlAudio.volume = Math.max(0.05, Math.min(1, volume));
    }
  }

  public async preview(soundId: AlarmSoundId): Promise<void> {
    this.stop();
    if (soundId === 'custom') {
      const started = await this.startCustomLoop(0.5);
      if (started) return;
    }
    this.playBuiltIn(soundId, 0.3);
  }

  public stop(): void {
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.currentTime = 0;
      } catch {}
      this.htmlAudio = null;
    }
    if (this.objectUrl) {
      try {
        URL.revokeObjectURL(this.objectUrl);
      } catch {}
      this.objectUrl = null;
    }
  }
}

export const alarmAudioPlayer = new AlarmAudioPlayer();
