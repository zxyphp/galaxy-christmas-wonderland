/**
 * Zero-dependency Web Audio API polyphonic Christmas Music Box & Festive SFX synthesizer.
 * Plays 4 beloved Christmas carols with warm bell harmonics + chimes, sleigh bells, & fireworks SFX.
 */

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5,
  // Bass accompaniment
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
};

const SONGS = [
  {
    name: '🔔 Jingle Bells Starlight',
    tempo: 138,
    notes: [
      ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
      ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
      ['E5', 1, 'C3'], ['G5', 1], ['C5', 1.5, 'E3'], ['D5', 0.5], ['E5', 4, 'C3'],
      ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'A3'], ['F5', 0.5],
      ['F5', 1, 'C3'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 0.5], ['E5', 0.5],
      ['E5', 1, 'D3'], ['D5', 1], ['D5', 1, 'G3'], ['E5', 1], ['D5', 2, 'G3'], ['G5', 2, 'G3'],
      ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
      ['E5', 1, 'C3'], ['E5', 1], ['E5', 2, 'G3'],
      ['E5', 1, 'C3'], ['G5', 1], ['C5', 1.5, 'E3'], ['D5', 0.5], ['E5', 4, 'C3'],
      ['F5', 1, 'F3'], ['F5', 1], ['F5', 1.5, 'A3'], ['F5', 0.5],
      ['F5', 1, 'C3'], ['E5', 1], ['E5', 1, 'G3'], ['E5', 1],
      ['G5', 1, 'G3'], ['G5', 1], ['F5', 1, 'G3'], ['D5', 1], ['C5', 4, 'C3'],
    ],
  },
  {
    name: '✨ Silent Night Music Box',
    tempo: 96,
    notes: [
      ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1, 'G3'], ['E4', 3, 'C3'],
      ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1, 'G3'], ['E4', 3, 'C3'],
      ['D5', 2, 'G3'], ['D5', 1], ['B4', 3, 'G3'],
      ['C5', 2, 'C3'], ['C5', 1], ['G4', 3, 'C3'],
      ['A4', 2, 'F3'], ['A4', 1], ['C5', 1.5, 'F3'], ['B4', 0.5], ['A4', 1],
      ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1, 'G3'], ['E4', 3, 'C3'],
      ['D5', 2, 'G3'], ['D5', 1], ['F5', 1.5, 'G3'], ['D5', 0.5], ['B4', 1],
      ['C5', 3, 'C3'], ['E5', 3, 'C3'],
      ['C5', 1.5, 'G3'], ['G4', 0.5], ['E4', 1], ['G4', 1.5, 'G3'], ['F4', 0.5], ['D4', 1], ['C4', 4, 'C3'],
    ],
  },
  {
    name: '🎄 We Wish You a Merry Christmas',
    tempo: 136,
    notes: [
      ['G4', 1, 'C3'], ['C5', 1, 'C3'], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 0.5],
      ['A4', 1, 'F3'], ['A4', 1], ['A4', 1], ['D5', 1, 'G3'], ['D5', 0.5], ['E5', 0.5], ['D5', 0.5], ['C5', 0.5],
      ['B4', 1, 'G3'], ['G4', 1], ['G4', 1], ['E5', 1, 'C3'], ['E5', 0.5], ['F5', 0.5], ['E5', 0.5], ['D5', 0.5],
      ['C5', 1, 'A3'], ['A4', 1], ['G4', 0.5], ['G4', 0.5], ['A4', 1, 'F3'], ['D5', 1, 'G3'], ['B4', 1], ['C5', 2, 'C3'],
      ['G4', 1, 'C3'], ['C5', 1], ['C5', 1], ['C5', 1], ['B4', 2, 'G3'], ['B4', 1],
      ['C5', 1, 'A3'], ['B4', 1], ['A4', 1], ['G4', 2, 'G3'], ['D5', 1, 'G3'],
      ['E5', 1, 'C3'], ['D5', 1], ['C5', 1], ['G5', 1, 'G3'], ['G4', 1], ['G4', 0.5], ['G4', 0.5],
      ['A4', 1, 'F3'], ['D5', 1, 'G3'], ['B4', 1], ['C5', 3, 'C3'],
    ],
  },
  {
    name: '❄️ Deck the Halls Chime',
    tempo: 134,
    notes: [
      ['G5', 1.5, 'C3'], ['F5', 0.5], ['E5', 1, 'G3'], ['D5', 1],
      ['C5', 1, 'C3'], ['D5', 1], ['E5', 1, 'E3'], ['C5', 1],
      ['D5', 0.5, 'G3'], ['E5', 0.5], ['F5', 0.5], ['D5', 0.5], ['E5', 1.5, 'C3'], ['D5', 0.5],
      ['C5', 1, 'G3'], ['B4', 1], ['C5', 2, 'C3'],
      ['D5', 1.5, 'G3'], ['E5', 0.5], ['F5', 1, 'G3'], ['D5', 1],
      ['E5', 1.5, 'C3'], ['F5', 0.5], ['G5', 1, 'E3'], ['D5', 1],
      ['E5', 0.5, 'A3'], ['Fs5', 0.5], ['G5', 1, 'G3'], ['A5', 0.5], ['B5', 0.5], ['C6', 1, 'C3'],
      ['B5', 1, 'G3'], ['A5', 1], ['G5', 2, 'G3'],
    ],
  },
];

