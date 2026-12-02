// The screenshot scenes behind ?shot=start|play|duel|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (follow the road's centre, lift off for
// sharp bends), so the frame is what a real race looks like and the same
// seed always gives the same frame.
import { MAX_SPEED, SEGMENT_LENGTH, STEP } from './config.js';
import { EVENT_FINISH } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 46;
const DUEL_SECONDS = 38;
const END_LIMIT_SECONDS = 300;

/** Steer toward a lateral target on the road, easing off as it is reached. */
function steerToward(playerX, target) {
  const diff = target - playerX;
  if (diff > 0.08) return 1;
  if (diff < -0.08) return -1;
  return 0;
}

/** Full throttle, except a lift for a sharp bend at speed. */
function throttleFor(world, target) {
  const state = world.state;
  const index = Math.floor(state.player.z / SEGMENT_LENGTH) % world.track.count;
  const curve = Math.abs(world.track.segments[index].curve);
  const speedRatio = state.player.speed / MAX_SPEED;
  const sharp = curve > 3.4 && speedRatio > 0.72;
  return {
    steer: steerToward(state.player.x, target),
    throttle: sharp ? 0 : 1,
    brake: sharp ? 1 : 0,
  };
}

/**
 * Set `world` to the named scene (start, play, duel or end; any other name
 * is start) and return the screen to draw over it and the best time to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'duel' && name !== 'end') {
    // The title scene is the grid itself: eight cars under the gantry at
    // sunset, before the lights. Nothing has moved yet.
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'end' ? END_LIMIT_SECONDS : name === 'duel' ? DUEL_SECONDS : PLAY_SECONDS;
  const target = name === 'duel' ? 0.35 : 0;
  let events = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    events = world.step(STEP, throttleFor(world, target));
    if (events & EVENT_FINISH) break;
  }
  const over = world.state.finished;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.bestLap };
}
