// NEON COAST GP — the race itself: the player's car, seven rivals, the
// physics of speed, steering and the road's pull, laps, timing, positions
// and collisions. No drawing and no browser in here: step() advances one
// fixed step and returns what happened as bit flags.
import {
  ACCEL,
  BRAKE,
  CAR_WIDTH,
  CENTRIFUGAL,
  COAST_DECEL,
  COUNTDOWN_SECONDS,
  LAPS,
  MAX_SPEED,
  OFFROAD_DECEL,
  OFFROAD_MAX,
  RIVAL_COUNT,
  SEGMENT_LENGTH,
  STEER_RATE,
} from './config.js';
import { rangeFloat } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_HIT = 4;
export const EVENT_OFFROAD = 8;

const RIVAL_LIVERIES = [
  { name: 'VEX', color: '#ff4757', dark: '#a11f2d' },
  { name: 'NOVA', color: '#ffa502', dark: '#a86a00' },
  { name: 'KAIRO', color: '#eccc68', dark: '#9c7f2e' },
  { name: 'MIRA', color: '#a55eea', dark: '#6b32a8' },
  { name: 'DUSK', color: '#8854d0', dark: '#5b2d94' },
  { name: 'ORIN', color: '#45aaf2', dark: '#2266a0' },
  { name: 'ZEPH', color: '#fc5c7d', dark: '#a12a44' },
];

const GRID_X = [-0.55, -0.18, 0.18, 0.55];

