// Gobble Dash — a turkey's great escape: every tuning number and colour in
// one place. The playfield is a fixed 1280x720 logical area; the renderer
// scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** How far the turkey must run to reach the forest gate and escape. */
export const ESCAPE_DISTANCE = 1500;

export const TURKEY = {
  x: 250,
  width: 66,
  height: 78,
  groundHeight: 78,
  slideHeight: 40,
  jumpVelocity: -950,
  gravity: 2350,
  /** Seconds of mercy after a hit. */
  invulnerable: 1.6,
  /** Seconds a slide lasts once started. */
  slideTime: 0.55,
};

export const FARMER = {
  /** Gap in pixels between the farmer and the turkey when the run starts. */
  startGap: 170,
  /** The farmer closes in this fast (px/s) while the turkey dawdles. */
  catchup: 18,
  /** Pixels the farmer gains when the turkey is hit. */
  hitGain: 60,
  /** Pixels the turkey pulls ahead per corn cob collected. */
  cornGain: 8,
  /** Pixels the turkey pulls ahead per second of dashing. */
  dashGain: 150,
};

export const RUN = {
  startSpeed: 320,
  maxSpeed: 600,
  /** Speed gained per metre run. */
  accelPerMetre: 0.18,
  dashSpeed: 780,
  dashTime: 0.7,
  dashCost: 34,
  dashRegen: 5,
};

export const LIVES = 3;

export const OBSTACLE = {
  /** Seconds between spawns at the start, shrinking as the run goes on.
   *  Kept roomy on purpose: fewer obstacles, further apart, so the turkey,
   *  the farmer and the corn stay readable at a glance. */
  interval: 1.45,
  intervalMin: 0.85,
  /** Spawn interval shrinks by this much per level. */
  intervalPerLevel: 0.06,
};

export const CORN = { points: 10, size: 30 };
export const PUMPKIN = { points: 50 };
export const NEAR_MISS = 15;

/** One level per 500 m; the palette and the pace change with each. */
export const LEVEL = { metres: 500, max: 3 };

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Palettes per level: dawn farmyard, golden cornfield, violet forest edge. */
export const PALETTES = [
  {
    skyTop: '#ffd98a', skyMid: '#ffb26b', skyBot: '#ff8f5e',
    sun: '#fff3c4', sunGlow: 'rgba(255, 214, 120, 0.55)',
    hillFar: '#c98a4b', hillNear: '#a86a35',
    ground: '#8a5a2e', groundTop: '#b07a3e', path: '#d9a860',
    grass: '#7fae4e', barn: '#a63d2f', barnRoof: '#7c2d22',
    tree: '#5d7d33', text: '#3a2410', panel: 'rgba(58, 36, 16, 0.82)',
  },
  {
    skyTop: '#ffb347', skyMid: '#ff8a4d', skyBot: '#e85d75',
    sun: '#ffe9a8', sunGlow: 'rgba(255, 170, 90, 0.55)',
    hillFar: '#b06a3e', hillNear: '#8a4f2c',
    ground: '#7a4e26', groundTop: '#9c6a34', path: '#c98f4e',
    grass: '#c9a13b', barn: '#93332a', barnRoof: '#6e241e',
    tree: '#7d8f2e', text: '#3a1e08', panel: 'rgba(58, 30, 8, 0.82)',
  },
  {
    skyTop: '#5b4a8a', skyMid: '#8a5a9e', skyBot: '#e07856',
    sun: '#ffd9a0', sunGlow: 'rgba(255, 170, 120, 0.5)',
    hillFar: '#4a3a6e', hillNear: '#382a55',
    ground: '#3e2c22', groundTop: '#5d4432', path: '#8a6a48',
    grass: '#4e6e35', barn: '#6e2a24', barnRoof: '#4e1d18',
    tree: '#2e4a2a', text: '#241408', panel: 'rgba(36, 20, 8, 0.85)',
  },
];

export const TURKEY_COLORS = {
  body: '#8a5a30', bodyDark: '#6e4522', wing: '#5f3a1c',
  tail: ['#c96a2e', '#e8a33c', '#d2691e', '#b8522a', '#e8c33c'],
  head: '#e8d8c0', beak: '#e8a33c', wattle: '#d93a3a', snood: '#c22e2e',
  leg: '#e8a33c', eye: '#1c1410',
};

export const FARMER_COLORS = {
  skin: '#e8b98a', hat: '#d9b64a', hatBand: '#7a5a1e', shirt: '#4a6ea8',
  overalls: '#3a5a8a', boots: '#5a3a1e', beard: '#d8d0c0',
};
