/**
 * Procedural chiptune music engine using the Web Audio API.
 *
 * Each decade gets a unique combination of:
 *   - Musical scale & root note
 *   - Tempo (BPM)
 *   - Oscillator waveform (timbre)
 *   - Filter characteristics
 *   - Melody pattern & bass line
 *   - Rhythmic feel
 *
 * No external audio files needed — everything is synthesized in real-time.
 * Short 8-16 bar loops crossfade when the decade changes.
 */

type Waveform = OscillatorType;

interface DecadeProfile {
  name: string;
  bpm: number;
  rootNote: number;
  scale: number[];
  melodyWaveform: Waveform;
  bassWaveform: Waveform;
  padWaveform: Waveform;
  filterFreq: number;
  filterQ: number;
  melodyPattern: number[];
  bassPattern: number[];
  swingAmount: number;
  melodyVolume: number;
  bassVolume: number;
  padVolume: number;
  padChord: number[];
}

// MIDI note to frequency
function mtof(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// ── Decade Profiles ─────────────────────────────────────────

const PROFILES: Record<string, DecadeProfile> = {
  "1950": {
    name: "Post-War Swing",
    bpm: 108,
    rootNote: 60,
    scale: [0, 2, 4, 5, 7, 9, 11],           // Major scale
    melodyWaveform: "triangle",
    bassWaveform: "sine",
    padWaveform: "sine",
    filterFreq: 1200,
    filterQ: 1,
    melodyPattern: [0, 2, 4, 7, 4, 2, 5, 4, 7, 9, 7, 4, 2, 0, -1, 2],
    bassPattern: [0, 0, 4, 4, 5, 5, 4, 4],
    swingAmount: 0.15,
    melodyVolume: 0.08,
    bassVolume: 0.06,
    padVolume: 0.03,
    padChord: [0, 4, 7],
  },
  "1960": {
    name: "Atomic Surf",
    bpm: 132,
    rootNote: 64,
    scale: [0, 2, 3, 5, 7, 8, 10],            // Natural minor
    melodyWaveform: "square",
    bassWaveform: "triangle",
    padWaveform: "sine",
    filterFreq: 2000,
    filterQ: 3,
    melodyPattern: [0, 3, 5, 7, 10, 7, 5, 3, 0, 5, 3, 0, -2, 0, 3, 5],
    bassPattern: [0, 0, 5, 5, 3, 3, 7, 5],
    swingAmount: 0.0,
    melodyVolume: 0.06,
    bassVolume: 0.05,
    padVolume: 0.02,
    padChord: [0, 3, 7],
  },
  "1970": {
    name: "Funky Crisis",
    bpm: 100,
    rootNote: 55,
    scale: [0, 3, 5, 6, 7, 10],               // Blues scale
    melodyWaveform: "sawtooth",
    bassWaveform: "sawtooth",
    padWaveform: "triangle",
    filterFreq: 800,
    filterQ: 5,
    melodyPattern: [0, 3, 5, 7, 10, 7, 6, 5, 3, 0, 3, 5, 7, 5, 3, 0],
    bassPattern: [0, 0, 0, 3, 5, 5, 3, 0],
    swingAmount: 0.12,
    melodyVolume: 0.06,
    bassVolume: 0.07,
    padVolume: 0.02,
    padChord: [0, 3, 7, 10],
  },
  "1980": {
    name: "Neon Synth",
    bpm: 120,
    rootNote: 62,
    scale: [0, 2, 3, 5, 7, 8, 11],            // Harmonic minor
    melodyWaveform: "square",
    bassWaveform: "sawtooth",
    padWaveform: "sawtooth",
    filterFreq: 3000,
    filterQ: 2,
    melodyPattern: [0, 3, 7, 12, 11, 7, 3, 0, 5, 8, 12, 8, 5, 3, 0, -1],
    bassPattern: [0, 0, 0, 0, 5, 5, 3, 3],
    swingAmount: 0.0,
    melodyVolume: 0.06,
    bassVolume: 0.06,
    padVolume: 0.04,
    padChord: [0, 3, 7, 11],
  },
  "1990": {
    name: "Digital Dawn",
    bpm: 115,
    rootNote: 59,
    scale: [0, 2, 4, 7, 9],                   // Major pentatonic
    melodyWaveform: "triangle",
    bassWaveform: "square",
    padWaveform: "sine",
    filterFreq: 1800,
    filterQ: 1.5,
    melodyPattern: [0, 4, 7, 9, 12, 9, 7, 4, 0, 2, 4, 7, 9, 7, 4, 2],
    bassPattern: [0, 0, 7, 7, 4, 4, 2, 0],
    swingAmount: 0.05,
    melodyVolume: 0.06,
    bassVolume: 0.05,
    padVolume: 0.04,
    padChord: [0, 4, 7],
  },
  "2000": {
    name: "Tech Pulse",
    bpm: 128,
    rootNote: 57,
    scale: [0, 2, 3, 5, 7, 10],               // Dorian
    melodyWaveform: "sawtooth",
    bassWaveform: "sawtooth",
    padWaveform: "triangle",
    filterFreq: 2500,
    filterQ: 4,
    melodyPattern: [0, 7, 5, 3, 0, 7, 10, 12, 10, 7, 5, 3, 0, 3, 5, 7],
    bassPattern: [0, 0, 0, 5, 7, 7, 5, 3],
    swingAmount: 0.0,
    melodyVolume: 0.05,
    bassVolume: 0.06,
    padVolume: 0.03,
    padChord: [0, 3, 7, 10],
  },
  "2010": {
    name: "Green Grid",
    bpm: 122,
    rootNote: 64,
    scale: [0, 2, 4, 5, 7, 9, 11],            // Major (Ionian)
    melodyWaveform: "sine",
    bassWaveform: "triangle",
    padWaveform: "sine",
    filterFreq: 1500,
    filterQ: 0.7,
    melodyPattern: [7, 9, 12, 11, 9, 7, 4, 2, 0, 2, 4, 7, 9, 12, 9, 7],
    bassPattern: [0, 0, 4, 4, 5, 5, 7, 4],
    swingAmount: 0.0,
    melodyVolume: 0.06,
    bassVolume: 0.04,
    padVolume: 0.05,
    padChord: [0, 4, 7, 11],
  },
  "2020": {
    name: "Lo-Fi Data",
    bpm: 85,
    rootNote: 58,
    scale: [0, 2, 3, 5, 7, 8, 10],            // Natural minor
    melodyWaveform: "triangle",
    bassWaveform: "sine",
    padWaveform: "sine",
    filterFreq: 900,
    filterQ: 0.5,
    melodyPattern: [0, 3, 7, 5, 3, 0, -2, 0, 3, 5, 8, 7, 5, 3, 0, -2],
    bassPattern: [0, 0, 3, 3, 5, 5, 3, 0],
    swingAmount: 0.1,
    melodyVolume: 0.05,
    bassVolume: 0.04,
    padVolume: 0.06,
    padChord: [0, 3, 7],
  },
  "2030": {
    name: "Fusion Ambient",
    bpm: 95,
    rootNote: 62,
    scale: [0, 2, 4, 6, 7, 9, 11],            // Lydian
    melodyWaveform: "sine",
    bassWaveform: "sine",
    padWaveform: "triangle",
    filterFreq: 1200,
    filterQ: 0.3,
    melodyPattern: [0, 4, 6, 11, 9, 7, 4, 2, 0, 2, 4, 7, 11, 9, 6, 4],
    bassPattern: [0, 0, 0, 4, 7, 7, 4, 0],
    swingAmount: 0.0,
    melodyVolume: 0.05,
    bassVolume: 0.03,
    padVolume: 0.06,
    padChord: [0, 4, 7, 11],
  },
  "2040": {
    name: "Cosmic Horizon",
    bpm: 78,
    rootNote: 60,
    scale: [0, 2, 4, 7, 9],                   // Major pentatonic
    melodyWaveform: "sine",
    bassWaveform: "sine",
    padWaveform: "sine",
    filterFreq: 800,
    filterQ: 0.3,
    melodyPattern: [0, 7, 12, 9, 7, 4, 2, 0, 4, 9, 12, 16, 12, 9, 7, 4],
    bassPattern: [0, 0, 0, 0, 7, 7, 4, 0],
    swingAmount: 0.0,
    melodyVolume: 0.04,
    bassVolume: 0.03,
    padVolume: 0.07,
    padChord: [0, 4, 7, 12],
  },
};

function getDecadeKey(year: number): string {
  const decade = Math.floor(year / 10) * 10;
  return String(Math.max(1950, Math.min(2040, decade)));
}

// ── Music Engine Class ──────────────────────────────────────

export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private melodyOsc: OscillatorNode | null = null;
  private melodyGain: GainNode | null = null;
  private melodyFilter: BiquadFilterNode | null = null;
  private bassOsc: OscillatorNode | null = null;
  private bassGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private padGain: GainNode | null = null;
  private currentDecade: string = "";
  private stepIndex: number = 0;
  private intervalId: ReturnType<typeof setTimeout> | null = null;
  private isPlaying: boolean = false;
  private _volume: number = 0.5;

  get volume(): number {
    return this._volume;
  }

  set volume(v: number) {
    this._volume = Math.max(0, Math.min(1, v));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this._volume, this.ctx!.currentTime, 0.05);
    }
  }

  get playing(): boolean {
    return this.isPlaying;
  }

  /** Initialize the AudioContext (must be called from a user gesture) */
  init(): void {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this._volume;
    this.masterGain.connect(this.ctx.destination);
  }

  /** Start or transition to a new decade's music */
  play(year: number): void {
    if (!this.ctx || !this.masterGain) this.init();
    const decadeKey = getDecadeKey(year);

    if (decadeKey === this.currentDecade && this.isPlaying) return;

    this.stop();
    this.currentDecade = decadeKey;
    this.stepIndex = 0;
    this.isPlaying = true;

    const profile = PROFILES[decadeKey];
    if (!profile || !this.ctx || !this.masterGain) return;

    // -- Melody oscillator + filter
    this.melodyFilter = this.ctx.createBiquadFilter();
    this.melodyFilter.type = "lowpass";
    this.melodyFilter.frequency.value = profile.filterFreq;
    this.melodyFilter.Q.value = profile.filterQ;

    this.melodyGain = this.ctx.createGain();
    this.melodyGain.gain.value = 0;
    this.melodyGain.connect(this.melodyFilter);
    this.melodyFilter.connect(this.masterGain);

    this.melodyOsc = this.ctx.createOscillator();
    this.melodyOsc.type = profile.melodyWaveform;
    this.melodyOsc.connect(this.melodyGain);
    this.melodyOsc.start();

    // -- Bass oscillator
    this.bassGain = this.ctx.createGain();
    this.bassGain.gain.value = 0;
    this.bassGain.connect(this.masterGain);

    this.bassOsc = this.ctx.createOscillator();
    this.bassOsc.type = profile.bassWaveform;
    this.bassOsc.connect(this.bassGain);
    this.bassOsc.start();

    // -- Pad oscillators (chord)
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = profile.padVolume;
    this.padGain.connect(this.masterGain);

    this.padOscs = profile.padChord.map((interval) => {
      const osc = this.ctx!.createOscillator();
      osc.type = profile.padWaveform;
      osc.frequency.value = mtof(profile.rootNote + interval);
      osc.connect(this.padGain!);
      osc.start();
      return osc;
    });

    // -- Step sequencer
    const stepDuration = 60 / profile.bpm / 2; // 8th notes

    const tick = () => {
      if (!this.isPlaying || !this.ctx) return;

      const now = this.ctx.currentTime;
      const pattern = profile.melodyPattern;
      const bassP = profile.bassPattern;
      const step = this.stepIndex % pattern.length;
      const bassStep = this.stepIndex % bassP.length;

      // Swing: delay even-numbered 8th notes slightly
      const swingDelay =
        step % 2 === 1 ? stepDuration * profile.swingAmount : 0;

      // Melody note
      const melodyInterval = pattern[step];
      if (melodyInterval >= -12 && this.melodyOsc && this.melodyGain) {
        const noteNum = profile.rootNote + 12 + melodyInterval;
        this.melodyOsc.frequency.setTargetAtTime(
          mtof(noteNum),
          now + swingDelay,
          0.01
        );
        // Envelope: quick attack, short sustain
        this.melodyGain.gain.setTargetAtTime(
          profile.melodyVolume,
          now + swingDelay,
          0.01
        );
        this.melodyGain.gain.setTargetAtTime(
          0,
          now + swingDelay + stepDuration * 0.7,
          0.05
        );
      }

      // Bass note (plays on every other step for a slower feel)
      if (step % 2 === 0 && this.bassOsc && this.bassGain) {
        const bassInterval = bassP[bassStep];
        this.bassOsc.frequency.setTargetAtTime(
          mtof(profile.rootNote - 12 + bassInterval),
          now,
          0.01
        );
        this.bassGain.gain.setTargetAtTime(profile.bassVolume, now, 0.01);
        this.bassGain.gain.setTargetAtTime(
          0,
          now + stepDuration * 1.5,
          0.08
        );
      }

      this.stepIndex++;
      this.intervalId = setTimeout(tick, stepDuration * 1000);
    };

    tick();
  }

  /** Stop all sound */
  stop(): void {
    this.isPlaying = false;

    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }

    const fadeTime = 0.1;
    const now = this.ctx?.currentTime ?? 0;

    try {
      if (this.melodyGain) {
        this.melodyGain.gain.setTargetAtTime(0, now, fadeTime);
      }
      if (this.bassGain) {
        this.bassGain.gain.setTargetAtTime(0, now, fadeTime);
      }
      if (this.padGain) {
        this.padGain.gain.setTargetAtTime(0, now, fadeTime);
      }
    } catch {
      // AudioContext may be closed
    }

    // Clean up oscillators after fade
    setTimeout(() => {
      try {
        this.melodyOsc?.stop();
        this.bassOsc?.stop();
        this.padOscs.forEach((o) => o.stop());
      } catch {
        // Already stopped
      }
      this.melodyOsc = null;
      this.bassOsc = null;
      this.padOscs = [];
      this.melodyGain = null;
      this.bassGain = null;
      this.padGain = null;
      this.melodyFilter = null;
    }, 200);
  }

  /** Transition to a new decade's music (crossfade) */
  transition(year: number): void {
    const decadeKey = getDecadeKey(year);
    if (decadeKey === this.currentDecade && this.isPlaying) return;
    this.play(year);
  }

  /** Clean up everything */
  destroy(): void {
    this.stop();
    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close();
    }
    this.ctx = null;
    this.masterGain = null;
  }
}

/** Singleton instance */
let engineInstance: MusicEngine | null = null;

export function getMusicEngine(): MusicEngine {
  if (!engineInstance) {
    engineInstance = new MusicEngine();
  }
  return engineInstance;
}
