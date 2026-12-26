// Web Audio API synthesizer for gentle Adzan reminder chimes & ambient maqam audio preview fallback.
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a gentle, dignified Hijaz-inspired chime to announce prayer time (Adzan reminder).
 */
export function playAdzanReminderChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Hijaz maqam notes (D4, Eb4, F#4, G4, A4)
  const notes = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 293.66];
  const durations = [0.55, 0.55, 0.65, 0.5, 0.9, 0.5, 0.6, 1.4];

  let offset = 0;
  notes.forEach((freq, idx) => {
    const dur = durations[idx];
    const osc = ctx.createOscillator();
    const oscHarm = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + offset);
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(freq * 2, now + offset);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now + offset);

    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.14, now + offset + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.04, now + offset);

    osc.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + offset);
    oscHarm.start(now + offset);
    osc.stop(now + offset + dur + 0.05);
    oscHarm.stop(now + offset + dur + 0.05);

    offset += dur * 0.85;
  });
}

export class AmbientMaqamPlayer {
  private timer: number | null = null;
  private isPlaying = false;
  private volume = 0.6;
  private step = 0;
  private category: string = 'sholawat';

  start(category: string, volume: number): void {
    this.stop();
    this.category = category;
    this.volume = volume;
    this.isPlaying = true;
    this.step = 0;
    this.triggerNote();
    this.timer = window.setInterval(() => {
      if (!this.isPlaying) return;
      this.triggerNote();
    }, 1850);
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  stop(): void {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private triggerNote(): void {
    const ctx = getAudioContext();
    if (!ctx) return;

    const scales: Record<string, number[]> = {
      sholawat: [293.66, 329.63, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63],
      murottal: [261.63, 293.66, 311.13, 392.0, 440.0, 392.0, 311.13, 293.66],
      adzan: [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 293.66],
      doa: [246.94, 293.66, 329.63, 369.99, 440.0, 369.99, 329.63, 293.66],
    };
    const scale = scales[this.category] || scales.sholawat;
    const freq = scale[this.step % scale.length];
    this.step += 1;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const drone = ctx.createOscillator();
    const gain = ctx.createGain();
    const droneGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    drone.type = 'sine';
    drone.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, now);

    const peak = Math.max(0.005, 0.085 * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.exponentialRampToValueAtTime(peak * 0.45, now + 0.45);
    droneGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);

    osc.connect(filter);
    drone.connect(droneGain);
    droneGain.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    drone.start(now);
    osc.stop(now + 2.05);
    drone.stop(now + 2.05);
  }
}

export function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
