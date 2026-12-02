// The five rivals: each one chases a point ahead on the centreline, offset to its own
// racing line, and brakes for the corner it can see coming. A car that falls behind gets a
// small tow and a car ahead of the pack lifts a little, so the field stays close for the
// whole race instead of spreading out into a procession.

import { CAR } from './config.js';
import { TRACK, curvatureAhead, pointAhead, wrapIndex } from './track.js';

export function createAiState(car, index) {
  return {
    car,
    // Each rival holds its own line through the corners: inside, middle or outside.
    line: [-30, -12, 8, 22, 34][index % 5],
    skill: 0.92 + index * 0.02,
    wobble: index * 1.7,
  };
}

/** One AI decision per fixed step: returns { throttle, brake, steer } like the keyboard. */
export function aiInput(state, dt, raceTime, playerProgress) {
  const car = state.car;
  const look = 26 + Math.floor(Math.abs(car.speed) / 22);
  const target = pointAhead(car.sample, look);
  const px = target.x - Math.sin(target.heading) * state.line;
  const py = target.y + Math.cos(target.heading) * state.line;

  const dx = px - car.x;
  const dy = py - car.y;
  const want = Math.atan2(dy, dx);
  let diff = want - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Brake for the corner ahead: the sharper the road, the slower the target speed.
  const sharp = curvatureAhead(car.sample, 40);
  let targetSpeed = CAR.maxSpeed * state.skill;
  if (sharp > 0.055) targetSpeed = Math.min(targetSpeed, 210);
  else if (sharp > 0.035) targetSpeed = Math.min(targetSpeed, 290);
  else if (sharp > 0.02) targetSpeed = Math.min(targetSpeed, 350);

  // Rubber band: a rival a lap's worth behind the player finds a little extra pace,
  // one well clear of the field lifts off, so nobody runs away with it.
  const gap = playerProgress - car.totalProgress;
  if (gap > TRACK.length * 0.4) targetSpeed *= 1.08;
  else if (gap < -TRACK.length * 0.4) targetSpeed *= 0.94;

  // A nudge back onto the road if the car has run wide.
  const off = car.offTrack;
  const input = { throttle: 0, brake: 0, steer };
  if (car.speed < targetSpeed) input.throttle = off ? 0.7 : 1;
  else input.brake = 0.55;
  if (car.speed < -20) input.throttle = 1;
  return input;
}

/** Live race order, best first, by laps then progress. */
export function raceOrder(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    if (a.lap !== b.lap) return b.lap - a.lap;
    return b.totalProgress - a.totalProgress;
  });
}
