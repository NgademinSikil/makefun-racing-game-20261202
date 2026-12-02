// NEON COAST GP — the circuit itself. A list of road sections (straights,
// sweepers, a hill climb, a hairpin, S-curves, a coastal straight) is
// expanded into segments, each with a curve, a height and roadside
// dressing. Everything is built from one seed, so the same seed always
// gives the same circuit.
import { SEGMENT_LENGTH } from './config.js';
import { pick, rangeFloat } from './random.js';

/** Smoothstep: 0 at 0, 1 at 1, flat at both ends. */
function smooth(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * One road section. `enter`/`hold`/`leave` are segment counts: the curve
 * ramps in over `enter`, holds, then ramps out over `leave`. `dy` is the
 * height change across the whole section, eased so the slope is flat at
 * both ends.
 */
const SECTIONS = [
  { enter: 0, hold: 120, leave: 0, curve: 0, dy: 0, name: 'start' },
  { enter: 40, hold: 120, leave: 40, curve: 2, dy: 0, name: 'sunset sweeper' },
  { enter: 50, hold: 160, leave: 50, curve: -2, dy: 2600, name: 'hill climb' },
  { enter: 40, hold: 140, leave: 40, curve: 0, dy: -3400, name: 'drop' },
  { enter: 30, hold: 60, leave: 30, curve: -4.5, dy: 0, name: 'hairpin' },
  { enter: 0, hold: 300, leave: 0, curve: 0, dy: 0, name: 'coast straight' },
  { enter: 30, hold: 80, leave: 30, curve: 3, dy: 0, name: 's-right' },
  { enter: 30, hold: 80, leave: 30, curve: -3, dy: 0, name: 's-left' },
  { enter: 40, hold: 140, leave: 40, curve: 2, dy: 1200, name: 'final sweeper' },
  { enter: 0, hold: 120, leave: 0, curve: 0, dy: -400, name: 'home straight' },
];

const PALMS = ['palm', 'palm', 'palm', 'lamp'];
const BILLBOARDS = [
  'NEON COAST GP',
  'SUNSET 500',
  'TURBO COLA',
  'LAP 3 WINS',
];

export function buildTrack(random) {
  const segments = [];
  let height = 0;

  for (const section of SECTIONS) {
    const total = section.enter + section.hold + section.leave;
    const startY = height;
    for (let n = 0; n < total; n += 1) {
      let ramp = 1;
      if (n < section.enter) ramp = smooth(n / Math.max(1, section.enter));
      else if (n >= section.enter + section.hold) {
        ramp = 1 - smooth((n - section.enter - section.hold) / Math.max(1, section.leave));
      }
      const y = startY + section.dy * smooth(n / Math.max(1, total - 1));
      segments.push({
        index: segments.length,
        curve: section.curve * ramp,
        y,
        sprites: [],
        section: section.name,
      });
    }
    height = startY + section.dy;
  }

  // The start/finish gantry stands over segment 0.
  segments[0].gantry = true;

  // Roadside dressing, seeded so it never moves between runs.
  let sincePalm = 0;
  let sinceLamp = 0;
  for (let i = 2; i < segments.length; i += 1) {
    const seg = segments[i];
    sincePalm += 1;
    sinceLamp += 1;
    if (sincePalm >= 7 && random() < 0.55) {
      const side = random() < 0.5 ? -1 : 1;
      seg.sprites.push({ kind: pick(random, PALMS), side, offset: rangeFloat(random, 1.6, 2.6) });
      sincePalm = 0;
    }
    if (sinceLamp >= 14) {
      seg.sprites.push({ kind: 'lamp', side: i % 28 < 14 ? -1 : 1, offset: 1.5 });
      sinceLamp = 0;
    }
    // Chevron boards warn of a sharp turn ahead, on its outside.
    if (seg.curve !== 0 && Math.abs(seg.curve) > 3.5 && i % 12 === 0) {
      seg.sprites.push({ kind: 'chevron', side: seg.curve > 0 ? 1 : -1, offset: 1.6 });
    }
  }
  // Grandstands line both sides of the start straight.
  for (let i = 4; i < 40; i += 8) {
    segments[i].sprites.push({ kind: 'grandstand', side: -1, offset: 3.2 });
    segments[i + 4].sprites.push({ kind: 'grandstand', side: 1, offset: 3.2 });
  }
  // Billboards along the coastal straight.
  const coast = segments.findIndex((s) => s.section === 'coast straight');
  BILLBOARDS.forEach((text, k) => {
    const at = coast + 30 + k * 60;
    if (at < segments.length) segments[at].sprites.push({ kind: 'billboard', side: k % 2 === 0 ? 1 : -1, offset: 2.4, text });
  });

  return {
    segments,
    count: segments.length,
    lengthUnits: segments.length * SEGMENT_LENGTH,
  };
}

/** The segment under a distance along the track, wrapped around the lap. */
export function segmentAt(track, z) {
  const wrapped = ((z % track.lengthUnits) + track.lengthUnits) % track.lengthUnits;
  return track.segments[Math.floor(wrapped / SEGMENT_LENGTH) % track.count];
}
