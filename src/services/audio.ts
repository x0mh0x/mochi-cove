import type { TimeOfDay } from "../types/game";

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientTimer: number | null = null;
  private step = 0;
  private muted = false;
  private timeOfDay: TimeOfDay = "morning";

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStartAmbient(muted: boolean, timeOfDay: TimeOfDay): void {
    this.muted = muted;
    this.timeOfDay = timeOfDay;
    this.ensureContext();
    if (this.ambientTimer === null) {
      this.ambientTimer = window.setInterval(() => {
        if (!this.muted && document.visibilityState === "visible") {
          this.playAmbientNote();
        }
      }, 2200);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public setTimeOfDay(timeOfDay: TimeOfDay): void {
    this.timeOfDay = timeOfDay;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = "sine",
    volume = 0.08,
    delay = 0,
    slideToFreq?: number,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playAmbientNote(): void {
    const scales: Record<TimeOfDay, number[]> = {
      morning: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5], // C major pentatonic
      sunset: [440.0, 523.25, 587.33, 659.25, 783.99, 880.0], // Warm A minor/C6
      starlight: [392.0, 493.88, 587.33, 659.25, 739.99, 987.77], // Dreamy Lydian/Gmaj7
    };
    const pattern = [0, 2, 4, 3, 5, 2, 1, 4];
    const scale = scales[this.timeOfDay];
    const idx = pattern[this.step % pattern.length];
    this.step += 1;

    const baseFreq = scale[idx];
    this.tone(baseFreq, 1.3, "sine", 0.026, 0);
    if (this.step % 2 === 0) {
      this.tone(baseFreq * 0.5, 1.6, "triangle", 0.016, 0.08);
    }
  }

  public playPickup(): void {
    this.tone(587.33, 0.14, "sine", 0.09, 0, 783.99);
    this.tone(880.0, 0.18, "triangle", 0.07, 0.07);
  }

  public playJump(): void {
    this.tone(280, 0.15, "sine", 0.065, 0, 480);
  }

  public playGlide(): void {
    this.tone(440, 0.25, "triangle", 0.04, 0, 560);
  }

  public playCraft(): void {
    this.tone(523.25, 0.14, "triangle", 0.08, 0);
    this.tone(659.25, 0.14, "triangle", 0.08, 0.09);
    this.tone(783.99, 0.24, "sine", 0.09, 0.18);
  }

  public playHeartUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.24, "sine", 0.08, i * 0.08);
    });
  }

  public playDialogueBlip(): void {
    const jitter = 460 + Math.random() * 90;
    this.tone(jitter, 0.07, "sine", 0.035, 0);
  }

  public playShutter(): void {
    this.tone(920, 0.06, "square", 0.04, 0, 340);
    this.tone(1180, 0.09, "sine", 0.05, 0.05);
  }

  public playPlace(): void {
    this.tone(392, 0.11, "triangle", 0.08, 0, 523.25);
  }

  public playSplash(): void {
    this.tone(320, 0.16, "sine", 0.08, 0, 170);
    this.tone(480, 0.12, "triangle", 0.05, 0.05, 220);
  }

  public playBite(): void {
    this.tone(740, 0.09, "sine", 0.09, 0, 987.77);
    this.tone(987.77, 0.12, "sine", 0.09, 0.09);
  }

  public playCatch(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.tone(freq, 0.2, "triangle", 0.085, i * 0.065);
    });
  }

  public playNetSwing(): void {
    this.tone(340, 0.11, "triangle", 0.06, 0, 540);
  }

  public playRingBoost(ringIdx: number): void {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[ringIdx % scale.length];
    this.tone(base, 0.18, "sine", 0.09, 0, base * 1.25);
    this.tone(base * 1.5, 0.22, "triangle", 0.065, 0.06);
  }

  public playBellChime(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this.tone(n, 0.55, "sine", 0.095, i * 0.11);
    });
  }

  public playTeleport(): void {
    this.tone(440, 0.18, "sine", 0.07, 0, 880);
    this.tone(659.25, 0.24, "triangle", 0.06, 0.07, 1318.5);
  }
}

export const cozyAudio = new CozyAudioEngine();
