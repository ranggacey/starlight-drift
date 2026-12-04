// render.js — one job: draw every frame on the canvas.
// Space, planets, station, rocks, ship, HUD, minimap, log and title/end
// screens all live here; nothing here changes game state.

import { VIEW, WORLD, COLORS, SHIP, GOAL } from './config.js';

function fmtClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  if (label) {
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w + 8, y + h / 2 + 0.5);
  }
}

function drawBackground(ctx, cam, sector, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, COLORS.spaceTop);
  g.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Nebulae drift with the camera at half speed (parallax).
  for (const n of sector.nebulae) {
    const sx = n.x - cam.x * 0.5 - VIEW.w / 2;
    const sy = n.y - cam.y * 0.5 - VIEW.h / 2;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, twinkling, two parallax depths.
  for (const s of sector.stars) {
    const sx = s.x - cam.x * s.depth;
    const sy = s.y - cam.y * s.depth;
    if (sx < -4 || sx > VIEW.w + 4 || sy < -4 || sy > VIEW.h + 4) continue;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe0ff';
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -p.r * 3 || sx > VIEW.w + p.r * 3 || sy < -p.r * 3 || sy > VIEW.h + p.r * 3) return;

  // Atmosphere glow.
  const glow = ctx.createRadialGradient(sx, sy, p.r * 0.8, sx, sy, p.r * 1.7);
  glow.addColorStop(0, hexA(p.glow, 0.28));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sx, sy, p.r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Ring behind the body.
  if (p.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 200, 106, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.restore();
  }

  // Body: radial shade + a few surface bands.
  const body = ctx.createRadialGradient(sx - p.r * 0.35, sy - p.r * 0.4, p.r * 0.1, sx, sy, p.r);
  body.addColorStop(0, p.c1);
  body.addColorStop(1, p.c2);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    const by = sy - p.r * 0.5 + i * p.r * 0.45 + Math.sin(time * 0.1 + i) * 4;
    ctx.fillRect(sx - p.r, by, p.r * 2, p.r * 0.16);
  }
  ctx.globalAlpha = 1;
  // Night side.
  const night = ctx.createLinearGradient(sx - p.r, sy, sx + p.r, sy);
  night.addColorStop(0, 'rgba(0,0,10,0.05)');
  night.addColorStop(1, 'rgba(0,0,10,0.45)');
  ctx.fillStyle = night;
  ctx.fillRect(sx - p.r, sy - p.r, p.r * 2, p.r * 2);
  ctx.restore();

  // Ring in front of the body.
  if (p.ring) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 200, 106, 0.7)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // Name plate + charted tick.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = p.charted ? COLORS.good : COLORS.text;
  ctx.fillText(`${p.charted ? '✓ ' : ''}${p.name}`, sx, sy - p.r - 26);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(p.kind, sx, sy - p.r - 12);

  // Scan progress ring.
  if (p.scanProgress > 0 && !p.charted) {
    ctx.strokeStyle = COLORS.data;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sx, sy, p.r + 12, -Math.PI / 2, -Math.PI / 2 + p.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = COLORS.data;
    ctx.fillText(`SCANNING ${Math.round(p.scanProgress * 100)}%`, sx, sy + p.r + 30);
  }
}

