// Gobble Dash: the simulation. The turkey runs in place at a fixed x while
// the farm scrolls past; the farmer chases from behind and the run ends when
// he catches up, when the turkey runs out of lives, or when it reaches the
// forest gate and escapes. Everything here is deterministic for a seed.
import {
  CORN, ESCAPE_DISTANCE, FARMER, FIELD, LIVES, LEVEL, NEAR_MISS,
  OBSTACLE, PUMPKIN, RUN, STEP, TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_PUMPKIN = 16;
export const EVENT_NEAR = 32;
export const EVENT_DASH = 64;

export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';

const GROUND_FEET = FIELD.groundY;

function obstacleSize(kind, random) {
  switch (kind) {
    case KIND_FENCE: return { width: 34, height: 62 };
    case KIND_BALE: return { width: 74, height: 78 };
    case KIND_OVEN: return { width: 110, height: 96 };
    case KIND_KNIFE: return { width: 26, height: 150 };
    default: return { width: 40, height: 60 };
  }
}

export function createWorld(random) {
  const state = {
    time: 0,
    distance: 0,
    score: 0,
    lives: LIVES,
    level: 1,
    speed: RUN.startSpeed,
    gap: FARMER.startGap,
    dash: 50,
    dashing: 0,
    turkey: {
      x: TURKEY.x, feetY: GROUND_FEET, vy: 0, airborne: false,
      sliding: 0, invulnerable: 0, runPhase: 0,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    spawnIn: 0.9,
    over: false,
    escaped: false,
    reason: '',
    shake: 0,
    flash: 0,
  };

  function speedFor(distance) {
    return Math.min(RUN.maxSpeed, RUN.startSpeed + distance * RUN.accelPerMetre);
  }

  function spawnObstacle() {
    const level = state.level;
    const roll = random.next();
    let kind = KIND_FENCE;
    if (level >= 2 && roll < 0.2) kind = KIND_OVEN;
    else if (roll < 0.42) kind = KIND_KNIFE;
    else if (roll < 0.68) kind = KIND_BALE;
    const size = obstacleSize(kind, random);
    const obstacle = {
      kind,
      x: FIELD.width + 60,
      width: size.width,
      height: size.height,
      passed: false,
      near: false,
      swing: random.range(0, Math.PI * 2),
      swingSpeed: random.range(1.4, 2.4),
    };
    state.obstacles.push(obstacle);
    // Corn arcs over jumpable obstacles; a low row trails a knife.
    // Two cobs only: the turkey, the farmer and the corn stay readable.
    if (kind === KIND_KNIFE) {
      for (let i = 0; i < 2; i += 1) {
        state.pickups.push({ kind: 'corn', x: FIELD.width + 140 + i * 48, y: GROUND_FEET - 46, taken: false });
      }
    } else {
      const arcTop = GROUND_FEET - size.height - 70;
      for (let i = 0; i < 2; i += 1) {
        state.pickups.push({ kind: 'corn', x: FIELD.width + 40 + i * 52, y: arcTop + (i === 0 ? 26 : 0), taken: false });
      }
    }
    if (random.next() < 0.08) {
      state.pickups.push({ kind: 'pumpkin', x: FIELD.width + random.range(120, 320), y: GROUND_FEET - 130, taken: false });
    }
  }

  function turkeyBox() {
    const t = state.turkey;
    const height = t.sliding > 0 ? TURKEY.slideHeight : TURKEY.groundHeight;
    return { x: t.x - 26, y: t.feetY - height, width: 62, height };
  }

  function obstacleBox(obstacle) {
    if (obstacle.kind === KIND_KNIFE) {
      // The blade hangs from a line and ends 60 px above the ground: only
      // its span can cut, and a sliding turkey ducks under the tip.
      return { x: obstacle.x - 8, y: GROUND_FEET - 152, width: obstacle.width + 6, height: 94 };
    }
    return { x: obstacle.x, y: GROUND_FEET - obstacle.height, width: obstacle.width, height: obstacle.height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-speed, speed), vy: random.range(-speed, 0),
        life: random.range(0.35, 0.8), max: 0.8, size: random.range(3, 8), colour,
      });
    }
  }

  function hitObstacle(obstacle) {
    state.lives -= 1;
    state.gap = Math.max(0, state.gap - FARMER.hitGain);
    state.turkey.invulnerable = TURKEY.invulnerable;
    state.shake = 0.35;
    state.flash = 0.25;
    const box = turkeyBox();
    burst(box.x + box.width / 2, box.y + box.height / 2, '#e8d8c0', 8, 260);
    burst(box.x + box.width / 2, box.y + 10, '#c96a2e', 4, 200);
    obstacle.passed = true;
    if (state.lives <= 0) {
      state.over = true;
      state.reason = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = RUN.startSpeed;
    state.gap = FARMER.startGap;
    state.dash = 50;
    state.dashing = 0;
    state.turkey.feetY = GROUND_FEET;
    state.turkey.vy = 0;
    state.turkey.airborne = false;
    state.turkey.sliding = 0;
    state.turkey.invulnerable = 0;
    state.turkey.runPhase = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.spawnIn = 0.9;
    state.over = false;
    state.escaped = false;
    state.reason = '';
    state.shake = 0;
    state.flash = 0;
    state.scoreBonus = 0;
  }

  /**
   * Advance the world one fixed step. `input` is { jump, slideHeld, dash }
   * (jump and dash are edge-triggered). `attract` runs the background only,
   * for the title screen. Returns an event bitmask.
   */
  function step(dt, input, attract) {
    let events = 0;
    state.time += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    const t = state.turkey;
    if (t.invulnerable > 0) t.invulnerable = Math.max(0, t.invulnerable - dt);
    if (t.sliding > 0) t.sliding = Math.max(0, t.sliding - dt);
    if (state.dashing > 0) state.dashing = Math.max(0, state.dashing - dt);

    // Dust puffs while running on the ground.
    if (!attract && !state.over && !t.airborne && random.next() < 0.12) {
      state.particles.push({
        x: t.x - 30, y: GROUND_FEET - 4, vx: random.range(-70, -20), vy: random.range(-50, -10),
        life: 0.5, max: 0.5, size: random.range(4, 9), colour: '#d9c49a',
      });
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (attract) {
      // Title screen: the farm scrolls gently, nothing can hurt the turkey.
      state.distance = Math.min(400, state.distance + 45 * dt);
      t.runPhase += dt * 9;
      return events;
    }
    if (state.over || state.escaped) return events;

    // Dash: a burst of speed that also pulls away from the farmer.
    if (input.dash && state.dashing <= 0 && state.dash >= RUN.dashCost) {
      state.dash -= RUN.dashCost;
      state.dashing = RUN.dashTime;
      events |= EVENT_DASH;
    }
    const speed = state.dashing > 0 ? RUN.dashSpeed : speedFor(state.distance);
    state.speed = speed;
    state.level = Math.min(LEVEL.max, 1 + Math.floor(state.distance / LEVEL.metres));
    // Ten pixels of running make one metre: a full run lasts ~40 seconds.
    state.distance += (speed * dt) / 10;
    state.score = Math.floor(state.distance) + state.scoreBonus;
    if (state.dash < 100) state.dash = Math.min(100, state.dash + RUN.dashRegen * dt);
    t.runPhase += dt * (6 + speed / 60);

    // The farmer never stops: he gains whenever the turkey is slow, and loses
    // ground to corn and dashes.
    state.gap = Math.max(0, state.gap - FARMER.catchup * dt);
    if (state.dashing > 0) state.gap += FARMER.dashGain * dt;
    if (state.gap <= 0) {
      state.over = true;
      state.reason = 'caught';
      return events | EVENT_OVER;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      state.reason = 'escaped';
      return events | EVENT_ESCAPED;
    }

    // Turkey vertical motion. A slide can start on the very step the turkey
    // lands, so holding slide through a jump still ducks under a knife.
    if (input.jump && !t.airborne && t.sliding <= 0) {
      t.vy = TURKEY.jumpVelocity;
      t.airborne = true;
    }
    if (t.airborne) {
      t.vy += TURKEY.gravity * dt;
      t.feetY += t.vy * dt;
      if (t.feetY >= GROUND_FEET) {
        t.feetY = GROUND_FEET;
        t.vy = 0;
        t.airborne = false;
      }
    }
    if (input.slideHeld && !t.airborne && t.sliding <= 0) t.sliding = TURKEY.slideTime;

    // Spawning.
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnObstacle();
      const interval = Math.max(
        OBSTACLE.intervalMin,
        OBSTACLE.interval - (state.level - 1) * OBSTACLE.intervalPerLevel,
      );
      state.spawnIn = interval * random.range(0.85, 1.2);
    }

    // Move obstacles and pickups left; cull what left the screen.
    const move = speed * dt;
    for (const obstacle of state.obstacles) {
      obstacle.x -= move;
      obstacle.swing += obstacle.swingSpeed * dt;
      if (!obstacle.passed && obstacle.x + obstacle.width < t.x - 26) {
        obstacle.passed = true;
        if (!obstacle.near && t.invulnerable <= 0) {
          state.scoreBonus += NEAR_MISS;
          events |= EVENT_NEAR;
        }
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.x > -220);
    for (const pickup of state.pickups) {
      pickup.x -= move;
      pickup.bob = (pickup.bob || 0) + dt * 4;
    }
    state.pickups = state.pickups.filter((p) => p.x > -60 && !p.taken);

    // Pickups.
    const box = turkeyBox();
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const px = pickup.x - 15;
      const py = pickup.y + Math.sin(pickup.bob || 0) * 4 - 15;
      if (box.x < px + 30 && box.x + box.width > px && box.y < py + 30 && box.y + box.height > py) {
        pickup.taken = true;
        if (pickup.kind === 'corn') {
          state.scoreBonus += CORN.points;
          state.gap += FARMER.cornGain;
          events |= EVENT_CORN;
        } else {
          state.scoreBonus += PUMPKIN.points;
          state.gap += FARMER.cornGain * 3;
          events |= EVENT_PUMPKIN;
        }
        burst(pickup.x, pickup.y, '#f2c94c', 5, 160);
      }
    }

    // Collisions (mercy window after a hit).
    if (t.invulnerable <= 0) {
      for (const obstacle of state.obstacles) {
        if (obstacle.passed && obstacle.near) continue;
        if (overlaps(box, obstacleBox(obstacle))) {
          events |= hitObstacle(obstacle);
          obstacle.near = true;
          break;
        }
        // Near miss: cleared an obstacle by a whisker.
        if (!obstacle.passed && obstacle.x + obstacle.width < box.x && obstacle.x + obstacle.width > box.x - 26) {
          obstacle.near = true;
        }
      }
    }
    state.score = Math.floor(state.distance) + state.scoreBonus;
    return events;
  }

  reset();

  return { state, reset, step };
}

export { STEP };
