import confetti from 'canvas-confetti';

const GOLD_PALETTE = ['#f5df98', '#dfba5b', '#fff3cf', '#d48aa0', '#b88628', '#f9d7e0'];

export function fireGoldenConfetti(intensity: 'soft' | 'celebration' | 'finale' = 'celebration') {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  if (intensity === 'soft') {
    confetti({
      particleCount: 45,
      spread: 68,
      origin: { y: 0.62 },
      colors: GOLD_PALETTE,
      ticks: 180,
      gravity: 0.85,
      scalar: 0.95,
    });
    return;
  }

  const bursts = intensity === 'finale' ? 4 : 2;
  for (let i = 0; i < bursts; i++) {
    window.setTimeout(() => {
      confetti({
        particleCount: intensity === 'finale' ? 70 : 55,
        angle: 60,
        spread: 62,
        origin: { x: 0.08, y: 0.68 },
        colors: GOLD_PALETTE,
        ticks: 220,
        gravity: 0.82,
        scalar: 1.05,
      });
      confetti({
        particleCount: intensity === 'finale' ? 70 : 55,
        angle: 120,
        spread: 62,
        origin: { x: 0.92, y: 0.68 },
        colors: GOLD_PALETTE,
        ticks: 220,
        gravity: 0.82,
        scalar: 1.05,
      });
    }, i * 380);
  }

  confetti({
    particleCount: intensity === 'finale' ? 90 : 65,
    spread: 110,
    startVelocity: 36,
    origin: { x: 0.5, y: 0.45 },
    colors: GOLD_PALETTE,
    ticks: 240,
    gravity: 0.78,
  });
}

/**
 * Lush procedural Web Audio "Happy Birthday" piano & bell-harp arrangement
 * in F major with warm chordal accompaniment.
 */
interface MelodyNote {
  freq: number;
  beats: number;
  /** Optional warm left-hand chord frequencies played softly under the melody */
  chord?: number[];
}

// Expressive waltz-feel "Happy Birthday" in F major with warm piano/harp harmonies
const BIRTHDAY_MELODY: MelodyNote[] = [
  // Phrase 1: Happy birthday to you
  { freq: 261.63, beats: 0.75 }, { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1, chord: [174.61, 220.0, 261.63] }, // F maj
  { freq: 261.63, beats: 1 },
  { freq: 349.23, beats: 1, chord: [174.61, 220.0] },
  { freq: 329.63, beats: 2, chord: [130.81, 196.0, 233.08] }, // C7

  // Phrase 2: Happy birthday to you
  { freq: 261.63, beats: 0.75 }, { freq: 261.63, beats: 0.25 },
  { freq: 293.66, beats: 1, chord: [130.81, 196.0, 233.08] }, // C7
  { freq: 261.63, beats: 1 },
  { freq: 392.0, beats: 1, chord: [196.0, 233.08] },
  { freq: 349.23, beats: 2, chord: [174.61, 220.0, 261.63] }, // F maj

  // Phrase 3: Happy birthday dear Sai Vamshitha Ma'am
  { freq: 261.63, beats: 0.75 }, { freq: 261.63, beats: 0.25 },
  { freq: 523.25, beats: 1, chord: [174.61, 261.63, 349.23] }, // F maj octave
  { freq: 440.0, beats: 1 },
  { freq: 349.23, beats: 1, chord: [116.54, 174.61, 233.08] }, // Bb maj
  { freq: 329.63, beats: 1 },
  { freq: 293.66, beats: 1.8, chord: [146.83, 220.0, 293.66] }, // Dm7 warmth

  // Phrase 4: Happy birthday to you!
  { freq: 466.16, beats: 0.75 }, { freq: 466.16, beats: 0.25 },
  { freq: 440.0, beats: 1, chord: [174.61, 220.0, 261.63] }, // F maj
  { freq: 349.23, beats: 1 },
  { freq: 392.0, beats: 1, chord: [130.81, 196.0, 233.08] }, // C7
  { freq: 349.23, beats: 2.8, chord: [174.61, 220.0, 261.63, 349.23] }, // Final lush F maj
];

