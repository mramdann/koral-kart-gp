// Every sound is made here with Web Audio: engines, sliding tyres, boosts, pickups, hits, the start
// lights, the finish fanfare, surf, and a small marimba tune that speeds up on the last lap.
import { DRIVE, LAPS } from '../config.js';
import { clamp } from '../random.js';

const MUTE_KEY = 'koral-kart-gp.muted';
/** The tune, in semitones over D: a bar of eight steps each, -1 for a rest. */
const MELODY = [0, 4, 7, 9, 7, -1, 4, 7, 9, 12, 9, 7, 4, -1, 2, 4, 5, 9, 12, 9, 5, -1, 9, 7, 7, 4, 2, 4, 0, -1, -1, 7];
const BASS = [0, 0, 5, 7];
const STEP_TIME = 0.17;

export function createSound() {
  let audio = null;
  let master = null;
  let noise = null;
  let engine = null;
  let rival = null;
  let slide = null;
  let nextStep = 0;
  let stepIndex = 0;
  let muted = readMuted();

  function readMuted() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === 'yes';
    } catch {
      return false;
    }
  }

  /** Browsers only allow sound after a key or a click: the first one wakes this up. */
  function wake() {
    if (audio !== null) {
      if (audio.state === 'suspended') audio.resume();
      return;
    }
    const Context = window.AudioContext;
    if (!Context) return;
    audio = new Context();
    master = audio.createGain();
    master.gain.value = muted ? 0 : 0.6;
    const limiter = audio.createDynamicsCompressor();
    master.connect(limiter).connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    engine = createEngine(0.075, 0);
    rival = createEngine(0.03, 0.4);
    slide = createHiss('bandpass', 1900, 3);
    createSurf();
    nextStep = audio.currentTime + 0.1;
  }

  function createEngine(loudness, pan) {
    const saw = audio.createOscillator();
    const square = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    const place = audio.createStereoPanner();
    saw.type = 'sawtooth';
    square.type = 'square';
    filter.type = 'lowpass';
    filter.Q.value = 3;
    gain.gain.value = 0;
    place.pan.value = pan;
    saw.connect(filter);
    square.connect(filter);
    filter.connect(gain).connect(place).connect(master);
    saw.start();
    square.start();
    return { saw, square, filter, gain, loudness };
  }

  function createHiss(type, frequency, sharpness) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = sharpness;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return { filter, gain };
  }

  function createSurf() {
    const surf = createHiss('lowpass', 620, 0.4);
    const swell = audio.createOscillator();
    const depth = audio.createGain();
    swell.frequency.value = 0.12;
    depth.gain.value = 0.022;
    surf.gain.gain.value = 0.03;
    swell.connect(depth).connect(surf.gain.gain);
    swell.start();
  }

  /** One struck or swept note. */
  function note(frequency, start, length, { type = 'triangle', gain = 0.2, to = frequency, attack = 0.005 } = {}) {
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + length);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(gain, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0008, start + length);
    oscillator.connect(envelope).connect(master);
    oscillator.start(start);
    oscillator.stop(start + length + 0.03);
  }

  function whoosh(start, length, from, to, gain) {
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const envelope = audio.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    envelope.gain.setValueAtTime(gain, start);
    envelope.gain.exponentialRampToValueAtTime(0.0008, start + length);
    source.connect(filter).connect(envelope).connect(master);
    source.start(start);
    source.stop(start + length);
  }

  const pitch = (semitones, root = 293.66) => root * 2 ** (semitones / 12);

  const EFFECTS = {
    light: (now) => note(440, now, 0.32, { type: 'square', gain: 0.12 }),
    go: (now) => {
      note(880, now, 0.75, { type: 'square', gain: 0.14 });
      note(1320, now, 0.75, { gain: 0.12 });
    },
    boost: (now) => {
      whoosh(now, 0.7, 500, 3600, 0.4);
      note(190, now, 0.5, { type: 'sawtooth', gain: 0.1, to: 620 });
    },
    crate: (now) => {
      whoosh(now, 0.16, 2600, 700, 0.35);
      [0, 4, 7, 12].forEach((step, i) => note(pitch(step, 587), now + i * 0.055, 0.2, { gain: 0.12 }));
    },
    gotItem: (now) => [12, 16, 19].forEach((step, i) => note(pitch(step, 440), now + i * 0.07, 0.24, { type: 'square', gain: 0.07 })),
    throwItem: (now) => note(720, now, 0.28, { type: 'sine', gain: 0.24, to: 190 }),
    wave: (now) => whoosh(now, 1.6, 260, 1500, 0.6),
    shield: (now) => [0, 7, 14].forEach((step, i) => note(pitch(step, 392), now + i * 0.05, 0.5, { type: 'sine', gain: 0.13 })),
    spin: (now) => {
      note(560, now, 0.8, { type: 'sawtooth', gain: 0.13, to: 90 });
      whoosh(now, 0.35, 1800, 300, 0.5);
    },
    bump: (now) => {
      note(150, now, 0.14, { type: 'sine', gain: 0.4, to: 52 });
      whoosh(now, 0.07, 1500, 500, 0.24);
    },
    splash: (now) => {
      whoosh(now, 0.9, 900, 260, 0.65);
      [0, 5, 9].forEach((step, i) => note(pitch(step, 523), now + 0.35 + i * 0.12, 0.2, { type: 'sine', gain: 0.1, to: pitch(step + 7, 523) }));
    },
    sparks: (now, level) => note(pitch(level * 5, 660), now, 0.16, { type: 'square', gain: 0.07 }),
    hop: (now) => note(210, now, 0.09, { type: 'sine', gain: 0.14, to: 330 }),
    land: (now) => note(110, now, 0.12, { type: 'sine', gain: 0.32, to: 48 }),
    lap: (now) => [0, 7, 12].forEach((step, i) => note(pitch(step, 587), now + i * 0.1, 0.35, { gain: 0.16 })),
    overtake: (now) => [7, 12].forEach((step, i) => note(pitch(step, 440), now + i * 0.07, 0.16, { gain: 0.1 })),
    fanfare: (now) => {
      const calls = [[0, 0], [0, 0.15], [0, 0.3], [5, 0.45], [9, 0.75], [7, 1.05], [9, 1.2], [12, 1.35]];
      for (const [step, at] of calls) {
        note(pitch(step, 523), now + at, step === 12 ? 1.5 : 0.28, { type: 'square', gain: 0.1 });
        note(pitch(step - 5, 523), now + at, step === 12 ? 1.5 : 0.28, { gain: 0.12 });
        note(pitch(step - 24, 523), now + at, 0.3, { type: 'sawtooth', gain: 0.07 });
      }
      whoosh(now + 1.35, 1.8, 5200, 2600, 0.16);
    },
    consolation: (now) => [0, 4, 7, 4, 7, 12].forEach((step, i) => note(pitch(step, 392), now + i * 0.15, 0.4, { gain: 0.15 })),
    click: (now) => note(680, now, 0.07, { gain: 0.12, to: 900 }),
  };

  function play(name, detail) {
    if (audio === null || muted) return;
    EFFECTS[name](audio.currentTime + 0.005, detail);
  }

  /** Give the race's news its sounds. Other karts are heard only when they touch the player's race. */
  function react({ type, kart, detail, other }) {
    if (audio === null) return;
    const own = kart.isPlayer;
    if (type === 'light' || type === 'go') play(type);
    else if (type === 'bump' && (own || other?.isPlayer)) play('bump');
    else if (!own) return;
    else if (type === 'miniTurbo' || type === 'pad' || type === 'rocketStart') play('boost');
    else if (type === 'useItem') play({ coconut: 'throwItem', oil: 'throwItem', wave: 'wave', shield: 'shield', starfish: 'boost' }[detail]);
    else if (type === 'driftLevel') play('sparks', detail);
    else if (type === 'splash' || type === 'stray') play('splash');
    else if (type === 'finish') play(detail === 1 ? 'fanfare' : 'consolation');
    else if (['crate', 'gotItem', 'spin', 'hop', 'land', 'lap', 'overtake'].includes(type)) play(type);
    else if (type === 'shieldBreak') play('shield');
  }

  function tuneEngine(voice, speed, loud, rough) {
    const now = audio.currentTime;
    // Four gears: the note climbs, drops back and climbs again.
    const pace = clamp(speed / DRIVE.topSpeed, 0, 1.4);
    const gear = Math.min(3, Math.floor(pace * 4));
    const base = 52 + gear * 13 + (pace * 4 - gear) * 40;
    voice.saw.frequency.setTargetAtTime(base, now, 0.04);
    voice.square.frequency.setTargetAtTime(base * 0.502, now, 0.04);
    voice.filter.frequency.setTargetAtTime(280 + pace * 1100 + rough * 900, now, 0.05);
    voice.gain.gain.setTargetAtTime(voice.loudness * loud, now, 0.06);
  }

  function playTune(race) {
    const last = race !== null && race.player.lap >= LAPS;
    const pace = STEP_TIME / (last ? 1.16 : 1);
    while (nextStep < audio.currentTime + 0.12) {
      const semitone = MELODY[stepIndex % MELODY.length];
      const bar = Math.floor(stepIndex / 8) % 4;
      const lift = last ? 2 : 0;
      if (semitone >= 0 && !muted) {
        note(pitch(semitone + 12 + lift), nextStep, 0.26, { type: 'sine', gain: 0.075 });
        note(pitch(semitone + 24 + lift), nextStep, 0.09, { type: 'sine', gain: 0.03 });
      }
      if (stepIndex % 4 === 0 && !muted) note(pitch(BASS[bar] - 24 + lift), nextStep, 0.3, { gain: 0.13 });
      if (stepIndex % 2 === 1 && !muted) whoosh(nextStep, 0.035, 7000, 6000, 0.05);
      stepIndex += 1;
      nextStep += pace;
    }
  }

  /** Follow the race once a frame. `race` is null on the title screen; `quiet` while paused. */
  function follow(race, quiet = false) {
    if (audio === null) return;
    if (nextStep < audio.currentTime - 1) nextStep = audio.currentTime + 0.05;
    if (!quiet) playTune(race);
    if (race === null || quiet) {
      for (const voice of [engine, rival]) voice.gain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
      slide.gain.gain.setTargetAtTime(0, audio.currentTime, 0.05);
      return;
    }
    const { player } = race;
    const revving = race.clock < 0 && race.throttleHeld > 0 ? 12 : 0;
    tuneEngine(engine, Math.abs(player.speed) + revving, player.finished ? 0.4 : 1, player.boostTime > 0 ? 1 : 0);
    let nearest = 60;
    let pace = 0;
    for (const kart of race.karts) {
      if (kart.isPlayer) continue;
      const distance = Math.hypot(kart.x - player.x, kart.y - player.y);
      if (distance < nearest) {
        nearest = distance;
        pace = kart.speed;
      }
    }
    tuneEngine(rival, pace * 1.06, clamp(1.2 - nearest / 32, 0, 1), 0);
    const sliding = (player.drift !== 0 || player.spinTime > 0) && !player.airborne ? 0.13 : 0;
    slide.gain.gain.setTargetAtTime(sliding, audio.currentTime, 0.04);
    slide.filter.frequency.setTargetAtTime(1500 + player.speed * 26 + player.driftCharge * 260, audio.currentTime, 0.05);
  }

  function toggleMute() {
    muted = !muted;
    if (master !== null) master.gain.setTargetAtTime(muted ? 0 : 0.6, audio.currentTime, 0.02);
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? 'yes' : 'no');
    } catch {
      // Storage can be off in private windows: the choice then lasts this visit only.
    }
    return muted;
  }

  return { wake, play, react, follow, toggleMute, isMuted: () => muted };
}
