// Gobble Dash: the renderer. Everything is drawn in vector on one canvas —
// the farm at sunset, the turkey, the chasing farmer, the ovens and knives —
// so the game needs no image files and no network. The playfield is a fixed
// 1280x720 logical area scaled to the window.
import { ESCAPE_DISTANCE, FARMER_COLORS, FIELD, PALETTES, TURKEY, TURKEY_COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const LEVEL_NAMES = ['The Farmyard', 'The Cornfield', 'The Forest Edge'];

/** A tiny deterministic hash, so scenery repeats identically for a seed. */
function hash(n) {
  let v = (n * 2654435761) >>> 0;
  v ^= v >>> 13;
  v = Math.imul(v, 0x5bd1e995);
  v ^= v >>> 15;
  return (v >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function drawSky(state, pal, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(0.55, pal.skyMid);
    grad.addColorStop(1, pal.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low sun with a warm glow.
    const sunX = 1010;
    const sunY = 150;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, pal.sunGlow);
    glow.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds, placed by a hash so they are stable for a seed.
    // Three only: the sky stays quiet so the playfield reads at a glance.
    ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
    for (let i = 0; i < 3; i += 1) {
      const speed = 12 + i * 3;
      const span = FIELD.width + 360;
      let x = ((hash(i + 11) * span - state.distance * 0.12 * speed * 0.12 - time * speed) % span + span) % span - 180;
      const y = 60 + hash(i + 31) * 150;
      const s = 0.7 + hash(i + 51) * 0.7;
      ctx.beginPath();
      ctx.ellipse(x, y, 70 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 46 * s, y + 8 * s, 48 * s, 16 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 48 * s, y + 8 * s, 44 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Birds heading home.
    ctx.strokeStyle = 'rgba(60, 35, 15, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 2; i += 1) {
      const bx = ((time * 40 + i * 420 + hash(i + 7) * 200) % (FIELD.width + 200)) - 100;
      const by = 90 + i * 46 + Math.sin(time * 2 + i) * 8;
      const flap = Math.sin(time * 9 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + flap);
      ctx.quadraticCurveTo(bx, by - 6, bx, by);
      ctx.quadraticCurveTo(bx, by - 6, bx + 12, by + flap);
      ctx.stroke();
    }
  }

  function drawHills(state, pal) {
    // Far hills.
    ctx.fillStyle = pal.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const h = 90 + hash(Math.floor((x + state.distance * 0.15) / 80)) * 70;
      ctx.lineTo(x, FIELD.groundY - h);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Near hills with trees.
    ctx.fillStyle = pal.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 64) {
      const h = 40 + hash(Math.floor((x + state.distance * 0.35) / 64) + 500) * 46;
      ctx.lineTo(x, FIELD.groundY - h);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // A red barn and a silo drifting past on the far ridge.
    const barnX = ((1400 - state.distance * 0.35) % 2200 + 2200) % 2200 - 400;
    drawBarn(barnX, FIELD.groundY - 96, pal);
    // Pine trees on the near ridge.
    ctx.fillStyle = pal.tree;
    for (let i = 0; i < 5; i += 1) {
      const span = 1500;
      const tx = ((i * 173 - state.distance * 0.5) % span + span) % span - 110;
      const th = 46 + hash(i + 91) * 34;
      drawPine(tx, FIELD.groundY - 18, th);
    }
  }

  function drawBarn(x, baseY, pal) {
    ctx.fillStyle = pal.barn;
    ctx.fillRect(x, baseY - 62, 120, 62);
    ctx.fillStyle = pal.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - 62);
    ctx.lineTo(x + 60, baseY - 104);
    ctx.lineTo(x + 128, baseY - 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(x + 46, baseY - 34, 28, 34);
    ctx.strokeStyle = '#5a2418';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 46, baseY - 34);
    ctx.lineTo(x + 74, baseY);
    ctx.moveTo(x + 74, baseY - 34);
    ctx.lineTo(x + 46, baseY);
    ctx.stroke();
    // Silo beside it.
    ctx.fillStyle = '#c8ccd2';
    ctx.fillRect(x + 136, baseY - 84, 34, 84);
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.arc(x + 153, baseY - 84, 17, Math.PI, 0);
    ctx.fill();
  }

  function drawPine(x, baseY, h) {
    ctx.beginPath();
    ctx.moveTo(x - h * 0.32, baseY);
    ctx.lineTo(x, baseY - h);
    ctx.lineTo(x + h * 0.32, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 3, baseY - 6, 6, 8);
  }

  function drawGround(state, pal) {
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = pal.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // The dirt path the turkey runs on.
    ctx.fillStyle = pal.path;
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, 56);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let i = 0; i < 12; i += 1) {
      const span = FIELD.width + 120;
      const px = ((i * 97 - state.distance) % span + span) % span - 60;
      ctx.beginPath();
      ctx.ellipse(px, FIELD.groundY + 44 + hash(i + 3) * 28, 14 + hash(i) * 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts and flowers scrolling past.
    for (let i = 0; i < 14; i += 1) {
      const span = FIELD.width + 80;
      const gx = ((i * 113 - state.distance * 1.0) % span + span) % span - 40;
      const gy = FIELD.groundY + 8 + hash(i + 77) * 82;
      ctx.strokeStyle = pal.grass;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 12);
      ctx.moveTo(gx + 4, gy);
      ctx.lineTo(gx + 8, gy - 14);
      ctx.moveTo(gx + 9, gy);
      ctx.lineTo(gx + 14, gy - 10);
      ctx.stroke();
      if (hash(i + 200) < 0.15) {
        ctx.fillStyle = hash(i + 210) < 0.5 ? '#e86a8a' : '#f2e6a0';
        ctx.beginPath();
        ctx.arc(gx + 4, gy - 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Fence posts marching past behind the path.
    ctx.fillStyle = '#7a5230';
    for (let i = 0; i < 6; i += 1) {
      const span = FIELD.width + 160;
      const fx = ((i * 160 - state.distance) % span + span) % span - 80;
      ctx.fillRect(fx, FIELD.groundY - 34, 8, 34);
    }
    ctx.fillStyle = '#8a6038';
    ctx.fillRect(0, FIELD.groundY - 30, FIELD.width, 5);
    ctx.fillRect(0, FIELD.groundY - 16, FIELD.width, 5);
  }

  function drawGate(state, pal) {
    const remaining = ESCAPE_DISTANCE - state.distance;
    if (remaining > 520) return;
    const gateX = TURKEY.x + remaining * 1.1;
    if (gateX < -160 || gateX > FIELD.width + 160) return;
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(gateX - 14, FIELD.groundY - 190, 22, 190);
    ctx.fillRect(gateX + 92, FIELD.groundY - 190, 22, 190);
    ctx.fillStyle = '#5d4026';
    ctx.fillRect(gateX - 30, FIELD.groundY - 196, 160, 26);
    ctx.fillStyle = '#2e4a2a';
    ctx.beginPath();
    ctx.arc(gateX - 40, FIELD.groundY - 190, 46, 0, Math.PI * 2);
    ctx.arc(gateX + 140, FIELD.groundY - 190, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', gateX + 50, FIELD.groundY - 168);
    ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('FREEDOM THIS WAY', gateX + 50, FIELD.groundY - 210);
  }

  function drawCorn(pickup, time) {
    const bob = Math.sin((pickup.bob || 0)) * 4;
    const x = pickup.x;
    const y = pickup.y + bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2 + pickup.x * 0.01) * 0.08);
    // Husk.
    ctx.fillStyle = '#5d8a2e';
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.quadraticCurveTo(-20, 22, -8, 26);
    ctx.quadraticCurveTo(-4, 14, -2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, 8);
    ctx.quadraticCurveTo(20, 22, 8, 26);
    ctx.quadraticCurveTo(4, 14, 2, 6);
    ctx.closePath();
    ctx.fill();
    // Cob.
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(0, -6, 11, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a82e';
    for (let r = -1; r <= 1; r += 1) {
      ctx.fillRect(-8, -14 + r * 8, 16, 2);
    }
    ctx.restore();
  }

  function drawPumpkin(pickup, time) {
    const x = pickup.x;
    const y = pickup.y + Math.sin((pickup.bob || 0)) * 4;
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d95a12';
    ctx.beginPath();
    ctx.ellipse(x - 9, y, 9, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 9, y, 9, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d8a2e';
    ctx.fillRect(x - 2, y - 24, 5, 9);
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(x - 6, y - 4, 3, 0, Math.PI * 2);
    ctx.arc(x + 7, y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFence(obstacle) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(x, base - obstacle.height, 8, obstacle.height);
    ctx.fillRect(x + obstacle.width - 8, base - obstacle.height, 8, obstacle.height);
    ctx.fillStyle = '#a06a38';
    ctx.fillRect(x - 4, base - obstacle.height + 8, obstacle.width + 8, 8);
    ctx.fillRect(x - 4, base - 34, obstacle.width + 8, 8);
    ctx.fillStyle = '#c98a4e';
    ctx.beginPath();
    ctx.moveTo(x, base - obstacle.height);
    ctx.lineTo(x + 4, base - obstacle.height - 8);
    ctx.lineTo(x + 8, base - obstacle.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawBale(obstacle) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.arc(x + obstacle.width / 2, base - obstacle.height / 2, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87a1e';
    ctx.lineWidth = 3;
    for (let r = 12; r <= 36; r += 12) {
      ctx.beginPath();
      ctx.arc(x + obstacle.width / 2, base - obstacle.height / 2, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a5a1e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 4, base - obstacle.height / 2 - 30);
    ctx.quadraticCurveTo(x + obstacle.width / 2, base - obstacle.height / 2 + 12, x + obstacle.width - 4, base - obstacle.height / 2 - 28);
    ctx.stroke();
  }

  function drawOven(obstacle, time) {
    const x = obstacle.x;
    const base = FIELD.groundY;
    // Brick oven with a glowing mouth and a chimney puffing smoke.
    ctx.fillStyle = '#7a3a28';
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - 70);
    ctx.quadraticCurveTo(x + obstacle.width / 2, base - 108, x + obstacle.width, base - 70);
    ctx.lineTo(x + obstacle.width, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let r = 0; r < 3; r += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 6, base - 24 - r * 24);
      ctx.lineTo(x + obstacle.width - 6, base - 24 - r * 24);
      ctx.stroke();
    }
    // Fire inside the mouth.
    const flicker = 0.8 + Math.sin(time * 11 + x) * 0.2;
    const fire = ctx.createRadialGradient(x + obstacle.width / 2, base - 24, 4, x + obstacle.width / 2, base - 24, 40 * flicker);
    fire.addColorStop(0, '#ffe98a');
    fire.addColorStop(0.5, '#ff8a2e');
    fire.addColorStop(1, 'rgba(200, 60, 10, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.arc(x + obstacle.width / 2, base - 24, 40 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1008';
    ctx.beginPath();
    ctx.arc(x + obstacle.width / 2, base - 18, 12, 0, Math.PI * 2);
    ctx.fill();
    // Chimney smoke.
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const sy = base - 108 - ((time * 22 + i * 26) % 78);
      const sx = x + obstacle.width * 0.72 + Math.sin(time * 2 + i) * 8;
      ctx.beginPath();
      ctx.arc(sx, sy, 7 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5a2a1e';
    ctx.fillRect(x + obstacle.width * 0.66, base - 112, 16, 22);
  }

  function drawKnife(obstacle) {
    const x = obstacle.x + obstacle.width / 2;
    const base = FIELD.groundY;
    const swing = Math.sin(obstacle.swing) * 0.35;
    // Rope from a washing line above.
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 30, base - 210);
    ctx.lineTo(x + 30, base - 210);
    ctx.stroke();
    const pivotY = base - 210;
    const len = 150;
    const tipX = x + Math.sin(swing) * len;
    const tipY = pivotY + Math.cos(swing) * len;
    ctx.strokeStyle = '#2e2010';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    // The carving knife itself, blade down.
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(swing);
    ctx.fillStyle = '#d8dde4';
    ctx.beginPath();
    ctx.moveTo(-7, -58);
    ctx.lineTo(7, -58);
    ctx.lineTo(7, 6);
    ctx.quadraticCurveTo(0, 26, -7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a929e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.fillStyle = '#5a3a1e';
    roundRect(ctx, -9, -78, 18, 22, 5);
    ctx.fill();
    ctx.restore();
  }

  function drawTurkey(state, time) {
    const t = state.turkey;
    const c = TURKEY_COLORS;
    const sliding = t.sliding > 0;
    const blink = t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    const shakeX = state.shake > 0 ? (hash(Math.floor(time * 60)) - 0.5) * 10 : 0;
    const shakeY = state.shake > 0 ? (hash(Math.floor(time * 60) + 9) - 0.5) * 8 : 0;
    ctx.translate(t.x + shakeX, t.feetY + shakeY);
    if (state.dashing > 0) ctx.rotate(-0.12);
    if (sliding) {
      // Low slide: body stretched forward, tail up.
      ctx.scale(1.25, 0.55);
      ctx.translate(0, 34);
    } else if (t.airborne) {
      ctx.rotate(-0.08);
    }
    const bob = t.airborne ? 0 : Math.sin(t.runPhase * 2) * 2;
    // Tail fan.
    ctx.fillStyle = c.bodyDark;
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.5 + i * 0.28;
      const len = 52 + (i === 2 ? 8 : 0);
      ctx.save();
      ctx.rotate(Math.PI + angle * 0.6);
      ctx.fillStyle = c.tail[i];
      ctx.beginPath();
      ctx.ellipse(-len / 2 - 18, 0, len / 2, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = c.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const legSwing = t.airborne ? 0.5 : Math.sin(t.runPhase * 2) * 0.55;
    ctx.beginPath();
    ctx.moveTo(-6, -18 + bob);
    ctx.lineTo(-6 + Math.sin(t.runPhase * 2) * 12, 0);
    ctx.moveTo(8, -18 + bob);
    ctx.lineTo(8 - Math.sin(t.runPhase * 2) * 12, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.ellipse(0, -34 + bob, 30, 26, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.bodyDark;
    ctx.beginPath();
    ctx.ellipse(-6, -26 + bob, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping.
    const flap = t.airborne ? Math.sin(time * 18) * 0.5 : Math.sin(t.runPhase * 2) * 0.15;
    ctx.save();
    ctx.translate(-4, -36 + bob);
    ctx.rotate(-0.4 + flap);
    ctx.fillStyle = c.wing;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck and head.
    ctx.strokeStyle = c.body;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(20, -52 + bob);
    ctx.quadraticCurveTo(30, -66 + bob, 30, -74 + bob);
    ctx.stroke();
    ctx.fillStyle = c.head;
    ctx.beginPath();
    ctx.arc(31, -78 + bob, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, snood.
    ctx.fillStyle = c.beak;
    ctx.beginPath();
    ctx.moveTo(40, -80 + bob);
    ctx.lineTo(54, -75 + bob);
    ctx.lineTo(40, -71 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.wattle;
    ctx.beginPath();
    ctx.ellipse(36, -66 + bob, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.snood;
    ctx.beginPath();
    ctx.ellipse(31, -90 + bob, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = c.eye;
    ctx.beginPath();
    ctx.arc(34, -80 + bob, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(35, -81 + bob, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state, time) {
    const f = FARMER_COLORS;
    const x = state.turkey.x - state.gap - 46;
    if (x < -160) return;
    const y = FIELD.groundY;
    const phase = state.turkey.runPhase * 1.15;
    const bob = Math.abs(Math.sin(phase)) * 3;
    ctx.save();
    ctx.translate(x, y - bob);
    // Legs running.
    ctx.strokeStyle = f.overalls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(Math.sin(phase) * 14, 0);
    ctx.moveTo(10, -52);
    ctx.lineTo(-Math.sin(phase) * 14 + 10, 0);
    ctx.stroke();
    ctx.fillStyle = f.boots;
    ctx.fillRect(Math.sin(phase) * 14 - 7, -8, 16, 8);
    ctx.fillRect(-Math.sin(phase) * 14 + 3, -8, 16, 8);
    // Body: overalls and shirt.
    ctx.fillStyle = f.overalls;
    roundRect(ctx, -16, -96, 42, 48, 8);
    ctx.fill();
    ctx.fillStyle = f.shirt;
    roundRect(ctx, -16, -96, 42, 20, 8);
    ctx.fill();
    // Arms: one reaching forward, one holding the net high.
    ctx.strokeStyle = f.shirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(20, -88);
    ctx.lineTo(44, -70 + Math.sin(phase) * 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -88);
    ctx.lineTo(-30, -118);
    ctx.stroke();
    // Net.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, -118);
    ctx.lineTo(-52, -146);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 200, 160, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-58, -152, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-74, -152);
    ctx.lineTo(-42, -152);
    ctx.moveTo(-58, -168);
    ctx.lineTo(-58, -136);
    ctx.stroke();
    // Head with straw hat and beard.
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(6, -112, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.beard;
    ctx.beginPath();
    ctx.ellipse(8, -100, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1410';
    ctx.beginPath();
    ctx.arc(12, -114, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.hat;
    ctx.beginPath();
    ctx.ellipse(6, -122, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6, -124, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = f.hatBand;
    ctx.fillRect(-7, -126, 26, 4);
    ctx.restore();
    // Danger caption when he is close, on a dark pill so it reads over sky.
    // Never on an end screen: the panel owns that frame.
    if (state.gap < 120 && !state.over && !state.escaped) {
      const pulse = 0.75 + Math.sin(time * 8) * 0.25;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = 'rgba(30, 8, 4, 0.75)';
      roundRect(ctx, FIELD.width / 2 - 160, 92, 320, 30, 10);
      ctx.fill();
      ctx.fillStyle = '#ff8a7a';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", FIELD.width / 2, 113);
      ctx.globalAlpha = 1;
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const pal = PALETTES[state.level - 1];
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    // Score panel, kept slim so the playfield underneath stays visible.
    ctx.fillStyle = pal.panel;
    roundRect(ctx, 18, 14, 220, 54, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 32, 37);
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, 32, 58);
    // Distance progress to the forest gate.
    const barX = 300;
    const barW = FIELD.width - 620;
    ctx.fillStyle = pal.panel;
    roundRect(ctx, barX, 14, barW, 54, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distance)} m  ·  ${LEVEL_NAMES[state.level - 1]}`, barX + barW / 2, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, barX + 18, 44, barW - 36, 10, 5);
    ctx.fill();
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = '#7fc94e';
    roundRect(ctx, barX + 18, 44, (barW - 36) * progress, 10, 5);
    ctx.fill();
    // A little pine marks the forest gate at the bar's far end.
    ctx.fillStyle = '#2e5a2a';
    ctx.beginPath();
    ctx.moveTo(barX + barW - 22, 26);
    ctx.lineTo(barX + barW - 14, 40);
    ctx.lineTo(barX + barW - 30, 40);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'left';
    // Lives and dash, right side.
    ctx.fillStyle = pal.panel;
    roundRect(ctx, FIELD.width - 282, 14, 264, 54, 12);
    ctx.fill();
    // Lives as drawn hearts (no emoji font needed).
    for (let i = 0; i < 3; i += 1) {
      const hx = FIELD.width - 256 + i * 30;
      const hy = 33;
      ctx.fillStyle = i < state.lives ? '#e5534b' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 11, hy - 2, hx - 6, hy - 11, hx, hy - 4);
      ctx.bezierCurveTo(hx + 6, hy - 11, hx + 11, hy - 2, hx, hy + 8);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('DASH  [SHIFT]', FIELD.width - 268, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, FIELD.width - 138, 48, 110, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.dash >= 34 ? '#ffd94e' : '#c9a33c';
    roundRect(ctx, FIELD.width - 138, 48, 110 * (state.dash / 100), 10, 5);
    ctx.fill();
    // Farmer distance gauge, under the score panel.
    ctx.fillStyle = pal.panel;
    roundRect(ctx, 18, 76, 220, 26, 10);
    ctx.fill();
    ctx.fillStyle = state.gap < 90 ? '#e5534b' : '#7fc94e';
    ctx.font = 'bold 13px system-ui, sans-serif';
    const gapText = state.gap < 90 ? 'FARMER CLOSE!' : `FARMER ${Math.round(state.gap)} px BACK`;
    ctx.fillText(gapText, 30, 94);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(30, 18, 8, 0.82)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 220, 150, 0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 16, 6, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 96, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94e';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('GOBBLE DASH', 640, 196);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText("A turkey's great escape", 640, 244);
    ctx.fillStyle = '#ffd9a0';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 286);
    ctx.fillText('Run 1,500 m to the forest — dodge the oven, the knives,', 640, 316);
    ctx.fillText('the fences. Grab corn to pull ahead. Don’t be dinner.', 640, 346);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('SPACE / CLICK — jump      ↓ / S — slide      SHIFT — dash', 640, 404);
    ctx.fillText('P — pause      M — mute      R — restart', 640, 438);
    const pulse = 0.8 + Math.sin(state.time * 4) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#8ae65e';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('▶  PRESS SPACE OR CLICK TO RUN', 640, 488);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText(`Best score: ${best}`, 640, 520 - 12);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 250, 400, 180);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('PAUSED', 640, 322);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('P or Space to keep running', 640, 368);
    ctx.fillText('The farmer waits. He is patient.', 640, 398);
  }

  function drawOver(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 40, 16, 0.45)' : 'rgba(40, 10, 6, 0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(330, 120, 620, 400);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = '#7fc94e';
      ctx.font = 'bold 72px system-ui, sans-serif';
      ctx.fillText('ESCAPED!', 640, 210);
      ctx.fillStyle = '#ffffff';
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('You made it to the woods. No dinner tonight.', 640, 258);
      ctx.fillText('The farmer is still looking. Keep running.', 640, 292);
    } else {
      ctx.fillStyle = '#ff6a5e';
      ctx.font = 'bold 72px system-ui, sans-serif';
      ctx.fillText('CAUGHT!', 640, 210);
      ctx.fillStyle = '#ffffff';
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('The farmer got you. Thanksgiving dinner it is.', 640, 258);
      ctx.fillText('Next time, jump the fences and mind the knives.', 640, 292);
    }
    ctx.fillStyle = '#ffd94e';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}   ·   ${Math.floor(state.distance)} m`, 640, 356);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    const isBest = state.score >= best && state.score > 0;
    ctx.fillText(isBest ? `NEW BEST!  Best ${state.score}` : `Best ${best}`, 640, 394);
    const pulse = 0.8 + Math.sin(state.time * 4) * 0.2;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#8ae65e';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('▶  PRESS R OR CLICK TO RUN AGAIN', 640, 452);
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    fit();
    const pal = PALETTES[state.level - 1];
    const time = state.time;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((hash(Math.floor(time * 60)) - 0.5) * 12, (hash(Math.floor(time * 60) + 5) - 0.5) * 10);
    }
    drawSky(state, pal, time);
    drawHills(state, pal);
    drawGround(state, pal);
    drawGate(state, pal);
    for (const pickup of state.pickups) {
      if (pickup.kind === 'corn') drawCorn(pickup, time);
      else drawPumpkin(pickup, time);
    }
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === 'fence') drawFence(obstacle);
      else if (obstacle.kind === 'bale') drawBale(obstacle);
      else if (obstacle.kind === 'oven') drawOven(obstacle, time);
      else if (obstacle.kind === 'knife') drawKnife(obstacle);
    }
    if (screen !== SCREEN_TITLE) drawFarmer(state, time);
    drawTurkey(state, time);
    drawParticles(state);
    ctx.restore();
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 40, ${state.flash * 0.8})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best, false);
    else if (screen === SCREEN_ESCAPED) drawOver(state, best, true);
  }

  return { draw };
}
