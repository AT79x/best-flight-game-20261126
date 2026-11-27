// Pos Udara — every sound is synthesised in WebAudio; silent until the first gesture.
import { EVENT_RING, EVENT_FUEL, EVENT_LAND, EVENT_CRASH, EVENT_OVER, EVENT_WIN } from './world.js';

export function createAudio() {
  const audio = { ctx: null, muted: false, engine: null, engineGain: null, windGain: null };
  return audio;
}

function ensure(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  audio.ctx = ctx;
  // Engine: a sawtooth through a low-pass, its pitch following the throttle.
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 70;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  audio.engine = osc;
  audio.engineGain = gain;
  // Wind: looped noise through a band-pass, louder the faster the plane flies.
  const len = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 500;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;
  noise.connect(band);
  band.connect(windGain);
  windGain.connect(ctx.destination);
  noise.start();
  audio.windGain = windGain;
  return ctx;
}

function tone(ctx, freq, when, dur, type, vol) {
  const osc = ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(vol || 0.2, when + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, when + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + dur + 0.05);
}

function thud(ctx, vol) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.25);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.35);
}

function crashNoise(ctx) {
  const len = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = 0.5;
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  thud(ctx, 0.5);
}

/** Play the sounds for one step's events; call every frame to keep the engine hum live. */
export function playEvents(audio, events, state) {
  const ctx = ensure(audio);
  if (!ctx) return;
  if (audio.muted) {
    if (audio.engineGain) audio.engineGain.gain.value = 0;
    if (audio.windGain) audio.windGain.gain.value = 0;
    return;
  }
  const now = ctx.currentTime;
  if (events & EVENT_RING) {
    tone(ctx, 880, now, 0.18, 'sine', 0.22);
    tone(ctx, 1318, now + 0.09, 0.25, 'sine', 0.2);
  }
  if (events & EVENT_FUEL) {
    tone(ctx, 660, now, 0.15, 'triangle', 0.2);
    tone(ctx, 990, now + 0.08, 0.2, 'triangle', 0.18);
  }
  if (events & EVENT_LAND) thud(ctx, 0.35);
  if (events & EVENT_CRASH) crashNoise(ctx);
  if (events & EVENT_WIN) {
    [523, 659, 784, 1046].forEach((f, i) => tone(ctx, f, now + i * 0.12, 0.3, 'sine', 0.2));
  }
  if (events & EVENT_OVER) {
    [392, 330, 262].forEach((f, i) => tone(ctx, f, now + i * 0.16, 0.3, 'triangle', 0.18));
  }
  // Engine hum follows the throttle; wind follows the airspeed.
  if (audio.engine) audio.engine.frequency.value = 55 + state.plane.throttle * 95 + state.plane.speed * 0.08;
  if (audio.engineGain) audio.engineGain.gain.value = state.screen === 'play' ? 0.045 + state.plane.throttle * 0.05 : 0;
  if (audio.windGain) audio.windGain.gain.value = state.screen === 'play' ? Math.min(0.09, state.plane.speed * 0.00022) : 0;
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
