// Beep via Web Audio API - no audio files needed

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function beep(frequency: number, startTime: number, duration: number) {
  const ctx = getContext();
  if (!ctx) return;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.3, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

// Triple rising beep when the rest timer finishes
export function playTimerDone() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  beep(660, now, 0.15);
  beep(880, now + 0.2, 0.15);
  beep(1100, now + 0.4, 0.3);
}

// Short tick at the final seconds (optional, subtle)
export function playTick() {
  const ctx = getContext();
  if (!ctx) return;
  beep(440, ctx.currentTime, 0.08);
}

// Unlock audio on first user gesture (mobile browsers require it)
export function unlockAudio() {
  getContext();
}