export const MELODY_TOTAL_BEATS = BIRTHDAY_MELODY.reduce((acc, n) => acc + n.beats, 0);
const BEAT_DURATION_SEC = 0.56;
export const MELODY_TOTAL_DURATION = MELODY_TOTAL_BEATS * BEAT_DURATION_SEC;

export class MusicBoxFallback {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private noteTimer: number | null = null;
  private progressTimer: number | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.6;
  private noteIndex = 0;
  private elapsedSec = 0;
  private lastTickMs = 0;
  private playOnce = false;
  private onProgress?: (current: number, total: number) => void;
  private onComplete?: () => void;

  constructor(
    onProgress?: (current: number, total: number) => void,
    options?: { playOnce?: boolean; onComplete?: () => void }
  ) {
    this.onProgress = onProgress;
    this.playOnce = Boolean(options?.playOnce);
    this.onComplete = options?.onComplete;
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.isMuted ? 0 : this.volume * 0.34;
      this.gainNode.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private playWarmKey(freq: number, durationSec: number, gainScale = 1, shimmer = true) {
    if (!this.ctx || !this.gainNode) return;
    const now = this.ctx.currentTime;

    // Warm soft piano/celesta body
    const fundamental = this.ctx.createOscillator();
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, now);

    const body = this.ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(shimmer ? 2400 : 1100, now);

    const env = this.ctx.createGain();
    const peak = 0.8 * gainScale;
    const release = Math.max(durationSec * 1.9, 1.25);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peak, now + 0.022);
    env.gain.exponentialRampToValueAtTime(peak * 0.38, now + Math.min(durationSec * 0.6, 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, now + release);

    const bodyGain = this.ctx.createGain();
    bodyGain.gain.value = 0.24;

    fundamental.connect(filter);
    body.connect(bodyGain);
    bodyGain.connect(filter);
    filter.connect(env);
    env.connect(this.gainNode);

    fundamental.start(now);
    body.start(now);
    fundamental.stop(now + release + 0.05);
    body.stop(now + release + 0.05);

    // Delicate bell-harp sparkle overtone on melody notes
    if (shimmer) {
      const bell = this.ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, now);
      const bellEnv = this.ctx.createGain();
      const bellRelease = Math.max(durationSec * 1.15, 0.65);
      bellEnv.gain.setValueAtTime(0.0001, now);
      bellEnv.gain.exponentialRampToValueAtTime(0.16 * gainScale, now + 0.014);
      bellEnv.gain.exponentialRampToValueAtTime(0.0001, now + bellRelease);
      bell.connect(bellEnv);
      bellEnv.connect(this.gainNode);
      bell.start(now);
      bell.stop(now + bellRelease + 0.04);
    }
  }

  private scheduleNextNote() {
    if (!this.isPlaying) return;
    const note = BIRTHDAY_MELODY[this.noteIndex];
    const durSec = note.beats * BEAT_DURATION_SEC;

    // Play melody note an octave warmer on top + gentle chordal piano harmony below
    this.playWarmKey(note.freq, durSec, 1.0, true);
    if (note.chord) {
      note.chord.forEach((cf, idx) => {
        // Gentle rolled harp feel (slight stagger of 32ms per chord note)
        window.setTimeout(() => {
          if (this.isPlaying) {
            this.playWarmKey(cf, durSec * 1.45, 0.34, false);
          }
        }, idx * 32);
      });
    }

    const isLastNote = this.noteIndex === BIRTHDAY_MELODY.length - 1;
    this.noteIndex += 1;

    if (isLastNote && this.playOnce) {
      // Let final chord blossom cleanly, then stop automatically
      this.noteTimer = window.setTimeout(() => {
        this.pause();
        this.onProgress?.(MELODY_TOTAL_DURATION, MELODY_TOTAL_DURATION);
        this.onComplete?.();
      }, Math.max(durSec * 1450, 1800));
      return;
    }

    if (this.noteIndex >= BIRTHDAY_MELODY.length) {
      this.noteIndex = 0;
      this.elapsedSec = 0;
    }

    this.noteTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, durSec * 1000);
  }

  start() {
    if (this.isPlaying) return;
    try {
      this.ensureContext();
    } catch {
      return;
    }
    this.isPlaying = true;
    this.lastTickMs = performance.now();
    this.scheduleNextNote();

    this.progressTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      const now = performance.now();
      this.elapsedSec = Math.min(
        MELODY_TOTAL_DURATION,
        this.elapsedSec + (now - this.lastTickMs) / 1000
      );
      this.lastTickMs = now;
      this.onProgress?.(this.elapsedSec, MELODY_TOTAL_DURATION);
    }, 150);
  }

  pause() {
    this.isPlaying = false;
    if (this.noteTimer !== null) {
      window.clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  setVolume(vol: number) {
    this.volume = vol;
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume * 0.34,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(
        this.isMuted ? 0 : this.volume * 0.34,
        this.ctx.currentTime,
        0.05
      );
    }
  }

  seek(timeSec: number) {
    const clamped = Math.max(0, Math.min(timeSec, MELODY_TOTAL_DURATION));
    let running = 0;
    for (let i = 0; i < BIRTHDAY_MELODY.length; i++) {
      const noteDur = BIRTHDAY_MELODY[i].beats * BEAT_DURATION_SEC;
      if (clamped < running + noteDur) {
        this.noteIndex = i;
        break;
      }
      running += noteDur;
    }
    this.elapsedSec = clamped;
    this.onProgress?.(this.elapsedSec, MELODY_TOTAL_DURATION);
  }

  destroy() {
    this.pause();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.gainNode = null;
    }
  }
}

