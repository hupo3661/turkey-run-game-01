// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (jump the fences, bales and ovens,
// slide under the knives, dash when the farmer closes in), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. The caught scene runs a pilot that never jumps, as a hurried
// player would; the escaped scene runs a good pilot all the way to the gate.
import { STEP } from './config.js';
import { EVENT_ESCAPED, EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 17;
const END_LIMIT_SECONDS = 90;
const ESCAPE_LIMIT_SECONDS = 120;
const KNIFE_SLIDE_DIST = 175;

/** The autopilot's input for one step. `skill` 1 plays well, 0 never acts. */
function autopilot(state, skill) {
  const input = { jump: false, slideHeld: false, dash: false };
  if (skill <= 0) return input;
  const t = state.turkey;
  if (state.gap < 80 && state.dash >= 34 && state.dashing <= 0) input.dash = true;
  // Nearest obstacle still ahead of the turkey.
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.x + obstacle.width < t.x - 40) continue;
    if (nearest === null || obstacle.x < nearest.x) nearest = obstacle;
  }
  if (nearest !== null) {
    const front = nearest.x - (t.x + 30);
    if (nearest.kind === KIND_KNIFE) {
      // Slide even while airborne: the world starts the slide on landing,
      // so a jump that ends under a knife still ducks in time.
      if (front < KNIFE_SLIDE_DIST) input.slideHeld = true;
    } else if (!t.airborne && t.sliding <= 0) {
      // Jump so the turkey's feet are above the obstacle while it passes
      // under the whole body: the feet stay high for ~0.66 s, so jump when
      // the obstacle is close enough that it clears before the feet drop,
      // and late enough that the feet are already up when it arrives.
      const d = nearest.x - (t.x - 26);
      const dMax = state.speed * 0.72 - (nearest.width + 62);
      const dMin = state.speed * 0.08;
      if (d <= dMax && d >= dMin) input.jump = true;
    }
  }
  return input;
}

/**
 * Set `world` to the named scene (start, play, caught or escaped) and return
 * the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, { jump: false, slideHeld: false, dash: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escaped') {
    for (let index = 0; index < ESCAPE_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, 1), false);
      if (events & EVENT_ESCAPED) break;
      if (events & EVENT_OVER) break;
    }
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'caught') {
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilot(world.state, 0), false);
      if (events & EVENT_OVER) break;
    }
    // Stage the farmer right on the turkey's heels for the frame.
    world.state.gap = 24;
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state, 1), false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  // Stage the farmer close enough to see him chasing.
  if (world.state.gap > 110) world.state.gap = 105;
  return { screen: SCREEN_PLAY, best: world.state.score };
}
