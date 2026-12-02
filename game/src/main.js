// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, countdown, play, paused and results.
//
// ?shot=start|race|drift|results (with &seed=N) stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, DRIVERS, STEP } from './config.js';
import { createCar, resetCar, stepCar } from './car.js';
import { aiInput, createAiState, raceOrder } from './ai.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import {
  SCREEN_COUNTDOWN,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_RESULTS,
  SCREEN_TITLE,
  drawCountdown,
  drawHud,
  drawPaused,
  drawResults,
  drawTitle,
} from './hud.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
const COUNTDOWN_SECONDS = 3;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const ctx = canvas.getContext('2d');

function buildRace() {
  const cars = DRIVERS.map((driver, i) => createCar(driver, i));
  const ai = cars.slice(1).map((car, i) => createAiState(car, i));
  return {
    cars,
    ai,
    raceTime: 0,
    countdown: COUNTDOWN_SECONDS,
    screen: SCREEN_TITLE,
    order: raceOrder(cars),
    bestLap: readBest(),
  };
}

function readBest() {
  try {
    const v = Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '');
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts this visit only.
  }
}

function startRace(state) {
  for (let i = 0; i < state.cars.length; i++) resetCar(state.cars[i], i);
  state.raceTime = 0;
  state.countdown = COUNTDOWN_SECONDS;
  state.screen = SCREEN_COUNTDOWN;
  state.order = raceOrder(state.cars);
}

function stepRace(state, input, dt) {
  if (state.screen === SCREEN_COUNTDOWN) {
    state.countdown -= dt;
    // Hold the cars on the grid while the lights count down.
    for (const car of state.cars) stepCar(car, { throttle: 0, brake: 1, steer: 0 }, dt, state.raceTime);
    if (state.countdown <= 0) state.screen = SCREEN_PLAY;
    return;
  }
  if (state.screen !== SCREEN_PLAY) return;
  state.raceTime += dt;
  const player = state.cars[0];
  stepCar(player, input.drive(), dt, state.raceTime);
  for (const ai of state.ai) {
    stepCar(ai.car, aiInput(ai, dt, state.raceTime, player.totalProgress), dt, state.raceTime);
  }
  state.order = raceOrder(state.cars);
  if (player.bestLap !== null && (state.bestLap === null || player.bestLap < state.bestLap)) {
    state.bestLap = player.bestLap;
    saveBest(player.bestLap);
  }
  if (state.cars.every((c) => c.finished)) state.screen = SCREEN_RESULTS;
}

function paint(state) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.draw(state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, w, h);
  else if (state.screen === SCREEN_COUNTDOWN) {
    drawHud(ctx, w, h, state);
    drawCountdown(ctx, w, h, Math.ceil(state.countdown));
  } else if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSED) {
    drawHud(ctx, w, h, state);
    if (state.screen === SCREEN_PAUSED) drawPaused(ctx, w, h);
  } else if (state.screen === SCREEN_RESULTS) {
    drawResults(ctx, w, h, state.order, state.cars[0]);
  }
  const player = state.cars[0];
  const pos = state.order.indexOf(player) + 1;
  status.textContent = `Ember Coast GP, lap ${player.lap} of 3, ${pos} of 6, ${Math.round(Math.abs(player.speed) * 0.36)} kilometres per hour.`;
}

/** Stage one scene for a screenshot: run the race forward on a fixed script, then hold it. */
function runShot(name) {
  const state = buildRace();
  const input = { drive: () => ({ throttle: 1, brake: 0, steer: 0 }) };
  if (name === 'start') {
    state.screen = SCREEN_COUNTDOWN;
    state.countdown = 2.4;
  } else if (name === 'race') {
    state.screen = SCREEN_PLAY;
    // Drive the field for ~16 seconds with the player racing the pack on its own
    // racing line, so the shot shows a real mid-race fight, not a scripted swerve.
    const playerAi = createAiState(state.cars[0], 2);
    playerAi.skill = 0.97;
    let t = 0;
    while (t < 16) {
      state.raceTime += STEP;
      t += STEP;
      const player = state.cars[0];
      stepCar(player, aiInput(playerAi, STEP, state.raceTime, player.totalProgress), STEP, state.raceTime);
      for (const ai of state.ai) stepCar(ai.car, aiInput(ai, STEP, state.raceTime, player.totalProgress), STEP, state.raceTime);
      state.order = raceOrder(state.cars);
    }
  } else if (name === 'drift') {
    state.screen = SCREEN_PLAY;
    // Race the field until the player reaches the hairpin (samples 200-260, a tight
    // left-hander at the far end), then throw it in: full left lock to break the rear
    // loose, then a catch — a drift with sparks that stays on the asphalt.
    const playerAi = createAiState(state.cars[0], 2);
    playerAi.skill = 0.97;
    let t = 0;
    const stepAll = (input) => {
      state.raceTime += STEP;
      t += STEP;
      const player = state.cars[0];
      stepCar(player, input, STEP, state.raceTime);
      for (const ai of state.ai) stepCar(ai.car, aiInput(ai, STEP, state.raceTime, player.totalProgress), STEP, state.raceTime);
      state.order = raceOrder(state.cars);
    };
    while (t < 20 && (state.cars[0].sample < 200 || state.cars[0].sample > 260)) {
      stepAll(aiInput(playerAi, STEP, state.raceTime, state.cars[0].totalProgress));
    }
    t = 0;
    while (t < 0.25) stepAll({ throttle: 0.7, brake: 0, steer: -1 });
    t = 0;
    while (t < 0.6) stepAll({ throttle: 0.8, brake: 0, steer: 0.4 });
    t = 0;
    // Straighten up and drive on for a beat so the car is back on the asphalt,
    // sparks still in the air, when the shutter falls.
    while (t < 0.5) stepAll({ throttle: 0.8, brake: 0, steer: 0 });
  } else if (name === 'results') {
    state.screen = SCREEN_RESULTS;
    state.raceTime = 168.42;
    const times = [164.2, 168.42, 171.8, 175.1, 179.6, 184.3];
    const order = [2, 0, 4, 1, 3, 5];
    order.forEach((carIdx, place) => {
      const car = state.cars[carIdx];
      car.finished = true;
      car.finishTime = times[place];
      car.bestLap = 52 + place * 1.7;
      car.lap = 4;
    });
    state.order = raceOrder(state.cars);
    state.bestLap = state.cars[0].bestLap;
  } else {
    state.screen = SCREEN_TITLE;
  }
  let painted = 0;
  function paintShot() {
    paint(state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paintShot);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paintShot);
}

function runGame() {
  const input = createInput(canvas);
  let state = buildRace();
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (input.consume(ACTION_RESTART) && state.screen !== SCREEN_TITLE) {
      startRace(state);
      input.clear();
    }
    if (state.screen === SCREEN_TITLE) {
      if (input.consume(ACTION_CONFIRM)) startRace(state);
    } else if (state.screen === SCREEN_RESULTS) {
      if (input.consume(ACTION_CONFIRM)) startRace(state);
    } else if (state.screen === SCREEN_PAUSED) {
      if (input.consume(ACTION_PAUSE) || input.consume(ACTION_CONFIRM)) state.screen = SCREEN_PLAY;
    } else if (input.consume(ACTION_PAUSE)) {
      state.screen = SCREEN_PAUSED;
    }
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepRace(state, input, STEP);
      accumulator -= STEP;
    }
    paint(state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
