// One car: a point with a heading and a speed, driven like a simple arcade car. Steering
// bites harder the faster you go, but hard steering at speed breaks the rear loose into a
// drift — quicker round a corner, slower on the straight. Off the asphalt the car drags
// and scrapes, throwing sparks. Lap progress comes from the centreline sample the car is
// nearest to, so crossing the start line only counts after the car has been round the loop.

import { CAR, LAPS } from './config.js';
import { TRACK, nearestSample } from './track.js';

export function createCar(driver, gridSlot) {
  const start = TRACK.points[0];
  const col = gridSlot % 2;
  const lateral = (col === 0 ? -1 : 1) * 26;
  const along = -34 * gridSlot;
  const px = start.x + Math.cos(start.heading) * along - Math.sin(start.heading) * lateral;
  const py = start.y + Math.sin(start.heading) * along + Math.cos(start.heading) * lateral;
  return {
    driver,
    x: px,
    y: py,
    angle: start.heading,
    speed: 0,
    slip: 0,
    drifting: false,
    offTrack: false,
    sparks: [],
    sample: 0,
    lastSample: 0,
    lap: 1,
    progress: 0,
    totalProgress: 0,
    finished: false,
    finishTime: null,
    bestLap: null,
    lapStart: 0,
    passedHalf: false,
    spin: 0,
  };
}

/** Advance one car one fixed step. `input` is { throttle, brake, steer } in -1..1. */
export function stepCar(car, input, dt, raceTime) {
  if (car.finished) {
    car.speed = Math.max(0, car.speed - CAR.brake * dt);
  } else if (input.throttle > 0) {
    car.speed += CAR.accel * input.throttle * dt;
  } else if (input.brake > 0) {
    car.speed -= (car.speed > 0 ? CAR.brake : CAR.reverseAccel) * input.brake * dt;
  }
  // Rolling drag, heavier off the road.
  const near = nearestSample(car.x, car.y, car.sample);
  car.sample = near.index;
  car.offTrack = near.dist > TRACK.halfWidth;
  const drag = car.offTrack ? CAR.drag * 2.6 : CAR.drag;
  car.speed -= car.speed * drag * dt;
  const top = car.offTrack ? CAR.offTrackMaxSpeed : CAR.maxSpeed;
  if (car.speed > top) car.speed = top;
  if (car.speed < -CAR.maxSpeed * 0.35) car.speed = -CAR.maxSpeed * 0.35;

  // Steering: full lock only bites at speed; hard steering at speed is a drift.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 220);
  const wantDrift = Math.abs(input.steer) > 0.72 && Math.abs(car.speed) > 240;
  car.drifting = wantDrift && !car.offTrack;
  const grip = car.drifting ? CAR.driftGrip : CAR.grip;
  const steerRate = CAR.steerRate * speedFactor * (car.drifting ? 1.35 : 1) * Math.sign(car.speed || 1);
  car.angle += input.steer * steerRate * dt;

  // Slip angle: the car points where it steers, the velocity lags behind while drifting.
  const targetSlip = car.drifting ? input.steer * 0.42 : 0;
  car.slip += (targetSlip - car.slip) * Math.min(1, grip * dt);
  const travelAngle = car.angle + car.slip;
  car.x += Math.cos(travelAngle) * car.speed * dt;
  car.y += Math.sin(travelAngle) * car.speed * dt;

  // Sparks: scraping the edge or drifting throws them off the rear wheels.
  if ((car.offTrack && Math.abs(car.speed) > 120) || car.drifting) {
    for (let i = 0; i < 2; i++) {
      car.sparks.push({
        x: car.x - Math.cos(car.angle) * 16 + (Math.random() - 0.5) * 10,
        y: car.y - Math.sin(car.angle) * 16 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 160 - Math.cos(travelAngle) * car.speed * 0.2,
        vy: (Math.random() - 0.5) * 160 - Math.sin(travelAngle) * car.speed * 0.2,
        life: 0.35 + Math.random() * 0.25,
        max: 0.6,
      });
    }
  }
  for (const s of car.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
  }
  car.sparks = car.sparks.filter((s) => s.life > 0);

  // Lap logic: progress is the unwrapped sample index. Crossing sample 0 counts a lap
  // only after the car has passed the halfway sample, so cutting the start line backwards
  // or spinning on it never cheats a lap.
  let delta = car.sample - car.lastSample;
  if (delta > TRACK.count / 2) delta -= TRACK.count;
  if (delta < -TRACK.count / 2) delta += TRACK.count;
  car.lastSample = car.sample;
  car.totalProgress += delta;
  car.progress = car.totalProgress;
  if (car.sample > TRACK.count / 2) car.passedHalf = true;
  if (car.passedHalf && car.totalProgress >= car.lap * TRACK.count) {
    const lapTime = raceTime - car.lapStart;
    if (lapTime > 5) {
      if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
    }
    car.lap += 1;
    car.lapStart = raceTime;
    car.passedHalf = false;
    if (car.lap > LAPS) {
      car.finished = true;
      car.finishTime = raceTime;
    }
  }
}

/** Reset a car to the grid for a new race. */
export function resetCar(car, gridSlot) {
  const fresh = createCar(car.driver, gridSlot);
  Object.assign(car, fresh);
}
