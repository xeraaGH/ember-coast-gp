// Everything drawn on top of the race in screen space: the top bar (lap, speed, position,
// race time, best lap), the countdown, the title and pause cards, and the results table.
// The panels sit at the screen edges, never over the road.

import { FONT, LAPS, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_COUNTDOWN = 'countdown';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_RESULTS = 'results';

function fmtTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t * 1000) % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, w, h, state) {
  const player = state.cars[0];
  const order = state.order;
  const pos = order.indexOf(player) + 1;
  const speedKmh = Math.round(Math.abs(player.speed) * 0.36);

  // Top-left: lap and position.
  panel(ctx, 14, 12, 210, 64);
  label(ctx, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 28, 38, 22, PALETTE.text);
  label(ctx, `${pos}${pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'} / ${state.cars.length}`, 28, 62, 14, PALETTE.muted);

  // Top-right: speed, big and readable at a glance.
  panel(ctx, w - 224, 12, 210, 64);
  label(ctx, `${speedKmh}`, w - 40, 52, 34, PALETTE.text, 'right');
  label(ctx, 'km/h', w - 40, 68, 13, PALETTE.muted, 'right');
  label(ctx, 'SPEED', w - 200, 34, 12, PALETTE.muted);

  // Top-centre: race time and best lap.
  panel(ctx, w / 2 - 130, 12, 260, 64);
  label(ctx, fmtTime(state.raceTime), w / 2, 38, 20, PALETTE.text, 'center');
  label(ctx, `BEST ${fmtTime(player.bestLap ?? state.bestLap)}`, w / 2, 62, 13, PALETTE.gold, 'center');

  // Bottom-left: the running order, one line per car.
  panel(ctx, 14, h - 24 - order.length * 24 - 14, 190, order.length * 24 + 30);
  label(ctx, 'RUNNING ORDER', 28, h - 24 - order.length * 24 + 6, 12, PALETTE.muted);
  order.forEach((car, i) => {
    const y = h - 24 - (order.length - 1 - i) * 24 + 6;
    ctx.fillStyle = car.driver.color;
    ctx.fillRect(28, y - 10, 10, 10);
    label(ctx, `${i + 1}  ${car.driver.name}`, 46, y, 14, i === 0 && car === player ? PALETTE.text : PALETTE.muted);
    label(ctx, `LAP ${Math.min(car.lap, LAPS)}`, 186, y, 12, PALETTE.muted, 'right');
  });

  // Bottom-right: what to press.
  label(ctx, 'Arrows / WASD drive · Space brake · P pause · R restart', w - 16, h - 16, 12, 'rgba(255,255,255,0.75)', 'right');

  if (player.offTrack) {
    label(ctx, 'OFF TRACK — SLOWING', w / 2, h - 60, 18, '#ffb454', 'center');
  }
  if (player.drifting) {
    label(ctx, 'DRIFT!', w / 2, h - 88, 18, PALETTE.gold, 'center');
  }
}

export function drawCountdown(ctx, w, h, count) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.45)';
  ctx.fillRect(0, 0, w, h);
  const text = count > 0 ? String(count) : 'GO!';
  ctx.font = `800 120px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = count > 0 ? '#ffd23e' : '#7dff6a';
  ctx.fillText(text, w / 2, h / 2 - 40);
  label(ctx, 'Ember Coast GP — 3 laps, six cars, one sunset', w / 2, h / 2 + 60, 20, PALETTE.text, 'center');
}

export function drawTitle(ctx, w, h) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.font = `800 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff7a1a';
  ctx.fillText('EMBER COAST GP', w / 2, h / 2 - 110);
  label(ctx, 'A sunset sprint round the coast — 3 laps, six cars, no brakes on the hairpin.', w / 2, h / 2 - 56, 19, PALETTE.text, 'center');
  label(ctx, 'Drive with Arrow keys or WASD · Space brakes · P pauses', w / 2, h / 2 - 24, 16, PALETTE.muted, 'center');
  label(ctx, 'Press Enter or click to start the race', w / 2, h / 2 + 22, 20, PALETTE.gold, 'center');
  label(ctx, 'First across the line after 3 laps wins. Mind the kerbs.', w / 2, h / 2 + 56, 14, PALETTE.muted, 'center');
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.55)';
  ctx.fillRect(0, 0, w, h);
  label(ctx, 'PAUSED', w / 2, h / 2 - 10, 48, PALETTE.text, 'center');
  label(ctx, 'Press P to carry on · R to restart', w / 2, h / 2 + 34, 18, PALETTE.muted, 'center');
}

export function drawResults(ctx, w, h, order, player) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.72)';
  ctx.fillRect(0, 0, w, h);
  const pw = 560;
  const ph = 110 + order.length * 40;
  const x = w / 2 - pw / 2;
  const y = h / 2 - ph / 2;
  panel(ctx, x, y, pw, ph);
  label(ctx, 'RACE RESULTS — EMBER COAST GP', x + 28, y + 40, 22, PALETTE.text);
  label(ctx, '3 laps · sunset loop', x + 28, y + 64, 14, PALETTE.muted);
  order.forEach((car, i) => {
    const ry = y + 96 + i * 40;
    ctx.fillStyle = car.driver.color;
    ctx.fillRect(x + 28, ry - 12, 12, 12);
    label(ctx, `${i + 1}`, x + 56, ry, 16, PALETTE.text);
    label(ctx, car.driver.name, x + 84, ry, 16, car === player ? PALETTE.text : PALETTE.muted);
    const time = car.finishTime !== null ? fmtTime(car.finishTime) : 'DNF';
    label(ctx, time, x + pw - 120, ry, 16, PALETTE.text, 'right');
    label(ctx, car.bestLap !== null ? `best ${fmtTime(car.bestLap)}` : '', x + pw - 28, ry, 13, PALETTE.gold, 'right');
  });
  const place = order.indexOf(player) + 1;
  label(ctx, place === 1 ? 'You won the coast. Press Enter to race again.' : `You finished ${place}${place === 2 ? 'nd' : place === 3 ? 'rd' : 'th'} — press Enter to go again.`, w / 2, y + ph + 36, 18, PALETTE.gold, 'center');
}
