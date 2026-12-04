// sector.js — one job: build the sector from a seed.
// Planets on a wide ring, an asteroid belt across the middle, the station
// near the spawn point, plus the starfield and nebulae the renderer draws.

import { WORLD, PLANET_DEFS, STATION } from './config.js';
import { mulberry32, range, int } from './rng.js';

function farEnough(x, y, placed, minDist) {
  return placed.every((p) => Math.hypot(p.x - x, p.y - y) > minDist);
}

export function buildSector(seed) {
  const rng = mulberry32(seed);
  const cx = WORLD.w / 2;
  const cy = WORLD.h / 2;

  // Planets: spread around the centre on two loose rings, never too close.
  const planets = [];
  const placed = [];
  for (const def of PLANET_DEFS) {
    let x = cx;
    let y = cy;
    let tries = 0;
    do {
      const angle = rng() * Math.PI * 2;
      const dist = range(rng, 620, 1180);
      x = cx + Math.cos(angle) * dist;
      y = cy + Math.sin(angle) * dist * 0.72;
      x = Math.max(180, Math.min(WORLD.w - 180, x));
      y = Math.max(180, Math.min(WORLD.h - 180, y));
      tries++;
    } while (!farEnough(x, y, placed, 420) && tries < 60);
    placed.push({ x, y });
    planets.push({ ...def, x, y, charted: false, scanProgress: 0 });
  }

  // The station sits in open space near the bottom, with a clear approach.
  const station = {
    ...STATION,
    x: cx + range(rng, -260, 260),
    y: WORLD.h - 260,
  };

  // Spawn: just above the station, facing up-sector.
  const spawn = { x: station.x, y: station.y - 220, angle: -Math.PI / 2 };

  // Asteroid belt: a diagonal band of rocks, each with ore and a jagged shape.
  const asteroids = [];
  const beltAngle = range(rng, -0.5, 0.5);
  for (let i = 0; i < 26; i++) {
    const t = rng();
    const along = -1100 + t * 2200;
    const across = range(rng, -190, 190);
    const x = cx + Math.cos(beltAngle) * along - Math.sin(beltAngle) * across;
    const y = cy - 320 + Math.sin(beltAngle) * along + Math.cos(beltAngle) * across;
    if (Math.hypot(x - station.x, y - station.y) < 320) continue;
    const r = range(rng, 14, 34);
    const verts = [];
    const n = int(rng, 7, 10);
    for (let v = 0; v < n; v++) {
      const a = (v / n) * Math.PI * 2;
      verts.push({ a, d: r * range(rng, 0.72, 1.15) });
    }
    asteroids.push({
      x, y, r, verts,
      ore: int(rng, 15, 30),
      spin: range(rng, -0.25, 0.25),
      rot: rng() * Math.PI * 2,
    });
  }

  // Background stars (two depths) and soft nebula blobs, all in world space.
  const stars = [];
  for (let i = 0; i < 340; i++) {
    stars.push({
      x: rng() * WORLD.w,
      y: rng() * WORLD.h,
      r: range(rng, 0.5, 1.9),
      tw: range(rng, 0, Math.PI * 2),
      depth: rng() < 0.5 ? 0.35 : 0.7,
    });
  }
  const nebulae = [];
  const nebColors = ['rgba(90, 60, 160, 0.10)', 'rgba(40, 110, 160, 0.10)', 'rgba(160, 60, 90, 0.08)', 'rgba(60, 140, 110, 0.08)'];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * WORLD.w,
      y: rng() * WORLD.h,
      r: range(rng, 320, 640),
      color: nebColors[i % nebColors.length],
    });
  }

  return { seed, planets, asteroids, station, spawn, stars, nebulae };
}

// A fresh rock appears at the belt's edge when one is mined dry.
export function respawnRock(sector, rng) {
  const cx = WORLD.w / 2;
  const cy = WORLD.h / 2;
  const x = cx + range(rng, -1050, 1050);
  const y = cy - 320 + range(rng, -190, 190);
  const r = range(rng, 14, 30);
  const verts = [];
  const n = int(rng, 7, 10);
  for (let v = 0; v < n; v++) {
    const a = (v / n) * Math.PI * 2;
    verts.push({ a, d: r * range(rng, 0.72, 1.15) });
  }
  return { x, y, r, verts, ore: int(rng, 15, 30), spin: range(rng, -0.25, 0.25), rot: rng() * Math.PI * 2 };
}
