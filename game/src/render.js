// NEON COAST GP — everything the eye sees: the sunset sky, the sea, the
// mountains, the road in perspective, the palms and billboards beside it,
// the cars, and the HUD. The road is drawn segment by segment from near
// to far, each projected from world space with the camera behind the
// player; hills hide what is behind them, the way a real crest does.
import {
  CAMERA_DEPTH,
  CAMERA_HEIGHT,
  CAR_WIDTH,
  DRAW_DISTANCE,
  FIELD,
  FONT,
  LAPS,
  MAX_SPEED,
  PALETTE,
  ROAD_WIDTH,
  SEGMENT_LENGTH,
} from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const RUMBLE = 3;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

/** Milliseconds as M:SS.cc, for lap and race times. */
export function fmtTime(ms) {
  if (!ms || ms <= 0) return '--:--.--';
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const centis = Math.floor((ms % 1000) / 10);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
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

export function createRenderer(canvas, track) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  // The sky's clouds and mountains are placed once, from a fixed seed, so
  // every run and every screenshot shows the same coast.
  let seed = 1234;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    // Below the top HUD panels (they end at y=100) and above the horizon,
    // so no cloud is ever cut in half by a panel.
    clouds.push({ x: rnd() * FIELD.width, y: 130 + rnd() * 150, s: 40 + rnd() * 90, a: 0.1 + rnd() * 0.16 });
  }
  const farPeaks = [];
  for (let i = 0; i <= 10; i += 1) farPeaks.push(120 + rnd() * 160);
  const nearPeaks = [];
  for (let i = 0; i <= 12; i += 1) nearPeaks.push(60 + rnd() * 130);

  function project(worldX, worldY, worldZ, cameraX, cameraY, cameraZ) {
    const cx = worldX - cameraX;
    const cy = worldY - cameraY;
    const cz = worldZ - cameraZ;
    if (cz <= CAMERA_DEPTH) return null;
    const scale = CAMERA_DEPTH / cz;
    return {
      x: FIELD.width / 2 + scale * cx * (FIELD.width / 2),
      y: FIELD.height / 2 - scale * cy * (FIELD.height / 2),
      w: scale * ROAD_WIDTH * (FIELD.width / 2),
      scale,
    };
  }

  function drawSky() {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height * 0.62);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height * 0.62);
    // The low sun, with its glow.
    const sunX = FIELD.width * 0.68;
    const sunY = FIELD.height * 0.42;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, PALETTE.sunCore);
    glow.addColorStop(0.35, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 126, 61, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drift slowly with the race clock, each one three puffs.
    ctx.fillStyle = '#ffffff';
    for (const cloud of clouds) {
      ctx.globalAlpha = cloud.a;
      ctx.beginPath();
      ctx.ellipse(cloud.x, cloud.y, cloud.s, cloud.s * 0.32, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x - cloud.s * 0.55, cloud.y + cloud.s * 0.08, cloud.s * 0.55, cloud.s * 0.24, 0, 0, Math.PI * 2);
      ctx.ellipse(cloud.x + cloud.s * 0.55, cloud.y + cloud.s * 0.08, cloud.s * 0.55, cloud.s * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The sea, a bright band on the horizon with the sun's reflection.
    const sea = ctx.createLinearGradient(0, FIELD.height * 0.5, 0, FIELD.height * 0.62);
    sea.addColorStop(0, PALETTE.seaLight);
    sea.addColorStop(1, PALETTE.sea);
    ctx.fillStyle = sea;
    ctx.fillRect(0, FIELD.height * 0.5, FIELD.width, FIELD.height * 0.12);
    ctx.fillStyle = 'rgba(255, 243, 176, 0.5)';
    ctx.fillRect(sunX - 26, FIELD.height * 0.5, 52, FIELD.height * 0.12);
    // Mountain silhouettes, far then near.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height * 0.52);
    farPeaks.forEach((h, i) => ctx.lineTo((i / 10) * FIELD.width, FIELD.height * 0.52 - h * 0.5));
    ctx.lineTo(FIELD.width, FIELD.height * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height * 0.55);
    nearPeaks.forEach((h, i) => ctx.lineTo((i / 12) * FIELD.width, FIELD.height * 0.55 - h * 0.42));
    ctx.lineTo(FIELD.width, FIELD.height * 0.55);
    ctx.closePath();
    ctx.fill();
  }

  function drawSegment(x1, y1, w1, x2, y2, w2, light, fog) {
    ctx.globalAlpha = 1 - fog;
    const r1 = w1 / 10;
    const r2 = w2 / 10;
    // Ground: sand that alternates so speed is visible.
    ctx.fillStyle = light ? PALETTE.groundLight : PALETTE.groundDark;
    ctx.fillRect(0, y2, FIELD.width, y1 - y2);
    // Rumble strips outside the road edge, red and white by band.
    ctx.fillStyle = light ? PALETTE.rumbleLight : PALETTE.rumbleDark;
    polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2);
    polygon(ctx, x1 + w1, y1, x1 + w1 + r1, y1, x2 + w2 + r2, y2, x2 + w2, y2);
    // Asphalt.
    ctx.fillStyle = light ? PALETTE.roadLight : PALETTE.roadDark;
    polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2);
    // Lane lines on the light bands, splitting the road into three lanes.
    if (light) {
      ctx.fillStyle = PALETTE.lane;
      const lw1 = (w1 * 2) / 96;
      const lw2 = (w2 * 2) / 96;
      polygon(ctx, x1 - w1 / 3 - lw1, y1, x1 - w1 / 3 + lw1, y1, x2 - w2 / 3 + lw2, y2, x2 - w2 / 3 - lw2, y2);
      polygon(ctx, x1 + w1 / 3 - lw1, y1, x1 + w1 / 3 + lw1, y1, x2 + w2 / 3 + lw2, y2, x2 + w2 / 3 - lw2, y2);
    }
    ctx.globalAlpha = 1;
  }

  function drawPalm(x, baseY, h) {
    const w = h * 0.42;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = Math.max(2, h * 0.045);
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + w * 0.08, baseY - h * 0.6, x + w * 0.16, baseY - h);
    ctx.stroke();
    ctx.strokeStyle = '#2fae5f';
    ctx.lineWidth = Math.max(2, h * 0.05);
    const topX = x + w * 0.16;
    const topY = baseY - h;
    for (let i = 0; i < 6; i += 1) {
      const a = (-Math.PI * 0.15) - (i * Math.PI) / 7;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(a) * w * 0.55, topY + Math.sin(a) * h * 0.28, topX + Math.cos(a) * w, topY + Math.sin(a) * h * 0.42 + h * 0.12);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(topX, topY + h * 0.03, Math.max(2, h * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLamp(x, baseY, h) {
    ctx.strokeStyle = '#22242e';
    ctx.lineWidth = Math.max(2, h * 0.04);
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x + h * 0.12, baseY - h);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(x + h * 0.14, baseY - h, Math.max(2, h * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }

  function drawChevron(x, baseY, w, h) {
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, x - w / 2, baseY - h, w, h, 4);
    ctx.fill();
    ctx.fillStyle = '#11141b';
    ctx.font = `bold ${Math.max(10, h * 0.5)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('<<<', x, baseY - h / 2);
  }

  function drawBillboard(x, baseY, w, h, text) {
    ctx.fillStyle = '#1b1f2a';
    ctx.fillRect(x - w * 0.06, baseY - h * 0.55, w * 0.12, h * 0.55);
    ctx.fillStyle = '#ff5e78';
    roundRect(ctx, x - w / 2, baseY - h, w, h * 0.62, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(9, h * 0.2)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, baseY - h * 0.69);
  }

  function drawGrandstand(x, baseY, w, h) {
    ctx.fillStyle = '#2a3040';
    polygon(ctx, x - w / 2, baseY, x + w / 2, baseY, x + w * 0.32, baseY - h, x - w * 0.32, baseY - h);
    ctx.fillStyle = '#ff5e78';
    ctx.fillRect(x - w * 0.32, baseY - h, w * 0.64, h * 0.1);
    ctx.fillStyle = '#ffd166';
    for (let r = 0; r < 3; r += 1) {
      for (let i = 0; i < 7; i += 1) {
        ctx.fillRect(x - w * 0.26 + i * w * 0.085, baseY - h * (0.32 + r * 0.22), Math.max(1.5, w * 0.02), Math.max(1.5, w * 0.02));
      }
    }
  }

  function drawSprite(sprite, segData) {
    const scale = segData.scale;
    const cx = segData.cx + scale * sprite.offset * sprite.side * ROAD_WIDTH * (FIELD.width / 2);
    const baseY = segData.gy;
    const h = sprite.kind === 'grandstand' ? scale * 3600 * (FIELD.height / 2)
      : sprite.kind === 'billboard' ? scale * 3000 * (FIELD.height / 2)
      : sprite.kind === 'palm' ? scale * 5200 * (FIELD.height / 2)
      : sprite.kind === 'lamp' ? scale * 4200 * (FIELD.height / 2)
      : scale * 1600 * (FIELD.height / 2);
    if (h < 4) return;
    const w = sprite.kind === 'grandstand' ? h * 2.4
      : sprite.kind === 'billboard' ? h * 1.7
      : sprite.kind === 'chevron' ? h * 1.5
      : h * 0.5;
    if (sprite.kind === 'palm') drawPalm(cx, baseY, h);
    else if (sprite.kind === 'lamp') drawLamp(cx, baseY, h);
    else if (sprite.kind === 'chevron') drawChevron(cx, baseY, w, h);
    else if (sprite.kind === 'billboard') drawBillboard(cx, baseY, w, h, sprite.text);
    else if (sprite.kind === 'grandstand') drawGrandstand(cx, baseY, w, h);
  }

  /** The start/finish line, painted flat on the road: a checkered strip
   * across the asphalt, with a small checkered flag on a pole at each
   * edge. It never blocks the view the way an overhead banner would. */
  function drawStartLine(x1, y1, w1, x2, y2, w2) {
    const span = Math.max(1, y1 - y2);
    const t = Math.max(2, span * 0.5);
    const cols = 12;
    const rows = 2;
    for (let r = 0; r < rows; r += 1) {
      const yBot = y1 - (r * t) / rows;
      const yTop = y1 - ((r + 1) * t) / rows;
      const wBot = w1 + (w2 - w1) * ((y1 - yBot) / span);
      const wTop = w1 + (w2 - w1) * ((y1 - yTop) / span);
      for (let c = 0; c < cols; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f0e6' : '#11141b';
        const f0 = c / cols;
        const f1 = (c + 1) / cols;
        polygon(
          ctx,
          x1 - wBot + f0 * 2 * wBot, yBot,
          x1 - wBot + f1 * 2 * wBot, yBot,
          x1 - wTop + f1 * 2 * wTop, yTop,
          x1 - wTop + f0 * 2 * wTop, yTop,
        );
      }
    }
    const poleH = Math.max(6, span * 2.5);
    for (const side of [-1, 1]) {
      const px = x1 + side * w1 * 1.18;
      ctx.fillStyle = '#22242e';
      ctx.fillRect(px - 1.5, y1 - poleH, 3, poleH);
      const fs = Math.max(3, poleH * 0.22);
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 2; c += 1) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f5f0e6' : '#11141b';
          const fx = side > 0 ? px + 1.5 + c * fs : px - 1.5 - (c + 1) * fs;
          ctx.fillRect(fx, y1 - poleH + r * fs, fs, fs);
        }
      }
    }
  }

  /** A rear view of an open-wheel car, drawn with vector shapes. */
  function drawCar(cx, groundY, w, color, dark, opts = {}) {
    const h = w * 0.52;
    const bounce = opts.bounce || 0;
    const tilt = opts.tilt || 0;
    const braking = opts.braking || false;
    const number = opts.number;
    ctx.save();
    ctx.translate(cx, groundY + bounce);
    ctx.rotate(tilt);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.52, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#0c0d12';
    roundRect(ctx, -w * 0.52, -h * 0.42, w * 0.13, h * 0.44, 3);
    ctx.fill();
    roundRect(ctx, w * 0.39, -h * 0.42, w * 0.13, h * 0.44, 3);
    ctx.fill();
    // Rear wing.
    ctx.fillStyle = dark;
    roundRect(ctx, -w * 0.46, -h * 0.98, w * 0.92, h * 0.16, 3);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, -w * 0.46, -h * 0.98, w * 0.92, h * 0.05, 3);
    ctx.fill();
    // Body: wide at the floor, tapering to the cockpit.
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.08);
    ctx.lineTo(-w * 0.26, -h * 0.86);
    ctx.lineTo(w * 0.26, -h * 0.86);
    ctx.lineTo(w * 0.4, -h * 0.08);
    ctx.closePath();
    ctx.fill();
    // Livery stripe down the spine.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.05, -h * 0.1);
    ctx.lineTo(-w * 0.035, -h * 0.86);
    ctx.lineTo(w * 0.035, -h * 0.86);
    ctx.lineTo(w * 0.05, -h * 0.1);
    ctx.closePath();
    ctx.fill();
    // Cockpit and helmet.
    ctx.fillStyle = '#14161f';
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.72, w * 0.13, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -h * 0.78, w * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillRect(-w * 0.085, -h * 0.86, w * 0.17, h * 0.06);
    // Diffuser and tail lights.
    ctx.fillStyle = dark;
    ctx.fillRect(-w * 0.4, -h * 0.1, w * 0.8, h * 0.1);
    ctx.fillStyle = braking ? '#ff2d2d' : '#7a1d1d';
    roundRect(ctx, -w * 0.34, -h * 0.34, w * 0.1, h * 0.08, 2);
    ctx.fill();
    roundRect(ctx, w * 0.24, -h * 0.34, w * 0.1, h * 0.08, 2);
    ctx.fill();
    if (braking) {
      ctx.fillStyle = 'rgba(255, 45, 45, 0.35)';
      ctx.beginPath();
      ctx.arc(-w * 0.29, -h * 0.3, w * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.29, -h * 0.3, w * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (number !== undefined) {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, -w * 0.1, -h * 0.52, w * 0.2, h * 0.2, 2);
      ctx.fill();
      ctx.fillStyle = '#11141b';
      ctx.font = `bold ${Math.max(8, h * 0.17)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(number), 0, -h * 0.42);
    }
    ctx.restore();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
  }

  function hud(state, screen, bestMs) {
    const speedKmh = Math.round((state.player.speed / MAX_SPEED) * 320);
    const speedRatio = state.player.speed / MAX_SPEED;
    ctx.textBaseline = 'alphabetic';

    // Top-left: the lap, and how far through it you are.
    panel(18, 16, 250, 84);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('LAP', 34, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`${Math.min(state.lap, LAPS)} / ${LAPS}`, 34, 74);
    ctx.fillStyle = '#3a3f52';
    roundRect(ctx, 150, 48, 100, 12, 6);
    ctx.fill();
    const progress = state.player.z / track.lengthUnits;
    if (progress > 0) {
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, 150, 48, 100 * progress, 12, 6);
      ctx.fill();
    }

    // Top-right: position and race time.
    panel(FIELD.width - 268, 16, 250, 84);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('POSITION', FIELD.width - 34, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`P${state.position} / ${state.rivals.length + 1}`, FIELD.width - 34, 74);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(fmtTime(Math.round(state.raceTime * 1000)), FIELD.width - 252, 40);

    // Bottom-right: the speed, big enough to read at a glance.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 74px ${FONT}`;
    ctx.fillText(String(speedKmh), FIELD.width - 96, FIELD.height - 34);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('km/h', FIELD.width - 30, FIELD.height - 34);
    ctx.fillStyle = '#3a3f52';
    roundRect(ctx, FIELD.width - 300, FIELD.height - 22, 280, 10, 5);
    ctx.fill();
    if (speedRatio > 0) {
      ctx.fillStyle = speedRatio > 0.92 ? '#ff5e78' : PALETTE.player;
      roundRect(ctx, FIELD.width - 300, FIELD.height - 22, 280 * speedRatio, 10, 5);
      ctx.fill();
    }

    // Bottom-left: last and best laps.
    panel(18, FIELD.height - 92, 250, 76);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`LAST  ${fmtTime(state.lastLap)}`, 34, FIELD.height - 62);
    ctx.fillText(`BEST  ${fmtTime(state.bestLap || bestMs)}`, 34, FIELD.height - 36);

    // Warnings and race messages.
    if (state.player.offroad && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#ff5e78';
      ctx.font = `bold 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('OFF TRACK — SLOWING DOWN', FIELD.width / 2, 140);
    }
    if (state.lap === LAPS && !state.finished && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 26px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('FINAL LAP', FIELD.width / 2, 140);
    }
    if (state.player.hit > 0) {
      ctx.fillStyle = 'rgba(255, 45, 45, 0.18)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function countdown(state) {
    if (state.countdown > 0) {
      const n = Math.ceil(state.countdown);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 120px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(String(n), FIELD.width / 2, FIELD.height / 2 - 40);
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillText('GET READY', FIELD.width / 2, FIELD.height / 2 + 10);
    } else if (state.goFlash > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 110px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('GO!', FIELD.width / 2, FIELD.height / 2 - 40);
    }
  }

  function titleScreen(bestMs) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText('NEON COAST', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 92px ${FONT}`;
    ctx.fillText('GRAND PRIX', FIELD.width / 2, 336);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('Sunset Circuit  ·  3 Laps  ·  8 Cars  ·  One finish line', FIELD.width / 2, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RACE', FIELD.width / 2, 470);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `21px ${FONT}`;
    ctx.fillText('Steer  ← →  or  A / D     ·     Accelerate  ↑ / W     ·     Brake  ↓ / S', FIELD.width / 2, 520);
    ctx.fillText('Hold the mouse button to steer  ·  P pause  ·  R restart  ·  M mute', FIELD.width / 2, 552);
    if (bestMs) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText(`Your best race: ${fmtTime(bestMs)}`, FIELD.width / 2, 606);
    }
  }

  function resultsScreen(state, bestMs) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 330, 120, 660, 440);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('RACE COMPLETE', FIELD.width / 2, 178);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText(`P${state.position}`, FIELD.width / 2, 268);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(`of ${state.rivals.length + 1} cars  ·  ${LAPS} laps`, FIELD.width / 2, 306);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`Total time   ${fmtTime(Math.round(state.totalTime * 1000))}`, FIELD.width / 2, 366);
    ctx.fillText(`Best lap   ${fmtTime(state.bestLap)}`, FIELD.width / 2, 404);
    state.lapTimes.forEach((lapMs, i) => {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `21px ${FONT}`;
      ctx.fillText(`Lap ${i + 1}   ${fmtTime(lapMs)}`, FIELD.width / 2, 444 + i * 28);
    });
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('Press R or click to race again', FIELD.width / 2, 530);
    if (bestMs && state.totalTime * 1000 <= bestMs) {
      ctx.fillText('★ NEW BEST TIME ★', FIELD.width / 2, 148);
    }
  }

  function draw(state, screen, bestMs) {
    const player = state.player;
    const baseIndex = Math.floor(player.z / SEGMENT_LENGTH) % track.count;
    const basePercent = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
    const base = track.segments[baseIndex];
    const nextBase = track.segments[(baseIndex + 1) % track.count];
    const playerY = base.y + (nextBase.y - base.y) * basePercent;
    // On the title screen the camera sits eight segments behind the grid,
    // so the gantry, the grandstands and the cars ahead are all in frame.
    const camBack = screen === SCREEN_TITLE ? SEGMENT_LENGTH * 8 : 0;
    const cameraX = player.x * ROAD_WIDTH;
    const cameraY = playerY + CAMERA_HEIGHT;
    const cameraZ = player.z - PLAYER_Z - camBack;

    drawSky();

    // On the title screen the camera sits behind the grid, so the nearest
    // road starts part-way down the frame: the foreground below it is sand.
    if (camBack > 0) {
      ctx.fillStyle = PALETTE.groundDark;
      ctx.fillRect(0, FIELD.height * 0.55, FIELD.width, FIELD.height * 0.45);
    }

    // The road, near to far, with hills clipping what sits behind them.
    let x = 0;
    let dx = -(base.curve * basePercent);
    let maxY = FIELD.height;
    const segData = [];
    for (let n = 0; n < DRAW_DISTANCE; n += 1) {
      const index = (baseIndex + n) % track.count;
      const segment = track.segments[index];
      const next = track.segments[(index + 1) % track.count];
      const z1 = player.z + (n - basePercent) * SEGMENT_LENGTH;
      const z2 = z1 + SEGMENT_LENGTH;
      const xAtP1 = x;
      const p1 = project(0, segment.y, z1, cameraX - x, cameraY, cameraZ);
      const p2 = project(0, next.y, z2, cameraX - x - dx, cameraY, cameraZ);
      x += dx;
      dx += segment.curve;
      if (!p1 || !p2 || p2.y >= maxY) {
        segData.push(null);
        continue;
      }
      const light = Math.floor(index / RUMBLE) % 2 === 0;
      const fog = Math.pow(n / DRAW_DISTANCE, 2) * 0.85;
      drawSegment(p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, light, fog);
      if (segment.gantry) drawStartLine(p1.x, p1.y, p1.w, p2.x, p2.y, p2.w);
      maxY = p2.y;
      segData.push({ scale: p1.scale, cx: p1.x, gy: p1.y, w: p1.w, xAccum: xAtP1 });
    }

    // Roadside dressing, far to near so near ones overlap.
    for (let n = DRAW_DISTANCE - 1; n >= 0; n -= 1) {
      const data = segData[n];
      if (!data) continue;
      const index = (baseIndex + n) % track.count;
      const segment = track.segments[index];
      for (const sprite of segment.sprites) drawSprite(sprite, data);
    }

    // Rival cars, far to near.
    const cars = [];
    for (let i = 0; i < state.rivals.length; i += 1) {
      const rival = state.rivals[i];
      let dz = rival.z - player.z;
      if (dz > track.lengthUnits / 2) dz -= track.lengthUnits;
      if (dz < -track.lengthUnits / 2) dz += track.lengthUnits;
      if (dz < -SEGMENT_LENGTH || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
      const segIndex = Math.floor(rival.z / SEGMENT_LENGTH) % track.count;
      const n = (segIndex - baseIndex + track.count) % track.count;
      const data = segData[n];
      if (!data) continue;
      const percent = (rival.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
      const seg = track.segments[segIndex];
      const next = track.segments[(segIndex + 1) % track.count];
      const y = seg.y + (next.y - seg.y) * percent;
      const scale = CAMERA_DEPTH / (dz + PLAYER_Z + camBack);
      const sx = FIELD.width / 2 + scale * (rival.x * ROAD_WIDTH - cameraX + data.xAccum) * (FIELD.width / 2);
      const sy = FIELD.height / 2 - scale * (y - cameraY) * (FIELD.height / 2);
      const w = scale * CAR_WIDTH * ROAD_WIDTH * (FIELD.width / 2) * 2.1;
      if (w < 6) continue;
      cars.push({ dz, sx, sy, w, rival, i });
    }
    cars.sort((a, b) => b.dz - a.dz);
    for (const car of cars) {
      drawCar(car.sx, car.sy, car.w, car.rival.color, car.rival.dark, { number: car.i + 2 });
    }

    // The player's car, fixed at the bottom of the screen.
    if (screen !== SCREEN_TITLE) {
      const w = 300;
      const bounce = Math.sin(state.raceTime * 31) * 2 * (player.speed / MAX_SPEED);
      const shake = player.offroad ? (Math.random() - 0.5) * 6 : 0;
      drawCar(FIELD.width / 2 + player.steer * 14 + shake, FIELD.height - 96, w, PALETTE.player, PALETTE.playerDark, {
        bounce,
        tilt: player.steer * 0.05,
        braking: player.braking,
      });
    }

    hud(state, screen, bestMs);
    if (screen === SCREEN_TITLE) titleScreen(bestMs);
    else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold 64px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillText('Press P or click to keep racing', FIELD.width / 2, FIELD.height / 2 + 34);
    } else if (screen === SCREEN_OVER) resultsScreen(state, bestMs);
    else countdown(state);
  }

  return { draw };
}