function drawStation(ctx, st, cam, time) {
  const sx = st.x - cam.x;
  const sy = st.y - cam.y;
  if (sx < -120 || sx > VIEW.w + 120 || sy < -120 || sy > VIEW.h + 120) return;
  const pulse = 0.6 + 0.4 * Math.sin(time * 2);

  // Docking beacon ring.
  ctx.strokeStyle = `rgba(91, 227, 161, ${0.25 + 0.35 * pulse})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.arc(sx, sy, SHIP.dockRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Rotating ring station: hub + arms + blinking lights.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#9fb4d8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, st.r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * st.r * 0.4, Math.sin(a) * st.r * 0.4);
    ctx.lineTo(Math.cos(a) * st.r, Math.sin(a) * st.r);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * st.r, Math.sin(a) * st.r, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.arc(sx, sy, st.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b2a4a';
  ctx.beginPath();
  ctx.arc(sx, sy, st.r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.good;
  ctx.fillText(`⬢ ${st.name}`, sx, sy - st.r - 22);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('dock here to refuel · repair · finish the survey', sx, sy - st.r - 8);
}

function drawAsteroid(ctx, a, cam, time) {
  const sx = a.x - cam.x;
  const sy = a.y - cam.y;
  if (sx < -80 || sx > VIEW.w + 80 || sy < -80 || sy > VIEW.h + 80) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(a.rot + time * a.spin * 0.2);
  ctx.beginPath();
  a.verts.forEach((v, i) => {
    const px = Math.cos(v.a) * v.d;
    const py = Math.sin(v.a) * v.d;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = a.ore > 0 ? '#8a7a63' : '#5c564c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  if (a.ore > 0) {
    ctx.fillStyle = COLORS.ore;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`◈ ${a.ore} ore`, sx, sy - a.r - 8);
  }
}

function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;

  // Waypoint line + marker.
  if (ship.waypoint) {
    const wx = ship.waypoint.x - cam.x;
    const wy = ship.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = COLORS.data;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Engine flame.
  if (ship.thrusting) {
    const flick = 18 + Math.sin(time * 34) * 6 + (ship.boosting ? 14 : 0);
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + flick);
    fg.addColorStop(0, 'rgba(255, 209, 102, 0.95)');
    fg.addColorStop(1, 'rgba(255, 107, 107, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek survey dart.
  ctx.fillStyle = COLORS.ship;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 10);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shipTrim;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(4, -4);
  ctx.lineTo(-4, -4);
  ctx.closePath();
  ctx.fill();
  // Cockpit.
  ctx.fillStyle = '#6fd3ff';
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ship label.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('SS AURORA', sx, sy + 30);
}

function drawParticles(ctx, particles, cam) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  const ship = state.ship;
  const scanned = state.sector.planets.filter((p) => p.charted).length;
  ctx.fillStyle = COLORS.hudBg;
  ctx.fillRect(0, 0, VIEW.w, 46);
  ctx.strokeStyle = COLORS.hudLine;
  ctx.beginPath();
  ctx.moveTo(0, 46.5);
  ctx.lineTo(VIEW.w, 46.5);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('★ STARLIGHT DRIFT', 14, 15);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(`T+${fmtClock(state.clock)}`, 14, 33);

  // Resource readouts, centre.
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ore;
  ctx.fillText(`◈ ORE ${ship.ore}/${GOAL.ore}`, 250, 15);
  ctx.fillStyle = COLORS.data;
  ctx.fillText(`▣ DATA ${ship.data}`, 400, 15);
  ctx.fillStyle = COLORS.good;
  ctx.fillText(`◉ PLANETS ${scanned}/${GOAL.planets}`, 540, 15);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(`₡ ${ship.credits}`, 700, 15);

  // Fuel + hull bars, right.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('FUEL', 830, 15);
  bar(ctx, 870, 8, 130, 12, ship.fuel / 100, ship.fuel < 25 ? COLORS.bad : COLORS.warn, `${Math.round(ship.fuel)}%`);
  ctx.fillText('HULL', 830, 33);
  bar(ctx, 870, 26, 130, 12, ship.hull / 100, ship.hull < 30 ? COLORS.bad : COLORS.good, `${Math.round(ship.hull)}%`);

  // Objective line under the bar.
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'left';
  ctx.fillText(`▸ ${state.objective}`, 14, 64);

  // Toast message.
  if (state.toast && state.time < state.toast.until) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(state.toast.text).width + 28;
    ctx.fillStyle = 'rgba(6, 12, 26, 0.8)';
    ctx.fillRect(VIEW.w / 2 - tw / 2, 84, tw, 30);
    ctx.strokeStyle = COLORS.hudLine;
    ctx.strokeRect(VIEW.w / 2 - tw / 2, 84, tw, 30);
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(state.toast.text, VIEW.w / 2, 100);
  }
}

function drawLog(ctx, state) {
  const lines = state.log.slice(-6);
  const x = 14;
  const y0 = VIEW.h - 22 - lines.length * 18;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.6)';
  ctx.fillRect(x - 8, y0 - 20, 430, lines.length * 18 + 34);
  ctx.strokeStyle = COLORS.hudLine;
  ctx.strokeRect(x - 8, y0 - 20, 430, lines.length * 18 + 34);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.accent;
  ctx.fillText("SHIP'S LOG", x, y0 - 8);
  ctx.font = '12px system-ui, monospace';
  lines.forEach((entry, i) => {
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`[${fmtClock(entry.t)}] ${entry.text}`, x, y0 + 10 + i * 18);
  });
}

function drawMinimap(ctx, state) {
  const mw = 230;
  const mh = 154;
  const x = VIEW.w - mw - 14;
  const y = VIEW.h - mh - 14;
  const sx = mw / WORLD.w;
  const sy = mh / WORLD.h;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.72)';
  ctx.fillRect(x, y, mw, mh);
  ctx.strokeStyle = COLORS.hudLine;
  ctx.strokeRect(x, y, mw, mh);
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SECTOR MAP', x + 6, y + 12);

  const dot = (wx, wy) => [x + wx * sx, y + 12 + wy * sy * ((mh - 14) / mh)];
  for (const p of state.sector.planets) {
    const [px, py] = dot(p.x, p.y);
    ctx.fillStyle = p.charted ? COLORS.good : COLORS.warn;
    ctx.beginPath();
    ctx.arc(px, py, p.charted ? 4 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  const [gx, gy] = dot(state.sector.station.x, state.sector.station.y);
  ctx.fillStyle = COLORS.good;
  ctx.fillRect(gx - 4, gy - 4, 8, 8);
  if (state.ship.waypoint) {
    const [wx, wy] = dot(state.ship.waypoint.x, state.ship.waypoint.y);
    ctx.strokeStyle = COLORS.data;
    ctx.beginPath();
    ctx.moveTo(wx - 5, wy);
    ctx.lineTo(wx + 5, wy);
    ctx.moveTo(wx, wy - 5);
    ctx.lineTo(wx, wy + 5);
    ctx.stroke();
  }
  const [hx, hy] = dot(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(hx, hy - 6);
  ctx.lineTo(hx + 5, hy + 4);
  ctx.lineTo(hx - 5, hy + 4);
  ctx.closePath();
  ctx.fill();

  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(
    x + state.camera.x * sx,
    y + 12 + state.camera.y * sy * ((mh - 14) / mh),
    VIEW.w * sx,
    VIEW.h * sy * ((mh - 14) / mh),
  );
}

function drawHint(ctx, text) {
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText(text, VIEW.w / 2, VIEW.h - 16);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent || COLORS.text;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, VIEW.h / 2 - 90);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.w / 2, VIEW.h / 2 - 40 + i * 28);
  });
}

export function drawGame(ctx, state) {
  const cam = state.camera;
  drawBackground(ctx, cam, state.sector, state.time);
  for (const p of state.sector.planets) drawPlanet(ctx, p, cam, state.time);
  drawStation(ctx, state.sector.station, cam, state.time);
  for (const a of state.sector.asteroids) drawAsteroid(ctx, a, cam, state.time);
  drawParticles(ctx, state.particles, cam);
  drawShip(ctx, state.ship, cam, state.time);

  if (state.phase === 'title') {
    overlay(ctx, 'STARLIGHT DRIFT', [
      'Survey vessel SS AURORA · Vela Reach sector',
      'Chart all 6 planets · mine 100 ore · dock at VELA GATE to come home',
      '',
      'WASD / arrows — thrust    SHIFT — boost    E (hold) — scan / mine',
      'Click — set a course waypoint    SPACE — launch    P — pause    M — mute',
      '',
      'Press SPACE to launch',
    ], COLORS.accent);
    return;
  }

  drawHud(ctx, state);
  drawLog(ctx, state);
  drawMinimap(ctx, state);

  if (state.phase === 'playing') {
    const near = state.nearHint;
    if (near) {
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.data;
      ctx.fillText(near, VIEW.w / 2, VIEW.h - 40);
    }
    drawHint(ctx, 'WASD thrust · SHIFT boost · E scan/mine · click waypoint · P pause · M mute');
  } else if (state.phase === 'paused') {
    overlay(ctx, 'PAUSED', ['The survey waits. Press P to resume.'], COLORS.dim);
  } else if (state.phase === 'won') {
    overlay(ctx, 'MISSION COMPLETE', [
      `All 6 planets charted · ${GOAL.ore} ore in the hold · docked safe at VELA GATE`,
      `Survey time ${fmtClock(state.clock)} · data ${state.ship.data} · credits ₡ ${state.ship.credits}`,
      '',
      'Press SPACE to fly the sector again',
    ], COLORS.good);
  } else if (state.phase === 'lost') {
    overlay(ctx, 'SHIP LOST', [
      state.loseReason || 'The SS AURORA did not come home.',
      `Planets charted ${state.sector.planets.filter((p) => p.charted).length}/6 · ore ${state.ship.ore}/${GOAL.ore}`,
      '',
      'Press SPACE to try again',
    ], COLORS.bad);
  }
}