export class ChristmasAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.volume = 0.6;
    this.songIndex = 0;
    this.noteIndex = 0;
    this.timerId = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setVolume(v) {
    this.volume = v;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    }
  }

  getCurrentSongName() {
    return SONGS[this.songIndex].name;
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      this.start();
      return true;
    }
  }

  start() {
    this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.scheduleNextNote();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  nextSong() {
    this.songIndex = (this.songIndex + 1) % SONGS.length;
    this.noteIndex = 0;
    if (this.isPlaying) {
      clearTimeout(this.timerId);
      this.scheduleNextNote();
    } else {
      this.start();
    }
    return this.getCurrentSongName();
  }

  playBellNote(freq, durationSec, gainLevel = 0.16, isBass = false) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = isBass ? 'triangle' : 'sine';
    harmonic.type = 'sine';

    osc.frequency.setValueAtTime(freq, now);
    harmonic.frequency.setValueAtTime(freq * (isBass ? 2 : 3), now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = isBass ? 0.18 : 0.12;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.35, durationSec * 1.45));

    osc.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    const stopAt = now + Math.max(0.4, durationSec * 1.5);
    osc.stop(stopAt);
    harmonic.stop(stopAt);
  }

  scheduleNextNote() {
    if (!this.isPlaying) return;
    const song = SONGS[this.songIndex];
    const [noteName, beats, bassName] = song.notes[this.noteIndex];
    const beatMs = (60 / song.tempo) * 1000;
    const durSec = (beats * beatMs) / 1000;

    if (NOTE_FREQ[noteName]) {
      this.playBellNote(NOTE_FREQ[noteName], durSec, 0.14, false);
    }
    if (bassName && NOTE_FREQ[bassName]) {
      this.playBellNote(NOTE_FREQ[bassName], durSec * 1.6, 0.1, true);
    }

    this.noteIndex = (this.noteIndex + 1) % song.notes.length;
    this.timerId = setTimeout(() => this.scheduleNextNote(), beats * beatMs);
  }

  // --- Synthesized Festive Sound Effects ---

  playSleighBells() {
    if (!this.isPlaying && this.volume <= 0) return;
    this.ensureContext();
    const now = this.ctx.currentTime;
    const freqs = [2480, 2960, 3520, 4186, 3136];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + Math.random() * 120, now + idx * 0.045);
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.07, now + idx * 0.045 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.3);
    });
  }

  playSparkleChime() {
    this.ensureContext();
    const arpeggio = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    arpeggio.forEach((f, i) => {
      setTimeout(() => this.playBellNote(f, 0.55, 0.11, false), i * 55);
    });
  }

  playWishHarp() {
    this.ensureContext();
    const notes = [392, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((f, i) => {
      setTimeout(() => this.playBellNote(f, 0.7, 0.09, false), i * 65);
    });
  }

  playFireworkSound(kind) {
    if (!this.isPlaying) return;
    this.ensureContext();
    const now = this.ctx.currentTime;

    if (kind === 'lift') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(920, now + 0.45);
      g.gain.setValueAtTime(0.03, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (kind === 'burst') {
      // Soft warm filtered noise burst
      const bufferSize = this.ctx.sampleRate * 0.45;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.42);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

      noise.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    }
  }
}