export function createWorld(random, track) {
  const state = {
    player: { x: -0.35, z: 0, speed: 0, steer: 0, braking: false, offroad: false, hit: 0 },
    rivals: [],
    lap: 1,
    lapStart: 0,
    lapTimes: [],
    lastLap: 0,
    bestLap: 0,
    raceTime: 0,
    totalTime: 0,
    countdown: COUNTDOWN_SECONDS,
    finished: false,
    position: RIVAL_COUNT + 1,
    goFlash: 0,
  };

  function makeRivals() {
    state.rivals = [];
    for (let i = 0; i < RIVAL_COUNT; i += 1) {
      const livery = RIVAL_LIVERIES[i % RIVAL_LIVERIES.length];
      state.rivals.push({
        name: livery.name,
        color: livery.color,
        dark: livery.dark,
        skill: rangeFloat(random, 0.9, 0.985),
        baseX: GRID_X[i % GRID_X.length],
        x: GRID_X[i % GRID_X.length],
        z: (i + 1) * SEGMENT_LENGTH * 1.2,
        lap: 1,
        phase: random() * Math.PI * 2,
        wobble: rangeFloat(random, 0.25, 0.5),
      });
    }
  }

  function reset() {
    state.player.x = -0.35;
    state.player.z = 0;
    state.player.speed = 0;
    state.player.steer = 0;
    state.player.braking = false;
    state.player.offroad = false;
    state.player.hit = 0;
    state.lap = 1;
    state.lapStart = 0;
    state.lapTimes = [];
    state.lastLap = 0;
    state.bestLap = 0;
    state.raceTime = 0;
    state.totalTime = 0;
    state.countdown = COUNTDOWN_SECONDS;
    state.finished = false;
    state.position = RIVAL_COUNT + 1;
    state.goFlash = 0;
    makeRivals();
    updatePosition();
  }

  function totalDistance(lap, z) {
    return (lap - 1) * track.lengthUnits + z;
  }

  function updatePosition() {
    const mine = totalDistance(state.lap, state.player.z);
    let ahead = 0;
    for (const rival of state.rivals) {
      if (totalDistance(rival.lap, rival.z) > mine) ahead += 1;
    }
    state.position = ahead + 1;
  }

  function currentCurve() {
    const index = Math.floor(state.player.z / SEGMENT_LENGTH) % track.count;
    return track.segments[index].curve;
  }

  /**
   * One fixed step. `input` is { steer: -1..1, throttle: 0|1, brake: 0|1 }.
   * Returns bit flags: lap crossed, race finished, a rival hit, off-road.
   */
  function step(dt, input) {
    let events = EVENT_NONE;
    if (state.finished) return events;

    // The lights: nothing moves until the countdown runs out.
    if (state.countdown > 0) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.countdown = 0;
        state.goFlash = 0.9;
      }
      return events;
    }
    if (state.goFlash > 0) state.goFlash -= dt;

    const player = state.player;
    const speedRatio = player.speed / MAX_SPEED;

    if (input.throttle) player.speed += ACCEL * dt;
    else if (input.brake) player.speed -= BRAKE * dt;
    else player.speed -= COAST_DECEL * dt;
    player.braking = !!input.brake && player.speed > 0;

    player.offroad = Math.abs(player.x) > 1.05;
    if (player.offroad) {
      player.speed -= OFFROAD_DECEL * dt;
      if (player.speed > OFFROAD_MAX) player.speed = OFFROAD_MAX;
      events |= EVENT_OFFROAD;
    }
    player.speed = Math.min(MAX_SPEED, Math.max(0, player.speed));

    // Steering bites harder the faster you go; the road's curve pulls the
    // car outward, so a hairpin at full speed cannot be held — brake.
    player.steer = input.steer;
    player.x += input.steer * dt * STEER_RATE * speedRatio;
    player.x -= dt * speedRatio * speedRatio * currentCurve() * CENTRIFUGAL * STEER_RATE;
    player.x = Math.min(2.2, Math.max(-2.2, player.x));
    if (player.hit > 0) player.hit -= dt;

    player.z += player.speed * dt;
    state.raceTime += dt;

    // Crossing the start line: a lap is banked, and the third crossing ends it.
    if (player.z >= track.lengthUnits) {
      player.z -= track.lengthUnits;
      const lapMs = Math.round((state.raceTime - state.lapStart) * 1000);
      state.lapTimes.push(lapMs);
      state.lastLap = lapMs;
      if (state.bestLap === 0 || lapMs < state.bestLap) state.bestLap = lapMs;
      state.lapStart = state.raceTime;
      state.lap += 1;
      if (state.lap > LAPS) {
        state.finished = true;
        state.totalTime = state.raceTime;
        state.lap = LAPS;
        return EVENT_FINISH;
      }
      events |= EVENT_LAP;
    }

    // Rivals race their own line: a seeded skill, a gentle wobble, and a
    // rubber band that keeps the pack honest without ever gifting a place.
    for (const rival of state.rivals) {
      const gap = totalDistance(rival.lap, rival.z) - totalDistance(state.lap, player.z);
      let pace = rival.skill;
      if (gap > 5000) pace *= 0.965;
      else if (gap < -5000) pace *= 1.03;
      pace *= 1 + 0.02 * Math.sin(state.raceTime * 0.7 + rival.phase);
      rival.z += MAX_SPEED * pace * dt;
      if (rival.z >= track.lengthUnits) {
        rival.z -= track.lengthUnits;
        rival.lap += 1;
      }
      rival.x = Math.min(0.85, Math.max(-0.85, rival.baseX + Math.sin(state.raceTime * 0.5 + rival.phase) * rival.wobble));
    }

    // Bumping a rival costs speed and shoves you sideways.
    for (const rival of state.rivals) {
      let dz = rival.z - player.z;
      if (dz > track.lengthUnits / 2) dz -= track.lengthUnits;
      if (dz < -track.lengthUnits / 2) dz += track.lengthUnits;
      if (Math.abs(dz) < SEGMENT_LENGTH * 1.4 && Math.abs(rival.x - player.x) < CAR_WIDTH) {
        player.speed *= 0.55;
        player.x += player.x < rival.x ? -0.2 : 0.2;
        player.x = Math.min(2.2, Math.max(-2.2, player.x));
        rival.z -= 40;
        player.hit = 0.35;
        events |= EVENT_HIT;
      }
    }

    updatePosition();
    return events;
  }

  reset();
  return { state, reset, step, track };
}