export function stopBirthdaySpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancellation errors
    }
  }
}

/** Pre-loads available speech voices so the sweetest melodious voice is ready on tap */
export function preloadSpeechVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.getVoices();
  } catch {
    // Ignore errors
  }
}

function pickSweetMelodiousVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  if (voices.length === 0) return undefined;

  // Score voices favoring warm, sweet, natural female English voices (Indian English first)
  const score = (v: SpeechSynthesisVoice): number => {
    let s = 0;
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    if (!lang.startsWith('en')) return -100;

    if (/en[-_]in/.test(lang)) s += 45;
    else if (/en[-_]gb/.test(lang)) s += 26;
    else if (/en[-_]us/.test(lang)) s += 20;

    if (/natural|neural|online|enhanced|premium/.test(name)) s += 35;
    if (/neerja|heera|priya|aditi|kavya|veena|raveena|samantha|victoria|serena|moira|tessa|karen|fiona|aria|jenny|sonia|libby|google uk english female|zira/.test(name)) {
      s += 40;
    }
    if (/female|woman/.test(name)) s += 18;
    if (/male|david|mark|george|ravi|prabhat|ryan|guy|daniel/.test(name)) s -= 40;
    return s;
  };

  const ranked = [...voices].sort((a, b) => score(b) - score(a));
  return score(ranked[0]) > 0 ? ranked[0] : voices.find((v) => /^en/i.test(v.lang));
}

export function speakBirthdayWish(
  text = "Happy Birthday, Sai Vamshitha Ma'am! May your life always shine with happiness and smiles.",
  onEnd?: () => void
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    // Gentle, soft, sweet melodic pacing
    utterance.rate = 0.84;
    utterance.pitch = 1.12;
    utterance.volume = 1;

    const best = pickSweetMelodiousVoice(window.speechSynthesis.getVoices());
    if (best) {
      utterance.voice = best;
      utterance.lang = best.lang;
    }

    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}
