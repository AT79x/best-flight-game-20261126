// Pos Udara — the loop: read input, step the world, draw it, play its sounds.
import { VIEW, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_LEG, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { render } from './render.js';
import { createInput, consumePresses } from './input.js';
import { createAudio, playEvents, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const world = createWorld(seed);
try {
  world.best = Number(window.localStorage.getItem('posudara-best') || 0);
} catch (err) {
  world.best = 0;
}
const input = createInput(canvas);
const audio = createAudio();
// Debug handle for the play-test driver (and curious pilots): the live world.
window.__posudara = { world, input };
let lastStatus = '';

function saveBest() {
  try {
    window.localStorage.setItem('posudara-best', String(world.best));
  } catch (err) {
    /* storage unavailable; the best score stays in memory */
  }
}

function announce() {
  const line = world.screen === SCREEN_PLAY
    ? `Skor ${world.score}, surat ${world.ringsHit} dari 12, leg ${Math.min(world.leg + 1, 3)} dari 3.`
    : world.screen === SCREEN_TITLE
      ? 'Pos Udara: tekan Enter atau klik untuk terbang.'
      : world.screen === SCREEN_OVER
        ? `Misi gagal, skor ${world.score}.`
        : world.screen === SCREEN_WIN
          ? `Semua surat terkirim, skor ${world.score}.`
          : world.message;
  if (line !== lastStatus) {
    statusLine.textContent = line;
    lastStatus = line;
  }
}

function beginFlight() {
  world.screen = SCREEN_PLAY;
}

if (shot) {
  // A staged screenshot: play the real rules forward once, draw one frame.
  const staged = stageShot(shot, world);
  world.screen = staged.screen;
  render(ctx, world);
  announce();
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const pressed = consumePresses(input);
    if (pressed.mute) toggleMute(audio);
    if (pressed.pause && (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSE)) {
      world.screen = world.screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
    }
    if (pressed.restart && world.screen !== SCREEN_TITLE) {
      resetWorld(world);
      beginFlight();
    } else if (pressed.start && world.screen === SCREEN_TITLE) {
      beginFlight();
    } else if (pressed.start && (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN)) {
      resetWorld(world);
      beginFlight();
    }
    if (world.screen === SCREEN_LEG) {
      world.banner -= dt;
      if (world.banner <= 0) {
        // Take off again from the strip: lift off, keep the speed.
        world.plane.y -= 90;
        world.plane.vy = -60;
        world.plane.speed = 230;
        world.plane.throttle = 0.6;
        world.screen = SCREEN_PLAY;
      }
    }
    let events = 0;
    if (world.screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        events |= stepWorld(world, input, STEP);
        acc -= STEP;
      }
      if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) saveBest();
    }
    playEvents(audio, events, world);
    render(ctx, world);
    announce();
    requestAnimationFrame(frame);
  }
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  requestAnimationFrame(frame);
}
