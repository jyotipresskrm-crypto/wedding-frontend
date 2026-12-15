// Lightweight Web Audio API romantic instrumental arpeggio generator.
// Requires zero external audio files and works reliably offline & online.

let audioCtx: AudioContext | null = null;
let intervalId: number | null = null;
let stepIndex = 0;

// Soft romantic wedding chord progression (Cmaj9 -> Am9 -> Fmaj9 -> G6)
const PROGRESSION: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
  [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
  [196.0, 246.94, 293.66, 329.63, 392.0], // G6
];

function playWarmNote(ctx: AudioContext, freq: number, durationSec = 2.6): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1100, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.035, now + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

export function startRomanticMusic(): void {
  if (typeof window === "undefined") return;
  if (intervalId !== null) return;

  const AudioContextClass =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) return;

  if (!audioCtx || audioCtx.state === "closed") {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }

  const tick = () => {
    if (!audioCtx || audioCtx.state !== "running") return;
    const chordIndex = Math.floor(stepIndex / 5) % PROGRESSION.length;
    const noteIndex = stepIndex % 5;
    const chord = PROGRESSION[chordIndex];
    const freq = chord?.[noteIndex];
    if (freq) {
      playWarmNote(audioCtx, freq);
    }
    stepIndex += 1;
  };

  tick();
  intervalId = window.setInterval(tick, 750);
}

export function stopRomanticMusic(): void {
  if (intervalId !== null) {
    window.clearInterval(intervalId);
    intervalId = null;
  }
  if (audioCtx && audioCtx.state === "running") {
    void audioCtx.suspend();
  }
}
